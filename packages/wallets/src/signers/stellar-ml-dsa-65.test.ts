import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { Base64 } from "ox";
import { describe, expect, it } from "vitest";
import type { Chain, StellarChain } from "../chains/chains";
import { createMlDsa65Signer } from "../utils/create-ml-dsa-65-signer";
import { InvalidSignerError } from "../utils/errors";
import {
    createMlDsa65ApiEntry,
    createMlDsa65TestSigner,
    mlDsa65LocatorOf,
    randomMlDsa65PublicKey,
    signatureOver,
} from "../wallets/__tests__/test-helpers";
import { getSignerDescriptor, type SignerDescriptorContext } from "./descriptors";
import { assembleSigner } from "./index";
import type { MlDsa65SignerConfig, SignerAdapter } from "./types";

// `head -c 1952 /dev/zero | shasum -a 256`, computed outside the SDK so the test shares no hashing code with it.
const ZERO_PUBLIC_KEY_LOCATOR = "ml-dsa-65:77917b9816677102d29f8d1da6bf584cfaea16ff2df7b1645bd7c8a9ff1202b0";
const EMPTY_CONTEXT = new Uint8Array(0);

function assembleOn(chain: Chain, config: MlDsa65SignerConfig): SignerAdapter<"ml-dsa-65"> {
    const descriptorContext = { chain } as SignerDescriptorContext<StellarChain>;
    const internalConfig = getSignerDescriptor<StellarChain>("ml-dsa-65").buildInternalConfig(
        config,
        descriptorContext
    );
    return assembleSigner(chain, internalConfig) as SignerAdapter<"ml-dsa-65">;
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

    it("returns the locator the API gives a random public key", () => {
        const config = createMlDsa65TestSigner();

        expect(assembleOn("stellar", config).locator()).toBe(mlDsa65LocatorOf(config.publicKey));
    });

    it("gives onSign the approval payload as received and returns its signature", async () => {
        const config = createMlDsa65TestSigner();
        const payload = randomApprovalPayload();

        const result = await assembleOn("stellar", config).signTransaction(payload);

        expect(config.onSign).toHaveBeenCalledExactlyOnceWith(payload);
        expect(result).toEqual({ signature: signatureOver(payload) });
    });

    it("refuses signMessage, as Stellar wallets sign no messages", async () => {
        const config = createMlDsa65TestSigner();

        await expect(assembleOn("stellar", config).signMessage("hello")).rejects.toThrow(
            "signMessage method not implemented for stellar ML-DSA-65 signer"
        );
        expect(config.onSign).not.toHaveBeenCalled();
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

    describe("when the config is the entry the API listed, without an onSign callback", () => {
        it("refuses to sign an approval and says how to pass the callback", async () => {
            const entry = createMlDsa65ApiEntry(randomMlDsa65PublicKey()) as unknown as MlDsa65SignerConfig;

            await expect(assembleOn("stellar", entry).signTransaction(randomApprovalPayload())).rejects.toThrow(
                new InvalidSignerError(
                    "ML-DSA-65 signer has no onSign callback. Pass the signer config with its onSign callback to wallet.useSigner() or wallet.useRecoveryMethod()."
                )
            );
        });
    });

    describe("when the wallet is not on Stellar", () => {
        it.each<Chain>(["base-sepolia", "base", "solana"])("is refused on %s", (chain) => {
            const config = createMlDsa65Signer(ml_dsa65.keygen());

            expect(() => assembleOn(chain, config)).toThrow(
                new InvalidSignerError("ML-DSA-65 signers are supported on Stellar only")
            );
        });
    });
});
