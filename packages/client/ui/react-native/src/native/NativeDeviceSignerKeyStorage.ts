import { requireNativeModule } from "expo";
import * as Device from "expo-device";
import {
    type DeviceKeyAlgorithm,
    DeviceKeystoreUnavailableError,
    DeviceSignerKeyStorage,
} from "@crossmint/wallets-sdk";
import * as signerLocatorStore from "./signerLocatorStore";

interface CrossmintDeviceSignerModule {
    isAvailable(): Promise<boolean>;
    generateKey(address: string | null, algorithms: DeviceKeyAlgorithm[]): Promise<string>;
    mapAddressToKey(address: string, publicKeyBase64: string): Promise<void>;
    getKey(address: string): Promise<string | null>;
    hasKey(publicKeyBase64: string): Promise<boolean>;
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
    constructor() {
        super("");
    }

    generateKey(params: { address?: string; algorithms?: DeviceKeyAlgorithm[] }): Promise<string> {
        return getNativeModule().generateKey(params.address ?? null, params.algorithms ?? ["p256"]);
    }

    mapAddressToKey(address: string, publicKeyBase64: string): Promise<void> {
        return getNativeModule().mapAddressToKey(address, publicKeyBase64);
    }

    getKey(address: string): Promise<string | null> {
        return getNativeModule().getKey(address);
    }

    hasKey(publicKeyBase64: string): Promise<boolean> {
        return getNativeModule().hasKey(publicKeyBase64);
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
