import { NativeModules } from "react-native";
import type { DeviceSignerBiometricOptions, DeviceSignerKeyStorage } from "@crossmint/wallets-sdk";

type ExpoGlobal = typeof globalThis & {
    expo?: {
        modules?: Record<string, unknown>;
    };
    NativeModulesProxy?: Record<string, unknown>;
};

/**
 * Creates the appropriate DeviceSignerKeyStorage implementation for the current environment.
 *
 * - In development builds (with native modules available): Uses `NativeDeviceSignerKeyStorage`
 *   backed by Secure Enclave (iOS) or Android Keystore (Android) for hardware-backed security.
 * - In Expo Go (without native modules): Falls back to `SoftwareDeviceSignerKeyStorage`
 *   backed by `@noble/curves` P-256 + `expo-secure-store` for software-based key management.
 *
 * @param biometricOptions - Biometric policy for the keys the storage creates. Default: `{ biometricPolicy: "none" }`.
 *   The software fallback cannot enforce biometrics, so any other policy throws there instead of silently creating
 *   unprotected keys.
 * @returns A DeviceSignerKeyStorage instance suitable for the current environment.
 */
export function createDeviceSignerKeyStorage(
    biometricOptions: DeviceSignerBiometricOptions = {}
): DeviceSignerKeyStorage {
    if (isNativeModuleAvailable()) {
        console.info("[CrossmintDeviceSigner] Using native device signer key storage (hardware-backed)");
        const { NativeDeviceSignerKeyStorage } = require("./NativeDeviceSignerKeyStorage");
        return new NativeDeviceSignerKeyStorage(biometricOptions);
    }

    console.info(
        "[CrossmintDeviceSigner] Native module not available — using software-backed key storage. " +
            "This is suitable for development in Expo Go but not recommended for production."
    );
    const { SoftwareDeviceSignerKeyStorage } = require("./SoftwareDeviceSignerKeyStorage");
    const storage = new SoftwareDeviceSignerKeyStorage();
    storage.setBiometricOptions(biometricOptions);
    return storage;
}

/**
 * Checks whether the CrossmintDeviceSigner native module is available.
 * Returns `false` in Expo Go or any environment where the native module is not installed.
 */
export function isNativeModuleAvailable(): boolean {
    const moduleName = "CrossmintDeviceSigner";
    const expoGlobal = globalThis as ExpoGlobal;
    const nativeModules = NativeModules as Record<string, unknown> & {
        NativeUnimoduleProxy?: {
            modulesConstants?: Record<string, unknown>;
        };
    };

    return (
        expoGlobal.expo?.modules?.[moduleName] != null ||
        expoGlobal.NativeModulesProxy?.[moduleName] != null ||
        nativeModules[moduleName] != null ||
        nativeModules.NativeUnimoduleProxy?.modulesConstants?.[moduleName] != null
    );
}
