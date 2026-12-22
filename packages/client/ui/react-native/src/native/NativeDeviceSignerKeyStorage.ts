import { requireNativeModule } from "expo";
import * as Device from "expo-device";
import {
    type BiometricPolicy,
    type DeviceKeyAlgorithm,
    type DeviceSignerBiometricOptions,
    DeviceKeystoreUnavailableError,
    DeviceSignerKeyStorage,
    InvalidWalletConfigError,
} from "@crossmint/wallets-sdk";
import * as signerLocatorStore from "./signerLocatorStore";

interface CrossmintDeviceSignerModule {
    isAvailable(): Promise<boolean>;
    generateKey(
        address: string | null,
        algorithms: DeviceKeyAlgorithm[],
        biometricPolicy: BiometricPolicy,
        biometricExpirationTime: number | null
    ): Promise<string>;
    mapAddressToKey(address: string, publicKeyBase64: string): Promise<void>;
    getKey(address: string): Promise<string | null>;
    hasKey(
        publicKeyBase64: string,
        biometricPolicy: BiometricPolicy,
        biometricExpirationTime: number | null
    ): Promise<boolean>;
    signMessage(address: string, message: string): Promise<{ r: string; s: string }>;
    signature(address: string, message: string): Promise<string>;
    deleteKey(address: string): Promise<void>;
    deletePendingKey(publicKeyBase64: string): Promise<void>;
}

let _nativeModule: CrossmintDeviceSignerModule | null = null;

function getNativeModule(): CrossmintDeviceSignerModule {
    if (_nativeModule == null) {
        try {
            _nativeModule = requireNativeModule<CrossmintDeviceSignerModule>("CrossmintDeviceSigner");
        } catch {
            throw new Error(
                "CrossmintDeviceSigner native module is not available. " +
                    "This typically means you are running in Expo Go, which does not support custom native modules. " +
                    "Use a development build (`npx expo run:ios` / `npx expo run:android`) or EAS Build, " +
                    "or use SoftwareDeviceSignerKeyStorage as a fallback for development."
            );
        }
    }
    return _nativeModule;
}

/** The code the native module rejects with when the keystore refuses a key it still holds. */
export const DEVICE_KEYSTORE_UNAVAILABLE_NATIVE_CODE = "ERR_DEVICE_KEYSTORE_UNAVAILABLE";

/** Turns a native keystore refusal into `DeviceKeystoreUnavailableError`; other errors pass through unchanged. */
export async function withKeystoreErrors<T>(operation: () => Promise<T>): Promise<T> {
    try {
        return await operation();
    } catch (error) {
        if ((error as { code?: unknown } | null)?.code === DEVICE_KEYSTORE_UNAVAILABLE_NATIVE_CODE) {
            throw new DeviceKeystoreUnavailableError((error as Error).message);
        }
        throw error;
    }
}

export class NativeDeviceSignerKeyStorage extends DeviceSignerKeyStorage {
    private biometricOptions: DeviceSignerBiometricOptions = {};

    /**
     * @param biometricOptions - Biometric policy for the keys this storage creates. Default: `{ biometricPolicy: "none" }`.
     */
    constructor(biometricOptions: DeviceSignerBiometricOptions = {}) {
        super("");
        this.setBiometricOptions(biometricOptions);
    }

    /**
     * Set the biometric policy for the keys this storage creates from now on. Keys that already exist keep theirs.
     */
    setBiometricOptions(biometricOptions: DeviceSignerBiometricOptions): void {
        assertValidBiometricOptions(biometricOptions);
        this.biometricOptions = biometricOptions;
    }

    async generateKey(params: Parameters<DeviceSignerKeyStorage["generateKey"]>[0] = {}): Promise<string> {
        // createDeviceSigner passes no policy, so the storage's own policy applies to wallet creation and recovery
        const options = params.biometricPolicy != null ? params : this.biometricOptions;
        assertValidBiometricOptions(options);
        return getNativeModule().generateKey(
            params.address ?? null,
            params.algorithms ?? ["p256"],
            options.biometricPolicy ?? "none",
            options.biometricExpirationTime ?? null
        );
    }

    mapAddressToKey(address: string, publicKeyBase64: string): Promise<void> {
        return getNativeModule().mapAddressToKey(address, publicKeyBase64);
    }

    getKey(address: string): Promise<string | null> {
        return getNativeModule().getKey(address);
    }

    hasKey(publicKeyBase64: string): Promise<boolean> {
        // iOS only matches a pending key created with the same policy as this storage.
        return getNativeModule().hasKey(
            publicKeyBase64,
            this.biometricOptions.biometricPolicy ?? "none",
            this.biometricOptions.biometricExpirationTime ?? null
        );
    }

    signMessage(address: string, message: string): Promise<{ r: string; s: string }> {
        return withKeystoreErrors(() => getNativeModule().signMessage(address, message));
    }

    signature(address: string, message: string): Promise<string> {
        return withKeystoreErrors(() => getNativeModule().signature(address, message));
    }

    deleteKey(address: string): Promise<void> {
        return getNativeModule().deleteKey(address);
    }

    deletePendingKey(publicKeyBase64: string): Promise<void> {
        return getNativeModule().deletePendingKey(publicKeyBase64);
    }

    saveSignerLocator(address: string, signerLocator: string): Promise<void> {
        return signerLocatorStore.saveSignerLocator(address, signerLocator);
    }

    getSavedSignerLocator(address: string): Promise<string | null> {
        return signerLocatorStore.getSavedSignerLocator(address);
    }

    saveApprovingMembers(address: string, memberLocators: string[] | null): Promise<void> {
        return signerLocatorStore.saveApprovingMembers(address, memberLocators);
    }

    getSavedApprovingMembers(address: string): Promise<string[] | null> {
        return signerLocatorStore.getSavedApprovingMembers(address);
    }

    getDeviceName(): string {
        const model = Device.deviceName ?? Device.modelName ?? Device.brand;
        const os = Device.osName;
        if (model != null && os != null) {
            return `${model} (${os})`;
        }
        return model ?? os ?? "Unknown Device";
    }
}

const MAX_BIOMETRIC_SESSION_SECONDS = 300;

function assertValidBiometricOptions(options: { biometricPolicy?: BiometricPolicy; biometricExpirationTime?: number }) {
    const seconds = options.biometricExpirationTime ?? 0;
    if (
        options.biometricPolicy === "session" &&
        !(Number.isInteger(seconds) && seconds > 0 && seconds <= MAX_BIOMETRIC_SESSION_SECONDS)
    ) {
        throw new InvalidWalletConfigError(
            `biometricExpirationTime must be a whole number of seconds from 1 to ${MAX_BIOMETRIC_SESSION_SECONDS} when biometricPolicy is "session"`
        );
    }
}
