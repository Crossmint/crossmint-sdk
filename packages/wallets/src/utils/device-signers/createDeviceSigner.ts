import type { DeviceSignerKeyStorage } from "./DeviceSignerKeyStorage";
import { deviceKeyApiPublicKey, deviceKeyLocator, parseDeviceKey } from "./device-keys";
import type { DeviceSignerConfig } from "@/signers/types";

/**
 * Creates a device signer from the key that the key storage holds for `address`, or from a new P-256 key pair.
 *
 * @param deviceKeyStorage - The device key storage implementation to use for key generation.
 * @param address - Optional address of the wallet to associate the device signer with.
 * @returns A device signer descriptor containing the type, public key, and locator. The public key is `{ x, y }` for a
 *          P-256 key, or `0x` and the hex of the key for an ML-DSA-87 key.
 *
 * @example
 * ```ts
 * const signer = await createDeviceSigner(deviceKeyStorage);
 * // signer = { type: "device", publicKey: { x, y }, locator: "device:<pubkey64>" }
 * ```
 */
export async function createDeviceSigner(
    deviceKeyStorage: DeviceSignerKeyStorage,
    address?: string
): Promise<DeviceSignerConfig> {
    const existingKey = address != null ? await deviceKeyStorage.getKey(address) : null;
    const deviceKey = parseDeviceKey(existingKey ?? (await deviceKeyStorage.generateKey({ address })));

    return {
        type: "device",
        publicKey: deviceKeyApiPublicKey(deviceKey),
        locator: deviceKeyLocator(deviceKey.publicKeyBase64),
        name: deviceKeyStorage.getDeviceName(),
    };
}
