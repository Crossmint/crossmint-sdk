import { DeviceKeystoreUnavailableError } from "@crossmint/wallets-sdk";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { DEVICE_KEYSTORE_UNAVAILABLE_NATIVE_CODE, NativeDeviceSignerKeyStorage } from "./NativeDeviceSignerKeyStorage";

const { nativeModule } = vi.hoisted(() => ({
    nativeModule: {
        signMessage: vi.fn(),
        signature: vi.fn(),
        deleteKey: vi.fn(),
        generateKey: vi.fn(async () => "PUBLIC_KEY"),
        hasKey: vi.fn(async () => true),
    },
}));

vi.mock("expo", () => ({ requireNativeModule: () => nativeModule }));
vi.mock("expo-device", () => ({}));
vi.mock("./signerLocatorStore", () => ({}));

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

    describe("generateKey", () => {
        test("creates keys without biometrics by default", async () => {
            await new NativeDeviceSignerKeyStorage().generateKey({ address: ADDRESS });

            expect(nativeModule.generateKey).toHaveBeenCalledWith(ADDRESS, ["p256"], "none", null);
        });

        test("creates keys with the storage's biometric policy", async () => {
            const storage = new NativeDeviceSignerKeyStorage({
                biometricPolicy: "session",
                biometricExpirationTime: 60,
            });

            await storage.generateKey({});

            expect(nativeModule.generateKey).toHaveBeenCalledWith(null, ["p256"], "session", 60);
        });

        test("prefers the policy passed to generateKey over the storage's policy", async () => {
            const storage = new NativeDeviceSignerKeyStorage({ biometricPolicy: "always" });

            await storage.generateKey({ address: ADDRESS, biometricPolicy: "none" });

            expect(nativeModule.generateKey).toHaveBeenCalledWith(ADDRESS, ["p256"], "none", null);
        });

        test("passes the allowed algorithms with the biometric policy", async () => {
            const storage = new NativeDeviceSignerKeyStorage({ biometricPolicy: "always" });

            await storage.generateKey({ address: ADDRESS, algorithms: ["mlDsa87", "p256"] });

            expect(nativeModule.generateKey).toHaveBeenCalledWith(ADDRESS, ["mlDsa87", "p256"], "always", null);
        });

        test("uses a policy set after construction", async () => {
            const storage = new NativeDeviceSignerKeyStorage();

            storage.setBiometricOptions({ biometricPolicy: "always" });
            await storage.generateKey({ address: ADDRESS });

            expect(nativeModule.generateKey).toHaveBeenCalledWith(ADDRESS, ["p256"], "always", null);
        });
    });

    describe("when the session policy has no valid expiration time", () => {
        test.each([0, -5, 1.5, 301, Number.NaN, Number.POSITIVE_INFINITY, undefined])(
            "rejects %s seconds before creating a key",
            async (biometricExpirationTime) => {
                const options = { biometricPolicy: "session", biometricExpirationTime } as never;

                expect(() => new NativeDeviceSignerKeyStorage(options)).toThrow(/biometricExpirationTime/);
                await expect(new NativeDeviceSignerKeyStorage().generateKey(options)).rejects.toThrow(
                    /biometricExpirationTime/
                );
                expect(nativeModule.generateKey).not.toHaveBeenCalled();
            }
        );
    });

    describe("hasKey", () => {
        test("looks up pending keys under the storage's biometric policy", async () => {
            const storage = new NativeDeviceSignerKeyStorage({ biometricPolicy: "always" });

            await storage.hasKey("PUBLIC_KEY");

            expect(nativeModule.hasKey).toHaveBeenCalledWith("PUBLIC_KEY", "always", null);
        });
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
