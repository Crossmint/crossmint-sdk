import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { Base64 } from "ox";
import { describe, expect, it } from "vitest";
import type { Chain, StellarChain } from "../chains/chains";
import { createMlDsa65Signer } from "../utils/create-ml-dsa-65-signer";
import { getSignerDescriptor, type SignerDescriptorContext } from "./descriptors";
import { assembleSigner } from "./index";
import type { MlDsa65SignerConfig, SignerAdapter } from "./types";

// `head -c 1952 /dev/zero | shasum -a 256`, computed outside the SDK so the test shares no hashing code with it.
const ZERO_PUBLIC_KEY_LOCATOR = "ml-dsa-65:77917b9816677102d29f8d1da6bf584cfaea16ff2df7b1645bd7c8a9ff1202b0";
const EMPTY_CONTEXT = new Uint8Array(0);

function assembleOn(chain: Chain, config: MlDsa65SignerConfig): SignerAdapter {
    const descriptorContext = { chain } as SignerDescriptorContext<StellarChain>;
    const internalConfig = getSignerDescriptor<StellarChain>("ml-dsa-65").buildInternalConfig(
        config,
        descriptorContext
    );
    return assembleSigner(chain, internalConfig);
}

// A Stellar approval payload: the base64 of a 32-byte auth entry preimage hash.
function randomApprovalPayload(): string {
    return Base64.fromBytes(crypto.getRandomValues(new Uint8Array(32)));
}

describe("StellarMlDsa65Signer", () => {
    it("returns the locator built from the sha256 of its public key", () => {
        const signer = assembleOn("stellar", {
            type: "ml-dsa-65",
            publicKey: Base64.fromBytes(new Uint8Array(1952)),
            onSign: async () => "",
        });

        expect(signer.locator()).toBe(ZERO_PUBLIC_KEY_LOCATOR);
    });

    describe("when a local key signs an approval payload", () => {
        const keypair = ml_dsa65.keygen();
        const signer = assembleOn("stellar", createMlDsa65Signer(keypair));

        it("returns a signature of the decoded payload that its public key verifies", async () => {
            const payload = randomApprovalPayload();

            const { signature } = await signer.signTransaction(payload);

            const verified = ml_dsa65.verify(Base64.toBytes(signature), Base64.toBytes(payload), keypair.publicKey, {
                context: EMPTY_CONTEXT,
            });
            expect(verified).toBe(true);
        });

        it("returns a signature that another key's public key rejects", async () => {
            const payload = randomApprovalPayload();
            const otherKeypair = ml_dsa65.keygen();

            const { signature } = await signer.signTransaction(payload);

            const verified = ml_dsa65.verify(
                Base64.toBytes(signature),
                Base64.toBytes(payload),
                otherKeypair.publicKey,
                { context: EMPTY_CONTEXT }
            );
            expect(verified).toBe(false);
        });
    });

    describe("when the wallet is not on Stellar", () => {
        it("is refused", () => {
            const config = createMlDsa65Signer(ml_dsa65.keygen());

            expect(() => assembleOn("base-sepolia", config)).toThrow("ML-DSA-65 signers are supported on Stellar only");
        });
    });
});
