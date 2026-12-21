import { describe, expect, test } from "vitest";
import {
    DEVICE_SIGNER_NATIVE_ERROR_CODES,
    DeviceKeyUnusableError,
    TransientDeviceKeystoreFailureError,
} from "@crossmint/wallets-sdk";

import { rethrowNativeDeviceSignerError } from "./map-native-device-signer-error";

describe("rethrowNativeDeviceSignerError", () => {
    test("rethrows transient Keystore failures as TransientDeviceKeystoreFailureError", () => {
        expect(() =>
            rethrowNativeDeviceSignerError({
                code: DEVICE_SIGNER_NATIVE_ERROR_CODES.TRANSIENT_DEVICE_KEYSTORE_FAILURE,
                message:
                    'Android Keystore operation failed transiently; retry without deleting the key | meta={"retryPolicy":"unknown"}',
            })
        ).toThrow(TransientDeviceKeystoreFailureError);
    });

    test("rethrows permanent key failures as DeviceKeyUnusableError", () => {
        expect(() =>
            rethrowNativeDeviceSignerError({
                code: DEVICE_SIGNER_NATIVE_ERROR_CODES.DEVICE_KEY_UNUSABLE,
                message:
                    'Android Keystore key is permanently unusable | meta={"reason":"permanently_invalidated"}',
            })
        ).toThrow(DeviceKeyUnusableError);
    });

    test("rethrows unrecognized errors unchanged", () => {
        const original = Object.assign(new Error("CrossmintDeviceSigner.signMessage has been rejected"), {
            code: "ERR_UNEXPECTED",
        });
        expect(() => rethrowNativeDeviceSignerError(original)).toThrow(original);
    });
});
