package com.crossmint.client.sdk.reactnativeui

import expo.modules.kotlin.exception.CodedException
import org.json.JSONObject

/**
 * Stable Expo error codes for Android Keystore signing failures.
 *
 * Keep these in sync with `@crossmint/wallets-sdk` `DEVICE_SIGNER_NATIVE_ERROR_CODES` and
 * with WalletError codes from Crossmint/crossmint-kotlin-sdk#294.
 */
internal object DeviceSignerNativeErrorCodes {
    const val TRANSIENT_DEVICE_KEYSTORE_FAILURE = "TRANSIENT_DEVICE_KEYSTORE_FAILURE"
    const val DEVICE_KEY_UNUSABLE = "DEVICE_KEY_UNUSABLE"
    const val DEVICE_KEY_USER_AUTHENTICATION_REQUIRED = "DEVICE_KEY_USER_AUTHENTICATION_REQUIRED"
}

/**
 * Maps a signing [Throwable] to a [CodedException] that React Native can discriminate on
 * `error.code`, with optional JSON metadata appended for keystore diagnostics (no secrets).
 */
internal fun Throwable.toDeviceSignerCodedException(): CodedException {
    val failure = KeystoreFailureClassifier.classify(this)
    return when (failure) {
        is KeystoreFailure.Transient ->
            DeviceSignerCodedException(
                code = DeviceSignerNativeErrorCodes.TRANSIENT_DEVICE_KEYSTORE_FAILURE,
                message =
                    appendMeta(
                        "Android Keystore operation failed transiently; retry without deleting the key",
                        keystoreErrorCode = failure.keystoreErrorCode,
                        retryPolicy = failure.retryPolicy.wireName(),
                    ),
                cause = this,
            )
        is KeystoreFailure.PermanentKey ->
            DeviceSignerCodedException(
                code = DeviceSignerNativeErrorCodes.DEVICE_KEY_UNUSABLE,
                message =
                    appendMeta(
                        "Android Keystore key is permanently unusable",
                        keystoreErrorCode = failure.keystoreErrorCode,
                        reason = failure.reason.wireName(),
                    ),
                cause = this,
            )
        is KeystoreFailure.UserAuthenticationRequired ->
            DeviceSignerCodedException(
                code = DeviceSignerNativeErrorCodes.DEVICE_KEY_USER_AUTHENTICATION_REQUIRED,
                message =
                    appendMeta(
                        "Device unlock or user authentication is required to use the keystore key",
                        keystoreErrorCode = failure.keystoreErrorCode,
                    ),
                cause = this,
            )
        is KeystoreFailure.Other ->
            CodedException("Device signer signing failed: $this", this)
    }
}

internal class DeviceSignerCodedException(
    code: String,
    message: String,
    cause: Throwable? = null,
) : CodedException(code, message, cause)

private fun appendMeta(
    message: String,
    keystoreErrorCode: Int? = null,
    retryPolicy: String? = null,
    reason: String? = null,
): String {
    val meta =
        JSONObject().apply {
            if (keystoreErrorCode != null) put("keystoreErrorCode", keystoreErrorCode)
            if (retryPolicy != null) put("retryPolicy", retryPolicy)
            if (reason != null) put("reason", reason)
        }
    return if (meta.length() == 0) message else "$message | meta=$meta"
}

private fun KeystoreRetryPolicy.wireName(): String =
    when (this) {
        KeystoreRetryPolicy.Never -> "never"
        KeystoreRetryPolicy.ExponentialBackoff -> "exponential_backoff"
        KeystoreRetryPolicy.WhenConnectivityAvailable -> "when_connectivity_available"
        KeystoreRetryPolicy.AfterNextReboot -> "after_next_reboot"
        KeystoreRetryPolicy.Unknown -> "unknown"
    }

private fun KeyUnusableReason.wireName(): String =
    when (this) {
        KeyUnusableReason.PermanentlyInvalidated -> "permanently_invalidated"
        KeyUnusableReason.Corrupted -> "corrupted"
        KeyUnusableReason.DoesNotExist -> "does_not_exist"
        KeyUnusableReason.Unrecoverable -> "unrecoverable"
        KeyUnusableReason.PermanentSystemFailure -> "permanent_system_failure"
        KeyUnusableReason.Unknown -> "unknown"
    }
