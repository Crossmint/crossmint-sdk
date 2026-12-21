import { beforeEach, describe, expect, test, vi } from "vitest";

import { NativeDeviceSignerKeyStorage } from "./NativeDeviceSignerKeyStorage";

const { nativeModule } = vi.hoisted(() => ({
    nativeModule: { generateKey: vi.fn(async () => "PUBLIC_KEY"), hasKey: vi.fn(async () => true) },
}));

vi.mock("expo", () => ({ requireNativeModule: () => nativeModule }));
vi.mock("expo-device", () => ({}));
vi.mock("./signerLocatorStore", () => ({}));

const ADDRESS = "0x1234567890abcdef1234567890abcdef12345678";

describe("NativeDeviceSignerKeyStorage", () => {
    beforeEach(() => {
        nativeModule.generateKey.mockClear();
        nativeModule.hasKey.mockClear();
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
});
