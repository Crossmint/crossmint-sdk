import { describe, expectTypeOf, it } from "vitest";
import type {
    Chain,
    MlDsa65SignerConfig,
    Signer,
    SignerConfigForChain,
    SignerStatus,
    Wallet,
    WalletCreateArgs,
} from "../index";

type MlDsa65ConfigOn<C extends Chain> = Extract<SignerConfigForChain<C>, { type: "ml-dsa-65" }>;
type RecoveryMethodOf<C extends Chain> = NonNullable<WalletCreateArgs<C>["recoveryMethods"]>[number];
type SignerOf<C extends Chain> = NonNullable<WalletCreateArgs<C>["signers"]>[number];
type ListedMlDsa65Signer = Extract<Signer, { type: "ml-dsa-65" }>;

declare const evmWallet: Wallet<"base-sepolia">;
declare const solanaWallet: Wallet<"solana">;
declare const stellarWallet: Wallet<"stellar">;

describe("MlDsa65SignerConfig", () => {
    it("is a signer config on Stellar", () => {
        expectTypeOf<MlDsa65ConfigOn<"stellar">>().toEqualTypeOf<MlDsa65SignerConfig>();
    });

    it("is no signer config on EVM chains and Solana", () => {
        expectTypeOf<MlDsa65ConfigOn<"base-sepolia">>().toBeNever();
        expectTypeOf<MlDsa65ConfigOn<"base">>().toBeNever();
        expectTypeOf<MlDsa65ConfigOn<"solana">>().toBeNever();
    });

    it("is a recovery method and a signer of a Stellar wallet at creation", () => {
        expectTypeOf<MlDsa65SignerConfig>().toMatchTypeOf<RecoveryMethodOf<"stellar">>();
        expectTypeOf<MlDsa65SignerConfig>().toMatchTypeOf<SignerOf<"stellar">>();
    });

    it("is neither at the creation of an EVM or Solana wallet", () => {
        expectTypeOf<MlDsa65SignerConfig>().not.toMatchTypeOf<RecoveryMethodOf<"base-sepolia">>();
        expectTypeOf<MlDsa65SignerConfig>().not.toMatchTypeOf<SignerOf<"base-sepolia">>();
        expectTypeOf<MlDsa65SignerConfig>().not.toMatchTypeOf<RecoveryMethodOf<"solana">>();
        expectTypeOf<MlDsa65SignerConfig>().not.toMatchTypeOf<SignerOf<"solana">>();
    });

    it("goes to every signer method of a Stellar wallet", () => {
        expectTypeOf<MlDsa65SignerConfig>().toMatchTypeOf<Parameters<typeof stellarWallet.addSigner>[0]>();
        expectTypeOf<MlDsa65SignerConfig>().toMatchTypeOf<Parameters<typeof stellarWallet.addRecoveryMethod>[0]>();
        expectTypeOf<MlDsa65SignerConfig>().toMatchTypeOf<Parameters<typeof stellarWallet.useSigner>[0]>();
        expectTypeOf<MlDsa65SignerConfig>().toMatchTypeOf<Parameters<typeof stellarWallet.useRecoveryMethod>[0]>();
        expectTypeOf<MlDsa65SignerConfig>().toMatchTypeOf<Parameters<typeof stellarWallet.removeSigner>[0]>();
        expectTypeOf<MlDsa65SignerConfig>().toMatchTypeOf<Parameters<typeof stellarWallet.removeRecoveryMethod>[0]>();
    });

    it("goes to no signer method of an EVM or Solana wallet", () => {
        expectTypeOf<MlDsa65SignerConfig>().not.toMatchTypeOf<Parameters<typeof evmWallet.addSigner>[0]>();
        expectTypeOf<MlDsa65SignerConfig>().not.toMatchTypeOf<Parameters<typeof evmWallet.addRecoveryMethod>[0]>();
        expectTypeOf<MlDsa65SignerConfig>().not.toMatchTypeOf<Parameters<typeof evmWallet.useSigner>[0]>();
        expectTypeOf<MlDsa65SignerConfig>().not.toMatchTypeOf<Parameters<typeof evmWallet.useRecoveryMethod>[0]>();
        expectTypeOf<MlDsa65SignerConfig>().not.toMatchTypeOf<Parameters<typeof solanaWallet.addSigner>[0]>();
        expectTypeOf<MlDsa65SignerConfig>().not.toMatchTypeOf<Parameters<typeof solanaWallet.addRecoveryMethod>[0]>();
        expectTypeOf<MlDsa65SignerConfig>().not.toMatchTypeOf<Parameters<typeof solanaWallet.useSigner>[0]>();
        expectTypeOf<MlDsa65SignerConfig>().not.toMatchTypeOf<Parameters<typeof solanaWallet.useRecoveryMethod>[0]>();
    });
});

describe("Signer", () => {
    it("lists an ML-DSA-65 signer by its public key, locator and status", () => {
        expectTypeOf<ListedMlDsa65Signer["publicKey"]>().toEqualTypeOf<string>();
        expectTypeOf<ListedMlDsa65Signer["locator"]>().toEqualTypeOf<string>();
        expectTypeOf<ListedMlDsa65Signer["status"]>().toEqualTypeOf<SignerStatus>();
    });

    it("is what a Stellar wallet lists its signers as", () => {
        expectTypeOf<Awaited<ReturnType<typeof stellarWallet.signers>>>().toEqualTypeOf<Signer[]>();
    });
});
