package com.crossmint.client.sdk.reactnativeui

import android.util.Base64
import com.crossmint.kotlin.devicesigner.DeviceSignerBiometricPolicy
import com.crossmint.kotlin.devicesigner.DeviceSignerError
import com.crossmint.kotlin.devicesigner.KeystoreKeyStorage
import com.crossmint.kotlin.devicesigner.internal.DeviceKeyAlgorithm
import com.crossmint.kotlin.devicesigner.internal.DevicePublicKey
import com.crossmint.kotlin.devicesigner.internal.DeviceSignature
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.runBlocking
import kotlin.time.Duration.Companion.seconds

/**
 * Expo native module that exposes device signer key storage to React Native.
 *
 * Delegates to [KeystoreKeyStorage], which uses Android Keystore backed by StrongBox
 * (API 28+) or the TEE. Keys created with a biometric policy sign through a
 * BiometricPrompt that the SDK shows over the foreground activity.
 *
 * Registered as "CrossmintDeviceSigner" and consumed on the JS side by
 * NativeDeviceSignerKeyStorage from @crossmint/client-sdk-react-native-ui.
 */
class DeviceSignerModule : Module() {

    // Signing reads the policy each key was created with, so only key creation needs a policy.
    private val storage by lazy { storage(DeviceSignerBiometricPolicy.None) }

    private fun storage(biometricPolicy: DeviceSignerBiometricPolicy): KeystoreKeyStorage {
        val context = appContext.reactContext
            ?: throw IllegalStateException("React context not available for device signer storage")
        return KeystoreKeyStorage(context, biometricPolicy = biometricPolicy)
    }

    override fun definition() = ModuleDefinition {
        Name("CrossmintDeviceSigner")

        AsyncFunction("isAvailable") {
            runBlocking { storage.isAvailable() }
        }

        // Coroutine, not runBlocking: a biometric prompt must not hold Expo's shared module queue.
        AsyncFunction("generateKey") Coroutine {
            address: String?,
            algorithms: List<String>,
            biometricPolicy: String,
            biometricExpirationTime: Double? ->
            val policyStorage = storage(biometricPolicy(biometricPolicy, biometricExpirationTime))
            algorithms
                .mapNotNull(ALGORITHMS_BY_NAME::get)
                .firstNotNullOfOrNull { generateKey(policyStorage, address, it) }
                ?: throw GenerateKeyFailedException(DeviceSignerError.KeyGenerationFailed)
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
            val (r, s) = withKeystoreErrors { storage.signMessage(address, message).getOrThrowCoded() }
            mapOf("r" to r, "s" to s)
        }

        AsyncFunction("signature") Coroutine { address: String, message: String ->
            val signature = withKeystoreErrors {
                storage.sign(address, Base64.decode(message, Base64.DEFAULT)).getOrThrowCoded()
            }
            Base64.encodeToString(signature.rawBytes(), Base64.NO_WRAP)
        }

        AsyncFunction("deleteKey") { address: String ->
            runBlocking { storage.deleteKey(address).getOrThrow() }
        }

        AsyncFunction("deletePendingKey") { publicKeyBase64: String ->
            runBlocking { storage.deletePendingKey(publicKeyBase64).getOrThrow() }
        }
    }

    // A Keystore failure keeps the key; JS must be able to tell it apart from a missing or broken key.
    private inline fun <T> withKeystoreErrors(block: () -> T): T =
        try {
            block()
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            throw keystoreUnavailableOrNull(e) ?: e
        }

    // Biometric errors are thrown so the app can react; other failures fall through to the next algorithm.
    private suspend fun generateKey(
        policyStorage: KeystoreKeyStorage,
        address: String?,
        algorithm: DeviceKeyAlgorithm,
    ): String? {
        val generated =
            if (algorithm == DeviceKeyAlgorithm.P256) policyStorage.generateKey(address)
            else policyStorage.generatePostQuantumKey(address, algorithm)
        generated.exceptionOrNull()?.biometricCode()?.let { throw CodedException(it, it, generated.exceptionOrNull()) }
        val publicKey = generated.getOrNull() ?: return null
        if (algorithm == DeviceKeyAlgorithm.P256 || DevicePublicKey.fromBase64(publicKey)?.algorithm == algorithm) {
            return publicKey
        }
        if (address == null) policyStorage.deletePendingKey(publicKey) else policyStorage.deleteKey(address)
        return null
    }

    private fun DeviceSignature.rawBytes(): ByteArray =
        when (this) {
            is DeviceSignature.P256 -> prefixedHexBytes(r) + prefixedHexBytes(s)
            is DeviceSignature.MlDsa -> bytes
        }

    private fun prefixedHexBytes(hex: String): ByteArray =
        hex.removePrefix("0x").chunked(2).map { it.toInt(16).toByte() }.toByteArray()

    private companion object {
        val ALGORITHMS_BY_NAME = mapOf(
            "p256" to DeviceKeyAlgorithm.P256,
            "mlDsa87" to DeviceKeyAlgorithm.ML_DSA_87,
            "mlDsa65" to DeviceKeyAlgorithm.ML_DSA_65,
        )
    }
}

private fun biometricPolicy(policy: String, expirationSeconds: Double?): DeviceSignerBiometricPolicy =
    when (policy) {
        "none" -> DeviceSignerBiometricPolicy.None
        "always" -> DeviceSignerBiometricPolicy.Always
        "session" ->
            expirationSeconds
                ?.takeIf { it.isFinite() && it % 1.0 == 0.0 }
                ?.let { runCatching { DeviceSignerBiometricPolicy.Session(it.toLong().seconds) }.getOrNull() }
                ?: throw CodedException(
                    "ERR_INVALID_BIOMETRIC_POLICY",
                    "biometricExpirationTime must be a whole number of seconds from 1 to 300",
                    null,
                )
        else -> throw CodedException("ERR_INVALID_BIOMETRIC_POLICY", "Unknown biometricPolicy: $policy", null)
    }

// The SDK's biometric codes match the iOS device signer's, so apps handle both platforms the same way.
private fun Throwable.biometricCode(): String? =
    (this as? DeviceSignerError)?.code?.name?.takeIf { it.startsWith("DEVICE_SIGNER_BIOMETRIC_") }

private fun <T> Result<T>.getOrThrowCoded(): T =
    getOrElse { error ->
        val code = error.biometricCode() ?: throw error
        throw CodedException(code, error.message ?: code, error)
    }

private class GenerateKeyFailedException(cause: Throwable) :
    CodedException("generateKey failed: $cause", cause)
