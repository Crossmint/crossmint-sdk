package com.crossmint.client.sdk.reactnativeui

import android.os.Build
import android.security.KeyStoreException
import expo.modules.kotlin.exception.CodedException
import java.security.GeneralSecurityException
import java.security.ProviderException

/**
 * Raised to JS when the Android Keystore refuses to sign with a key that it still holds.
 *
 * The JCA reports most Keystore failures as a generic `InvalidKeyException: Keystore operation
 * failed`, which reads like a broken key. A restart usually clears it, so the key must be kept. This
 * exception gives JS a stable code to tell that case apart, and a message with the Keystore's real
 * error code and retry advice so the failure can be diagnosed from logs. It carries class names and
 * numbers only, never exception messages.
 */
internal class DeviceKeystoreUnavailableException(
    details: String,
    cause: Throwable,
) : CodedException(CODE, details, cause) {
    companion object {
        /** Keep in sync with `DEVICE_KEYSTORE_UNAVAILABLE_NATIVE_CODE` in NativeDeviceSignerKeyStorage.ts. */
        const val CODE = "ERR_DEVICE_KEYSTORE_UNAVAILABLE"
    }
}

/** Returns [error] as a [DeviceKeystoreUnavailableException] when a Keystore failure caused it, or null. */
internal fun keystoreUnavailableOrNull(error: Throwable): DeviceKeystoreUnavailableException? {
    val chain = generateSequence(error) { it.cause?.takeIf { cause -> cause !== it } }.take(MAX_CAUSE_DEPTH).toList()
    if (chain.none { it is GeneralSecurityException || it is ProviderException }) return null
    val keystoreDetails =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            chain.filterIsInstance<KeyStoreException>().firstOrNull()?.let {
                listOf(
                    "keystoreErrorCode=${it.numericErrorCode}",
                    "transient=${it.isTransientFailure}",
                    "retryPolicy=${retryPolicyName(it.retryPolicy)}",
                )
            }
        } else {
            null
        }
    val details =
        (keystoreDetails.orEmpty() + "causes=${chain.joinToString(">") { it::class.java.simpleName }}")
            .joinToString(prefix = "Android Keystore unavailable (", separator = ", ", postfix = ")")
    return DeviceKeystoreUnavailableException(details, error)
}

private fun retryPolicyName(policy: Int): String =
    when (policy) {
        RETRY_NEVER -> "never"
        RETRY_WITH_EXPONENTIAL_BACKOFF -> "exponential_backoff"
        RETRY_WHEN_CONNECTIVITY_AVAILABLE -> "when_connectivity_available"
        RETRY_AFTER_NEXT_REBOOT -> "after_next_reboot"
        else -> "unknown"
    }

private const val MAX_CAUSE_DEPTH = 16

// Values of android.security.KeyStoreException.RETRY_*. RETRY_AFTER_NEXT_REBOOT needs API 34, so the
// values are copied rather than referenced.
private const val RETRY_NEVER = 1
private const val RETRY_WITH_EXPONENTIAL_BACKOFF = 2
private const val RETRY_WHEN_CONNECTIVITY_AVAILABLE = 3
private const val RETRY_AFTER_NEXT_REBOOT = 4
