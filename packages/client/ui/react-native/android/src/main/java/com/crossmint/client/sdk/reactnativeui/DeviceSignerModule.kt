package com.crossmint.client.sdk.reactnativeui

import com.crossmint.kotlin.devicesigner.DeviceSignerBiometricPolicy
import com.crossmint.kotlin.devicesigner.DeviceSignerBiometricPrompt
import com.crossmint.kotlin.devicesigner.DeviceSignerError
import com.crossmint.kotlin.devicesigner.DeviceSignerStorageFactory
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.runBlocking
import kotlin.math.ceil

/**
 * Expo native module that exposes device signer key storage to React Native.
 *
 * Delegates to [com.crossmint.kotlin.devicesigner.KeystoreKeyStorage] via
 * [DeviceSignerStorageFactory], which uses Android Keystore backed by StrongBox
 * (API 28+) or the TEE. Keys created with a biometric policy sign through a
 * BiometricPrompt shown over the current activity.
 *
 * Registered as "CrossmintDeviceSigner" and consumed on the JS side by
 * NativeDeviceSignerKeyStorage from @crossmint/client-sdk-react-native-ui.
 */
class DeviceSignerModule : Module() {

    private val storage by lazy {
        val context = appContext.reactContext
            ?: throw IllegalStateException("React context not available for device signer storage")
        DeviceSignerStorageFactory.create(
            context,
            DeviceSignerBiometricPrompt(currentActivity = { appContext.currentActivity }),
        )
    }

    override fun definition() = ModuleDefinition {
        Name("CrossmintDeviceSigner")

        AsyncFunction("isAvailable") {
            runBlocking { storage.isAvailable() }
        }

        // Coroutine, not runBlocking: a biometric prompt must not hold Expo's shared module queue.
        AsyncFunction("generateKey") Coroutine { address: String?, biometricPolicy: String, biometricExpirationTime: Double? ->
            storage.generateKey(address, biometricPolicy(biometricPolicy, biometricExpirationTime)).getOrThrowCoded()
        }

        AsyncFunction("mapAddressToKey") { address: String, publicKeyBase64: String ->
            runBlocking { storage.mapAddressToKey(address, publicKeyBase64).getOrThrow() }
        }

        AsyncFunction("getKey") { address: String ->
            runBlocking { storage.getKey(address) }
        }

        // The policy arguments only matter on iOS: Android pending-key reuse already checks the key's policy.
        AsyncFunction("hasKey") { publicKeyBase64: String, _: String, _: Double? ->
            runBlocking { storage.hasKey(publicKeyBase64) }
        }

        AsyncFunction("signMessage") Coroutine { address: String, message: String ->
            val (r, s) = storage.signMessage(address, message).getOrThrowCoded()
            mapOf("r" to r, "s" to s)
        }

        AsyncFunction("deleteKey") { address: String ->
            runBlocking { storage.deleteKey(address).getOrThrow() }
        }

        AsyncFunction("deletePendingKey") { publicKeyBase64: String ->
            runBlocking { storage.deletePendingKey(publicKeyBase64).getOrThrow() }
        }
    }
}

private fun biometricPolicy(policy: String, expirationSeconds: Double?): DeviceSignerBiometricPolicy =
    when (policy) {
        "none" -> DeviceSignerBiometricPolicy.None
        "always" -> DeviceSignerBiometricPolicy.Always
        "session" -> {
            if (expirationSeconds == null || !expirationSeconds.isFinite() || expirationSeconds <= 0) {
                throw CodedException("ERR_INVALID_BIOMETRIC_POLICY", "biometricExpirationTime must be a positive number of seconds", null)
            }
            DeviceSignerBiometricPolicy.Session(minOf(ceil(expirationSeconds), Int.MAX_VALUE.toDouble()).toInt())
        }
        else -> throw CodedException("ERR_INVALID_BIOMETRIC_POLICY", "Unknown biometricPolicy: $policy", null)
    }

/** Biometric errors keep the iOS device signer's codes so apps handle both platforms the same way. */
private fun <T> Result<T>.getOrThrowCoded(): T =
    getOrElse { error ->
        val code =
            when (error) {
                DeviceSignerError.BiometricCancelled -> "DEVICE_SIGNER_BIOMETRIC_CANCELLED"
                DeviceSignerError.BiometricFailed -> "DEVICE_SIGNER_BIOMETRIC_FAILED"
                DeviceSignerError.BiometricUnavailable -> "DEVICE_SIGNER_BIOMETRIC_UNAVAILABLE"
                DeviceSignerError.BiometricNotEnrolled -> "DEVICE_SIGNER_BIOMETRIC_NOT_ENROLLED"
                DeviceSignerError.BiometricKeyInvalidated -> "DEVICE_SIGNER_BIOMETRIC_KEY_INVALIDATED"
                else -> throw error
            }
        throw CodedException(code, error.message ?: code, error)
    }
