package com.crossmint.client.sdk.reactnativeui

import android.util.Base64
import com.crossmint.kotlin.devicesigner.DeviceKeyPreference
import com.crossmint.kotlin.devicesigner.DeviceSignature
import com.crossmint.kotlin.devicesigner.DeviceSignerStorageFactory
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.runBlocking

/**
 * Expo native module that exposes device signer key storage to React Native.
 *
 * Delegates to [com.crossmint.kotlin.devicesigner.KeystoreKeyStorage] via
 * [DeviceSignerStorageFactory], which uses Android Keystore backed by StrongBox
 * (API 28+) or the TEE.
 *
 * Registered as "CrossmintDeviceSigner" and consumed on the JS side by
 * NativeDeviceSignerKeyStorage from @crossmint/client-sdk-react-native-ui.
 */
class DeviceSignerModule : Module() {

    private val storage by lazy {
        val context = appContext.reactContext
            ?: throw IllegalStateException("React context not available for device signer storage")
        DeviceSignerStorageFactory.create(context)
    }

    override fun definition() = ModuleDefinition {
        Name("CrossmintDeviceSigner")

        AsyncFunction("isAvailable") {
            runBlocking { storage.isAvailable() }
        }

        AsyncFunction("generateKey") { address: String?, algorithms: List<String> ->
            val preference =
                if (ML_DSA_65 in algorithms) DeviceKeyPreference.PREFER_ML_DSA_65 else DeviceKeyPreference.P256_ONLY
            runBlocking { storage.generateKey(address, preference).getOrThrow() }
        }

        AsyncFunction("mapAddressToKey") { address: String, publicKeyBase64: String ->
            runBlocking { storage.mapAddressToKey(address, publicKeyBase64).getOrThrow() }
        }

        AsyncFunction("getKey") { address: String ->
            runBlocking { storage.getKey(address) }
        }

        AsyncFunction("publicKeys") {
            val publicKeys = mutableListOf<String>()
            runBlocking {
                storage.findKey { key ->
                    publicKeys.add(key.base64)
                    false
                }
            }
            publicKeys
        }

        AsyncFunction("hasKey") { publicKeyBase64: String ->
            runBlocking { storage.hasKey(publicKeyBase64) }
        }

        AsyncFunction("signMessage") { address: String, message: String ->
            val (r, s) = runBlocking { storage.signMessage(address, message).getOrThrow() }
            mapOf("r" to r, "s" to s)
        }

        AsyncFunction("signature") { address: String, message: String ->
            val signature = runBlocking { storage.sign(address, Base64.decode(message, Base64.DEFAULT)).getOrThrow() }
            Base64.encodeToString(signature.rawBytes(), Base64.NO_WRAP)
        }

        AsyncFunction("deleteKey") { address: String ->
            runBlocking { storage.deleteKey(address).getOrThrow() }
        }

        AsyncFunction("deletePendingKey") { publicKeyBase64: String ->
            runBlocking { storage.deletePendingKey(publicKeyBase64).getOrThrow() }
        }
    }

    private fun DeviceSignature.rawBytes(): ByteArray =
        when (this) {
            is DeviceSignature.P256 -> prefixedHexBytes(r) + prefixedHexBytes(s)
            is DeviceSignature.MlDsa65 -> bytes
        }

    private fun prefixedHexBytes(hex: String): ByteArray =
        hex.removePrefix("0x").chunked(2).map { it.toInt(16).toByte() }.toByteArray()

    private companion object {
        const val ML_DSA_65 = "mlDsa65"
    }
}
