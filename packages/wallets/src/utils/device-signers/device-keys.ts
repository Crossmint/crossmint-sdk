import { sha256 } from "@noble/hashes/sha2";
import { decodeBase64, decodeHex, encodeBase64, encodeHex } from "@crossmint/client-signers-cryptography";
import type { DeviceSignerLocator } from "@/signers/types";
import type { DeviceSignerKeyStorage } from "./DeviceSignerKeyStorage";

/**
 * The signature algorithm of a device signer key.
 * - `"p256"`: ECDSA on the P-256 curve with SHA-256. Every storage can create this key.
 * - `"mlDsa87"`: ML-DSA-87 (FIPS 204), a post-quantum signature algorithm. Only some devices can create this key.
 *   Use it in preference to `"mlDsa65"`.
 * - `"mlDsa65"`: ML-DSA-65 (FIPS 204), a post-quantum signature algorithm. Only some devices can create this key.
 */
export type DeviceKeyAlgorithm = "p256" | "mlDsa87" | "mlDsa65";

const P256_COMPONENT_HEX_DIGITS = 64;
const P256_PUBLIC_KEY_BYTES = 65;
const ML_DSA_87_PUBLIC_KEY_BYTES = 2592;
const PUBLIC_KEY_HASH_BYTES = 32;
const DEVICE_LOCATOR_PREFIX = "device:";

export type DeviceKey =
    | { algorithm: "p256"; publicKeyBase64: string; x: `0x${string}`; y: `0x${string}` }
    | { algorithm: "mlDsa87"; publicKeyBase64: string };

export type DeviceKeyApiPublicKey = { x: string; y: string } | `0x${string}`;

export type DeviceLocatorId = { kind: "publicKey"; publicKeyBase64: string } | { kind: "publicKeyHash" };

export function parseDeviceKey(publicKeyBase64: string): DeviceKey {
    const bytes = decodeBase64(publicKeyBase64);
    if (bytes.length === P256_PUBLIC_KEY_BYTES && bytes[0] === 0x04) {
        return {
            algorithm: "p256",
            publicKeyBase64,
            x: `0x${encodeHex(bytes.slice(1, 33))}`,
            y: `0x${encodeHex(bytes.slice(33))}`,
        };
    }
    if (bytes.length === ML_DSA_87_PUBLIC_KEY_BYTES) {
        return { algorithm: "mlDsa87", publicKeyBase64 };
    }
    throw new Error(
        `Unsupported device signer public key: expected ${P256_PUBLIC_KEY_BYTES} bytes starting with 0x04 (P-256) or ${ML_DSA_87_PUBLIC_KEY_BYTES} bytes (ML-DSA-87), got ${bytes.length} bytes`
    );
}

export function deviceKeyLocator(publicKeyBase64: string): DeviceSignerLocator {
    if (decodedLength(publicKeyBase64) === ML_DSA_87_PUBLIC_KEY_BYTES) {
        return `${DEVICE_LOCATOR_PREFIX}${encodeBase64(sha256(decodeBase64(publicKeyBase64)))}`;
    }
    return `${DEVICE_LOCATOR_PREFIX}${publicKeyBase64}`;
}

export function deviceKeyApiPublicKey(key: DeviceKey): DeviceKeyApiPublicKey {
    if (key.algorithm === "p256") {
        return { x: key.x, y: key.y };
    }
    return `0x${encodeHex(decodeBase64(key.publicKeyBase64))}`;
}

export function parseDeviceLocator(locator: string): DeviceLocatorId | null {
    if (!locator.startsWith(DEVICE_LOCATOR_PREFIX)) {
        return null;
    }
    const id = locator.slice(DEVICE_LOCATOR_PREFIX.length);
    if (decodedLength(id) === PUBLIC_KEY_HASH_BYTES) {
        return { kind: "publicKeyHash" };
    }
    return { kind: "publicKey", publicKeyBase64: id };
}

function decodedLength(base64: string): number | null {
    try {
        return decodeBase64(base64).length;
    } catch {
        return null;
    }
}

export async function findLocalDeviceKey(
    deviceSignerKeyStorage: DeviceSignerKeyStorage,
    locator: string,
    address: string
): Promise<string | null> {
    const id = parseDeviceLocator(locator);
    if (id == null) {
        return null;
    }
    if (id.kind === "publicKey") {
        return (await deviceSignerKeyStorage.hasKey(id.publicKeyBase64)) ? id.publicKeyBase64 : null;
    }
    const addressKey = await deviceSignerKeyStorage.getKey(address);
    if (addressKey == null || deviceKeyLocator(addressKey) !== locator) {
        return null;
    }
    return addressKey;
}

export function joinP256Signature(r: string, s: string): string {
    return encodeBase64(new Uint8Array([...p256Component(r), ...p256Component(s)]));
}

function p256Component(hex: string): Uint8Array {
    if (!/^0x[0-9a-fA-F]{64}$/.test(hex)) {
        throw new Error(`Invalid P-256 signature component: expected 0x and ${P256_COMPONENT_HEX_DIGITS} hex digits`);
    }
    return decodeHex(hex.slice(2));
}
