import { rethrowMappedDeviceSignerNativeError } from "@crossmint/wallets-sdk";

/**
 * Maps Expo native module rejections from `CrossmintDeviceSigner` into typed wallets-sdk
 * Keystore errors (transient / unusable / user-auth). Unrecognized errors are rethrown as-is.
 */
export function rethrowNativeDeviceSignerError(error: unknown): never {
    rethrowMappedDeviceSignerNativeError(error);
}
