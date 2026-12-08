import type { RegisterSignerParams } from "../../api";
import type { Chain } from "../../chains/chains";
import { InvalidSignerError } from "../../utils/errors";
import {
    type MlDsa65SignerIdentity,
    assertMlDsa65Chain,
    mlDsa65PublicKeyBytes,
    mlDsa65SignerLocator,
} from "../../utils/ml-dsa-65";
import type {
    ApiSourcedServerSignerConfig,
    InternalSignerConfig,
    MlDsa65RegistrationInput,
    MlDsa65SignerConfig,
    RecoverySignerConfigForChain,
    SignerConfigForChain,
} from "../types";
import type { SignerDescriptor } from "./types";

const ML_DSA_65_UNAVAILABLE_MESSAGE =
    "No signer is set. ML-DSA-65 signers require calling wallet.useSigner() with the onSign callback before signing operations.\n" +
    'Example: wallet.useSigner({ type: "ml-dsa-65", publicKey: "<base64>", onSign: async (payload) => ... })';

/** What the API registers for an ML-DSA-65 signer or recovery method: its public key, never the `onSign` callback. */
export function mlDsa65RegistrationInput(config: Pick<MlDsa65SignerConfig, "publicKey">): MlDsa65RegistrationInput {
    return { type: "ml-dsa-65", publicKey: config.publicKey };
}

export const mlDsa65SignerDescriptor: SignerDescriptor = {
    type: "ml-dsa-65",

    assertChainSupported: assertMlDsa65Chain,

    validateConfig(config: SignerConfigForChain<Chain>): void {
        const { publicKey, onSign } = config as Partial<MlDsa65SignerConfig>;
        mlDsa65PublicKeyBytes(publicKey);
        if (typeof onSign !== "function") {
            throw new InvalidSignerError("ML-DSA-65 signer requires an onSign callback");
        }
    },

    // Registering a signer needs its public key only: the key that signs can be held elsewhere.
    validateRegistration(config: SignerConfigForChain<Chain>): void {
        mlDsa65PublicKeyBytes((config as Partial<MlDsa65SignerConfig>).publicKey);
    },

    buildInternalConfig(
        config: SignerConfigForChain<Chain> | ApiSourcedServerSignerConfig
    ): InternalSignerConfig<Chain> {
        const mlDsa65Config = config as MlDsa65SignerConfig;
        return { ...mlDsa65Config, locator: mlDsa65SignerLocator(mlDsa65Config) } as InternalSignerConfig<Chain>;
    },

    canAutoAssemble(config: SignerConfigForChain<Chain> | ApiSourcedServerSignerConfig): boolean {
        return "onSign" in config && typeof config.onSign === "function";
    },

    addSignerPayload(config: SignerConfigForChain<Chain>): RegisterSignerParams["signer"] {
        return mlDsa65RegistrationInput(config as MlDsa65SignerConfig);
    },

    matchesRecovery(config: SignerConfigForChain<Chain>, recovery: RecoverySignerConfigForChain<Chain>): boolean {
        return (
            mlDsa65SignerLocator(config as MlDsa65SignerConfig) ===
            mlDsa65SignerLocator(recovery as MlDsa65SignerIdentity)
        );
    },
    adoptsRecoveryConfigOnMatch: true,
    signerUnavailableReason: () => ML_DSA_65_UNAVAILABLE_MESSAGE,
};
