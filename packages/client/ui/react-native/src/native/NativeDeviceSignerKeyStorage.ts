import { requireNativeModule } from "expo";
import * as Device from "expo-device";
import {
    type BiometricPolicy,
    type DeviceSignerBiometricOptions,
    DeviceSignerKeyStorage,
    InvalidWalletConfigError,
} from "@crossmint/wallets-sdk";
import * as signerLocatorStore from "./signerLocatorStore";

interface CrossmintDeviceSignerModule {
    isAvailable(): Promise<boolean>;
    generateKey(
        address: string | null,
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
        return getNativeModule().signMessage(address, message);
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

function assertValidBiometricOptions(options: { biometricPolicy?: BiometricPolicy; biometricExpirationTime?: number }) {
    if (
        options.biometricPolicy === "session" &&
        !(Number.isFinite(options.biometricExpirationTime) && (options.biometricExpirationTime ?? 0) > 0)
    ) {
        throw new InvalidWalletConfigError(
            'biometricExpirationTime must be a positive number of seconds when biometricPolicy is "session"'
        );
    }
}
