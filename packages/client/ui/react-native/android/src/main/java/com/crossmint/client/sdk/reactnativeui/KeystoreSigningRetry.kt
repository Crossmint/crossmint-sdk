package com.crossmint.client.sdk.reactnativeui

import android.util.Log
import com.crossmint.kotlin.devicesigner.DeviceSignerError
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay

/**
 * Retries Keystore signing work for transient HAL/Keystore failures without deleting keys.
 *
 * Bridge-side counterpart to Crossmint/crossmint-kotlin-sdk#294 `KeystoreSigningRetry`, so
 * SpotPay-style wedges can recover before that Maven version is pinned here. When the SDK
 * already throws a typed [DeviceSignerError], this layer does not retry again.
 */
internal class KeystoreSigningRetry(
    private val maxAttempts: Int = DEFAULT_MAX_ATTEMPTS,
    private val delaysMs: List<Long> = DEFAULT_DELAYS_MS,
    private val delayMs: suspend (Long) -> Unit = ::delay,
    private val classify: (Throwable) -> KeystoreFailure = KeystoreFailureClassifier::classify,
) {
    init {
        require(maxAttempts >= 1) { "maxAttempts must be at least 1" }
        require(delaysMs.size >= maxAttempts - 1) {
            "delaysMs must cover each retry after the first attempt"
        }
    }

    suspend fun <T> run(operation: suspend () -> T): T {
        var attempt = 0
        while (true) {
            try {
                return operation()
            } catch (e: CancellationException) {
                throw e
            } catch (e: DeviceSignerError) {
                // Current and future typed SDK errors: do not double-retry here.
                throw e
            } catch (e: Exception) {
                val failure = classify(e)
                when (failure) {
                    is KeystoreFailure.UserAuthenticationRequired,
                    is KeystoreFailure.PermanentKey,
                    is KeystoreFailure.Other,
                    -> throw e
                    is KeystoreFailure.Transient -> {
                        if (attempt >= maxAttempts - 1) {
                            Log.w(
                                TAG,
                                "Transient Keystore failure exhausted retries " +
                                    "code=${failure.keystoreErrorCode} policy=${failure.retryPolicy}",
                            )
                            throw e
                        }
                        val waitMs = delaysMs[attempt]
                        Log.w(
                            TAG,
                            "Transient Keystore failure on attempt ${attempt + 1}/$maxAttempts; " +
                                "retrying in ${waitMs}ms code=${failure.keystoreErrorCode}",
                        )
                        if (waitMs > 0) delayMs(waitMs)
                        attempt++
                    }
                }
            }
        }
    }

    companion object {
        private const val TAG = "KeystoreSigningRetry"
        const val DEFAULT_MAX_ATTEMPTS = 3
        val DEFAULT_DELAYS_MS = listOf(50L, 200L)
    }
}
