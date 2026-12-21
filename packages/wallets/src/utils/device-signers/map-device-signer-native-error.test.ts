import { describe, expect, test } from "vitest";

import {
    DEVICE_SIGNER_NATIVE_ERROR_CODES,
    DeviceKeyUnusableError,
    DeviceKeyUserAuthenticationRequiredError,
    shouldDeleteDeviceKeyForError,
    TransientDeviceKeystoreFailureError,
} from "../errors";
import { mapDeviceSignerNativeError, rethrowMappedDeviceSignerNativeError } from "./map-device-signer-native-error";

describe("mapDeviceSignerNativeError", () => {
    test("maps transient Keystore failures without suggesting key deletion", () => {
        const mapped = mapDeviceSignerNativeError({
            code: DEVICE_SIGNER_NATIVE_ERROR_CODES.TRANSIENT_DEVICE_KEYSTORE_FAILURE,
            message:
                'Android Keystore operation failed transiently; retry without deleting the key | meta={"keystoreErrorCode":4,"retryPolicy":"after_next_reboot"}',
        });

        expect(mapped).toBeInstanceOf(TransientDeviceKeystoreFailureError);
        const error = mapped as TransientDeviceKeystoreFailureError;
        expect(error.keystoreErrorCode).toBe(4);
        expect(error.retryPolicy).toBe("after_next_reboot");
        expect(error.message).toContain("without deleting");
        expect(shouldDeleteDeviceKeyForError(error)).toBe(false);
    });

    test("maps permanently unusable keys as safe to delete", () => {
        const mapped = mapDeviceSignerNativeError({
            code: DEVICE_SIGNER_NATIVE_ERROR_CODES.DEVICE_KEY_UNUSABLE,
            message:
                'Android Keystore key is permanently unusable | meta={"keystoreErrorCode":7,"reason":"corrupted"}',
        });

        expect(mapped).toBeInstanceOf(DeviceKeyUnusableError);
        const error = mapped as DeviceKeyUnusableError;
        expect(error.keystoreErrorCode).toBe(7);
        expect(error.reason).toBe("corrupted");
        expect(shouldDeleteDeviceKeyForError(error)).toBe(true);
    });

    test("maps user authentication required without deletion guidance", () => {
        const mapped = mapDeviceSignerNativeError({
            code: DEVICE_SIGNER_NATIVE_ERROR_CODES.DEVICE_KEY_USER_AUTHENTICATION_REQUIRED,
            message: "Device unlock or user authentication is required to use the keystore key",
        });

        expect(mapped).toBeInstanceOf(DeviceKeyUserAuthenticationRequiredError);
        expect(shouldDeleteDeviceKeyForError(mapped)).toBe(false);
    });

    test("returns undefined for unrelated native errors", () => {
        expect(mapDeviceSignerNativeError({ code: "ERR_UNEXPECTED", message: "boom" })).toBeUndefined();
        expect(mapDeviceSignerNativeError(new Error("plain"))).toBeUndefined();
        expect(mapDeviceSignerNativeError("string-error")).toBeUndefined();
    });

    test("passes through already-typed Keystore errors", () => {
        const original = new DeviceKeyUnusableError("already typed", { reason: "unrecoverable" });
        expect(mapDeviceSignerNativeError(original)).toBe(original);
    });
});

describe("rethrowMappedDeviceSignerNativeError", () => {
    test("rethrows a typed transient failure", () => {
        expect(() =>
            rethrowMappedDeviceSignerNativeError({
                code: DEVICE_SIGNER_NATIVE_ERROR_CODES.TRANSIENT_DEVICE_KEYSTORE_FAILURE,
                message: "transient",
            })
        ).toThrow(TransientDeviceKeystoreFailureError);
    });

    test("rethrows the original error when unmapped", () => {
        const original = new Error("unrelated signing failure");
        expect(() => rethrowMappedDeviceSignerNativeError(original)).toThrow(original);
    });
});

describe("shouldDeleteDeviceKeyForError", () => {
    test("is true only for DeviceKeyUnusableError", () => {
        expect(shouldDeleteDeviceKeyForError(new DeviceKeyUnusableError())).toBe(true);
        expect(shouldDeleteDeviceKeyForError(new TransientDeviceKeystoreFailureError())).toBe(false);
        expect(shouldDeleteDeviceKeyForError(new DeviceKeyUserAuthenticationRequiredError())).toBe(false);
        expect(shouldDeleteDeviceKeyForError(new Error("InvalidKeyException: Keystore operation failed"))).toBe(
            false
        );
    });
});
