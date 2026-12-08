import { Base64 } from "ox";
import type { MlDsa65SignerConfig } from "../signers/types";
import { InvalidSignerError } from "./errors";
import { ML_DSA_65_PUBLIC_KEY_LENGTH, ML_DSA_65_SECRET_KEY_LENGTH } from "./ml-dsa-65";

const EMPTY_CONTEXT = new Uint8Array(0);

/**
 * Builds an ML-DSA-65 signer config from a key held in memory, in the shape `ml_dsa65.keygen()` of
 * `@noble/post-quantum` returns. The config works as a delegated signer and as a recovery method on Stellar.
 *
 * `@noble/post-quantum` loads on the first signature, not when the SDK loads: it is ESM-only.
 *
 * @param keypair - The ML-DSA-65 public key (1,952 bytes) and secret key (4,032 bytes)
 * @returns A signer config whose `onSign` signs the decoded approval payload with an empty context.
 *
 * @example
 * ```ts
 * import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
 *
 * const signer = createMlDsa65Signer(ml_dsa65.keygen());
 * await wallet.addSigner(signer);
 * ```
 */
export function createMlDsa65Signer(keypair: { publicKey: Uint8Array; secretKey: Uint8Array }): MlDsa65SignerConfig {
    const { publicKey, secretKey } = keypair;
    assertKeyLength("public", publicKey, ML_DSA_65_PUBLIC_KEY_LENGTH);
    assertKeyLength("secret", secretKey, ML_DSA_65_SECRET_KEY_LENGTH);
    return {
        type: "ml-dsa-65",
        publicKey: Base64.fromBytes(publicKey),
        onSign: async (payload) => {
            // A static import would make CommonJS consumers on Node versions without require(esm) fail when
            // they load the SDK, whether or not they use this signer.
            const { ml_dsa65 } = await import("@noble/post-quantum/ml-dsa.js");
            return Base64.fromBytes(ml_dsa65.sign(Base64.toBytes(payload), secretKey, { context: EMPTY_CONTEXT }));
        },
    };
}

// The message names the key and the lengths only: the key bytes never reach an error or a log.
function assertKeyLength(name: "public" | "secret", key: Uint8Array, expectedLength: number): void {
    if (!ArrayBuffer.isView(key) || key.byteLength !== expectedLength) {
        throw new InvalidSignerError(`ML-DSA-65 ${name} key must be ${expectedLength} bytes`);
    }
}
