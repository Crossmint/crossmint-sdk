package com.crossmint.client.sdk.reactnativeui

/**
 * Classification of an Android Keystore failure for device-signer signing.
 *
 * Mirrors `com.crossmint.kotlin.devicesigner.KeystoreFailure` from
 * Crossmint/crossmint-kotlin-sdk#294 so this RN bridge can ship before that
 * artifact is published to Maven, and can later delegate to the SDK types.
 */
internal sealed interface KeystoreFailure {
    val keystoreErrorCode: Int?

    /** Transient Keystore/HAL failure: keep the key and retry later. */
    data class Transient(
        override val keystoreErrorCode: Int?,
        val retryPolicy: KeystoreRetryPolicy,
        val isSystemError: Boolean,
    ) : KeystoreFailure

    /** Confirmed permanent key invalidation or corruption. */
    data class PermanentKey(
        override val keystoreErrorCode: Int?,
        val reason: KeyUnusableReason,
    ) : KeystoreFailure

    /** The key is valid but requires the user to authenticate first. */
    data class UserAuthenticationRequired(
        override val keystoreErrorCode: Int?,
    ) : KeystoreFailure

    /** Unrelated or unclassified failure; leave as a generic signing error. */
    data class Other(
        override val keystoreErrorCode: Int? = null,
    ) : KeystoreFailure
}

/** Retry guidance for transient Keystore failures, mirroring Android Keystore policy. */
internal enum class KeystoreRetryPolicy {
    Never,
    ExponentialBackoff,
    WhenConnectivityAvailable,
    AfterNextReboot,
    Unknown,
}

/** Why a key was concluded to be permanently unusable. */
internal enum class KeyUnusableReason {
    PermanentlyInvalidated,
    Corrupted,
    DoesNotExist,
    Unrecoverable,
    PermanentSystemFailure,
    Unknown,
}
