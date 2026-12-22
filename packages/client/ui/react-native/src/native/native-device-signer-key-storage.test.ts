import { DeviceKeystoreUnavailableError } from "@crossmint/wallets-sdk";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { DEVICE_KEYSTORE_UNAVAILABLE_NATIVE_CODE, NativeDeviceSignerKeyStorage } from "./NativeDeviceSignerKeyStorage";

const { nativeModule } = vi.hoisted(() => ({
    nativeModule: {
        signMessage: vi.fn(),
        signature: vi.fn(),
        deleteKey: vi.fn(),
    },
}));

vi.mock("expo", () => ({ requireNativeModule: () => nativeModule }));
vi.mock("expo-device", () => ({}));

const ADDRESS = "0x1234567890abcdef1234567890abcdef12345678";
const MESSAGE = "aGVsbG8=";
const NATIVE_DETAILS =
    "Android Keystore unavailable (keystoreErrorCode=4, transient=false, retryPolicy=never, causes=InvalidKeyException>KeyStoreException)";

function nativeRejection(code: string, message: string): Error {
    return Object.assign(new Error(message), { code });
}

describe("NativeDeviceSignerKeyStorage", () => {
    let storage: NativeDeviceSignerKeyStorage;

    beforeEach(() => {
        vi.clearAllMocks();
        storage = new NativeDeviceSignerKeyStorage();
    });

    describe("when the keystore refuses the key", () => {
        beforeEach(() => {
            const rejection = nativeRejection(DEVICE_KEYSTORE_UNAVAILABLE_NATIVE_CODE, NATIVE_DETAILS);
            nativeModule.signMessage.mockRejectedValue(rejection);
            nativeModule.signature.mockRejectedValue(rejection);
        });

        test("signMessage throws DeviceKeystoreUnavailableError with the native diagnostics", async () => {
            const error = await storage.signMessage(ADDRESS, MESSAGE).catch((e: unknown) => e);

            expect(error).toBeInstanceOf(DeviceKeystoreUnavailableError);
            expect((error as DeviceKeystoreUnavailableError).code).toBe("wallet:device-keystore-unavailable");
            expect((error as DeviceKeystoreUnavailableError).details).toBe(NATIVE_DETAILS);
        });

        test("signature throws DeviceKeystoreUnavailableError", async () => {
            await expect(storage.signature(ADDRESS, MESSAGE)).rejects.toBeInstanceOf(DeviceKeystoreUnavailableError);
        });

        test("the key is not deleted", async () => {
            await storage.signMessage(ADDRESS, MESSAGE).catch(() => undefined);

            expect(nativeModule.deleteKey).not.toHaveBeenCalled();
        });
    });

    describe("when signing fails for another reason", () => {
        test("signMessage rethrows the native error unchanged", async () => {
            const rejection = nativeRejection("ERR_UNEXPECTED", "Key not found for address");
            nativeModule.signMessage.mockRejectedValue(rejection);

            await expect(storage.signMessage(ADDRESS, MESSAGE)).rejects.toBe(rejection);
        });
    });

    describe("when signing succeeds", () => {
        test("signMessage returns the native signature", async () => {
            nativeModule.signMessage.mockResolvedValue({ r: "0x01", s: "0x02" });

            await expect(storage.signMessage(ADDRESS, MESSAGE)).resolves.toEqual({ r: "0x01", s: "0x02" });
        });
    });
});
