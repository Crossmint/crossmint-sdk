import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex } from "@noble/hashes/utils";
import { Base64 } from "ox";
import type { Chain } from "../chains/chains";
import type { MlDsa65SignerLocator } from "../signers/types";
import { InvalidSignerError } from "./errors";

export const ML_DSA_65_PUBLIC_KEY_LENGTH = 1952;
export const ML_DSA_65_SECRET_KEY_LENGTH = 4032;

const ML_DSA_65_LOCATOR_PREFIX = "ml-dsa-65:";

/** Only the Stellar smart wallet contract verifies ML-DSA-65 signatures, so every other chain refuses the signer. */
export function assertMlDsa65Chain(chain: Chain): void {
    if (chain !== "stellar") {
        throw new InvalidSignerError("ML-DSA-65 signers are supported on Stellar only");
    }
}

/**
 * The 1,952 bytes of a public key given as standard padded base64, the only form the API accepts.
 * ox decodes leniently (base64url characters, missing padding, characters outside the alphabet), so the text
 * must also be exactly what its bytes encode to.
 */
export function mlDsa65PublicKeyBytes(publicKey: unknown): Uint8Array {
    if (typeof publicKey === "string") {
        const bytes = Base64.toBytes(publicKey);
        if (bytes.length === ML_DSA_65_PUBLIC_KEY_LENGTH && Base64.fromBytes(bytes) === publicKey) {
            return bytes;
        }
    }
    throw new InvalidSignerError(
        `ML-DSA-65 signer requires its public key as base64 of ${ML_DSA_65_PUBLIC_KEY_LENGTH} bytes (standard alphabet, padded)`
    );
}

/** What names an ML-DSA-65 signer: its public key, or the locator of an entry the API listed without the key. */
export type MlDsa65SignerIdentity = { publicKey?: unknown; locator?: unknown };

/**
 * The locator of an ML-DSA-65 signer: `ml-dsa-65:` and the lowercase hex sha256 of its public key.
 * An entry the API listed without its public key is named by the locator the API gave it.
 */
export function mlDsa65SignerLocator(signer: MlDsa65SignerIdentity): MlDsa65SignerLocator {
    if (signer.publicKey != null) {
        return `${ML_DSA_65_LOCATOR_PREFIX}${bytesToHex(sha256(mlDsa65PublicKeyBytes(signer.publicKey)))}`;
    }
    if (isMlDsa65Locator(signer.locator)) {
        return signer.locator;
    }
    throw new InvalidSignerError("ML-DSA-65 signer has neither a public key nor a locator");
}

function isMlDsa65Locator(locator: unknown): locator is MlDsa65SignerLocator {
    return typeof locator === "string" && locator.startsWith(ML_DSA_65_LOCATOR_PREFIX);
}
