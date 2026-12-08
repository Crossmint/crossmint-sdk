import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { Base64 } from "ox";
import type { MlDsa65SignerConfig } from "../signers/types";

const EMPTY_CONTEXT = new Uint8Array(0);

/**
 * Builds an ML-DSA-65 signer config from a key held in memory, in the shape `ml_dsa65.keygen()` of
 * `@noble/post-quantum` returns. The config works as a delegated signer and as a recovery method on Stellar.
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
    return {
        type: "ml-dsa-65",
        publicKey: Base64.fromBytes(publicKey),
        onSign: async (payload) =>
            Base64.fromBytes(ml_dsa65.sign(Base64.toBytes(payload), secretKey, { context: EMPTY_CONTEXT })),
    };
}
