package com.crossmint.client.sdk.reactnativeui

import android.os.Build
import android.security.KeyStoreException
import android.security.keystore.KeyPermanentlyInvalidatedException
import android.security.keystore.UserNotAuthenticatedException
import java.security.InvalidKeyException
import java.security.UnrecoverableKeyException

/**
 * Classifies Android Keystore exceptions for device-signer signing.
 *
 * Compatible with the currently pinned `com.crossmint:sdk-device-signer` (no typed
 * Keystore errors yet). Walks the cause chain for API 33+ [KeyStoreException]
 * diagnostics. Ambiguous `InvalidKeyException: Keystore operation failed` without a
 * transient/permanent Keystore signal is treated as transient so callers do not wipe a
 * still-valid hardware key during a HAL wedge (reboot often clears those).
 *
 * Aligned with Crossmint/crossmint-kotlin-sdk#294 (`KeystoreFailureClassifier`).
 */
internal object KeystoreFailureClassifier {
    private const val KEYSTORE_OPERATION_FAILED = "keystore operation failed"
    private const val CAUSE_CHAIN_LIMIT = 16

    fun classify(error: Throwable): KeystoreFailure {
        causeChain(error).filterIsInstance<KeyPermanentlyInvalidatedException>().firstOrNull()?.let {
            return KeystoreFailure.PermanentKey(
                keystoreErrorCode = null,
                reason = KeyUnusableReason.PermanentlyInvalidated,
            )
        }
        causeChain(error).filterIsInstance<UserNotAuthenticatedException>().firstOrNull()?.let {
            return KeystoreFailure.UserAuthenticationRequired(keystoreErrorCode = null)
        }
        causeChain(error).filterIsInstance<UnrecoverableKeyException>().firstOrNull()?.let {
            return KeystoreFailure.PermanentKey(
                keystoreErrorCode = null,
                reason = KeyUnusableReason.Unrecoverable,
            )
        }

        val keyStoreException =
            causeChain(error).filterIsInstance<KeyStoreException>().firstOrNull()
        if (keyStoreException != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return classifyKeyStoreException(keyStoreException)
        }

        if (isAmbiguousKeystoreOperationFailure(error)) {
            return KeystoreFailure.Transient(
                keystoreErrorCode = null,
                retryPolicy = KeystoreRetryPolicy.Unknown,
                isSystemError = true,
            )
        }

        return KeystoreFailure.Other()
    }

    private fun classifyKeyStoreException(error: KeyStoreException): KeystoreFailure {
        val code = error.numericErrorCode
        if (error.requiresUserAuthentication()) {
            return KeystoreFailure.UserAuthenticationRequired(keystoreErrorCode = code)
        }
        if (error.isTransientFailure) {
            return KeystoreFailure.Transient(
                keystoreErrorCode = code,
                retryPolicy = retryPolicyFrom(error.retryPolicy),
                isSystemError = error.isSystemError,
            )
        }
        return when (code) {
            KeyStoreException.ERROR_KEY_CORRUPTED ->
                KeystoreFailure.PermanentKey(code, KeyUnusableReason.Corrupted)
            KeyStoreException.ERROR_KEY_DOES_NOT_EXIST ->
                KeystoreFailure.PermanentKey(code, KeyUnusableReason.DoesNotExist)
            KeyStoreException.ERROR_KEY_OPERATION_EXPIRED ->
                KeystoreFailure.Transient(
                    keystoreErrorCode = code,
                    retryPolicy = KeystoreRetryPolicy.ExponentialBackoff,
                    isSystemError = error.isSystemError,
                )
            // Permanent system/feature failures are not fixed by deleting the app's key.
            else ->
                if (error.isSystemError) {
                    KeystoreFailure.Other(code)
                } else {
                    KeystoreFailure.PermanentKey(code, KeyUnusableReason.Unknown)
                }
        }
    }

    private fun retryPolicyFrom(policy: Int): KeystoreRetryPolicy =
        when (policy) {
            KeyStoreException.RETRY_NEVER -> KeystoreRetryPolicy.Never
            KeyStoreException.RETRY_WITH_EXPONENTIAL_BACKOFF -> KeystoreRetryPolicy.ExponentialBackoff
            KeyStoreException.RETRY_WHEN_CONNECTIVITY_AVAILABLE ->
                KeystoreRetryPolicy.WhenConnectivityAvailable
            KeyStoreException.RETRY_AFTER_NEXT_REBOOT -> KeystoreRetryPolicy.AfterNextReboot
            else -> KeystoreRetryPolicy.Unknown
        }

    private fun isAmbiguousKeystoreOperationFailure(error: Throwable): Boolean {
        val invalidKey =
            causeChain(error).filterIsInstance<InvalidKeyException>().firstOrNull()
                ?: return false
        val message = invalidKey.message?.lowercase().orEmpty()
        return message.contains(KEYSTORE_OPERATION_FAILED)
    }

    private fun causeChain(error: Throwable): Sequence<Throwable> =
        generateSequence(error) { current -> current.cause?.takeIf { it !== current } }
            .take(CAUSE_CHAIN_LIMIT)
}
