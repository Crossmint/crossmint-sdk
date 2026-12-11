import { decodeHex, encodeBase64 } from "@crossmint/client-signers-cryptography";

/**
 * The signature algorithm of a device signer key.
 * - `"p256"`: ECDSA on the P-256 curve with SHA-256. Every storage can create this key.
 * - `"mlDsa87"`: ML-DSA-87 (FIPS 204), a post-quantum signature algorithm. Only some devices can create this key.
 *   Use it in preference to `"mlDsa65"`.
 * - `"mlDsa65"`: ML-DSA-65 (FIPS 204), a post-quantum signature algorithm. Only some devices can create this key.
 */
export type DeviceKeyAlgorithm = "p256" | "mlDsa87" | "mlDsa65";

const P256_COMPONENT_HEX_DIGITS = 64;

export function joinP256Signature(r: string, s: string): string {
    return encodeBase64(new Uint8Array([...p256Component(r), ...p256Component(s)]));
}

function p256Component(hex: string): Uint8Array {
    if (!/^0x[0-9a-fA-F]{64}$/.test(hex)) {
        throw new Error(`Invalid P-256 signature component: expected 0x and ${P256_COMPONENT_HEX_DIGITS} hex digits`);
    }
    return decodeHex(hex.slice(2));
}
