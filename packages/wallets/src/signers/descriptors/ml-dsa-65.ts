import { Base64 } from "ox";
import type { RegisterSignerParams } from "../../api";
import type { Chain } from "../../chains/chains";
import { getSignerLocator } from "../../utils/signer-locator";
import type {
    ApiSourcedServerSignerConfig,
    InternalSignerConfig,
    MlDsa65SignerConfig,
    RecoverySignerConfigForChain,
    SignerConfigForChain,
} from "../types";
import type { SignerDescriptor } from "./types";

const ML_DSA_65_PUBLIC_KEY_LENGTH = 1952;

const ML_DSA_65_UNAVAILABLE_MESSAGE =
    "No signer is set. ML-DSA-65 signers require calling wallet.useSigner() with the onSign callback before signing operations.\n" +
    'Example: wallet.useSigner({ type: "ml-dsa-65", publicKey: "<base64>", onSign: async (payload) => ... })';

// The round trip rejects text that ox decodes leniently, such as base64url characters.
function isBase64PublicKey(publicKey: unknown): boolean {
    if (typeof publicKey !== "string") {
        return false;
    }
    const bytes = Base64.toBytes(publicKey);
    return bytes.length === ML_DSA_65_PUBLIC_KEY_LENGTH && Base64.fromBytes(bytes) === publicKey;
}

export const mlDsa65SignerDescriptor: SignerDescriptor = {
    type: "ml-dsa-65",

    validateConfig(config: SignerConfigForChain<Chain>): void {
        const { publicKey, onSign } = config as Partial<MlDsa65SignerConfig>;
        if (!isBase64PublicKey(publicKey)) {
            throw new Error(
                `ML-DSA-65 signer requires its public key as base64 of ${ML_DSA_65_PUBLIC_KEY_LENGTH} bytes`
            );
        }
        if (typeof onSign !== "function") {
            throw new Error("ML-DSA-65 signer requires an onSign callback");
        }
    },

    buildInternalConfig(
        config: SignerConfigForChain<Chain> | ApiSourcedServerSignerConfig
    ): InternalSignerConfig<Chain> {
        const mlDsa65Config = config as MlDsa65SignerConfig;
        return { ...mlDsa65Config, locator: getSignerLocator(mlDsa65Config) } as InternalSignerConfig<Chain>;
    },

    canAutoAssemble(config: SignerConfigForChain<Chain> | ApiSourcedServerSignerConfig): boolean {
        return "onSign" in config && typeof config.onSign === "function";
    },

    addSignerPayload(config: SignerConfigForChain<Chain>): RegisterSignerParams["signer"] {
        const { type, publicKey } = config as MlDsa65SignerConfig;
        // API client gap: the generated types predate the ml-dsa-65 signer type, so this payload skips their check.
        return { type, publicKey } as unknown as RegisterSignerParams["signer"];
    },

    matchesRecovery(config: SignerConfigForChain<Chain>, recovery: RecoverySignerConfigForChain<Chain>): boolean {
        return getSignerLocator(config) === getSignerLocator(recovery as SignerConfigForChain<Chain>);
    },
    adoptsRecoveryConfigOnMatch: true,
    signerUnavailableReason: () => ML_DSA_65_UNAVAILABLE_MESSAGE,
};
