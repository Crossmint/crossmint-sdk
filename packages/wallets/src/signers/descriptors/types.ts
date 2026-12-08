import type { HandshakeParent } from "@crossmint/client-sdk-window";
import type { signerInboundEvents, signerOutboundEvents } from "@crossmint/client-signers";
import type { Crossmint } from "@crossmint/common-sdk-base";
import type { RegisterSignerParams } from "../../api";
import type { Chain } from "../../chains/chains";
import type { DeviceSignerKeyStorage } from "../../utils/device-signers/DeviceSignerKeyStorage";
import type { Callbacks } from "../../wallets/types";
import type { ServerSignerResolver } from "../server/resolver";
import type {
    ApiSourcedServerSignerConfig,
    InternalSignerConfig,
    PasskeyProvider,
    RecoverySignerConfigForChain,
    SignerConfigForChain,
} from "../types";

export interface SignerDescriptorContext<C extends Chain> {
    chain: C;
    walletAddress: string;
    crossmint: Crossmint;
    clientTEEConnection?: HandshakeParent<typeof signerOutboundEvents, typeof signerInboundEvents>;
    resetSignerFrame?: () => Promise<void>;
    onAuthRequired?: Callbacks["onAuthRequired"];
    deviceSignerKeyStorage?: DeviceSignerKeyStorage;
    passkeyProvider?: PasskeyProvider;
    serverSigners: ServerSignerResolver;
}

export interface SignerDescriptor<C extends Chain = Chain> {
    readonly type: "email" | "phone" | "passkey" | "device" | "api-key" | "server" | "external-wallet" | "ml-dsa-65";
    /** Throws when the signer type cannot be used on `chain`. Absent when every chain takes the type. */
    assertChainSupported?(chain: Chain): void;
    validateConfig(config: SignerConfigForChain<C>): void;
    /**
     * Throws when the config cannot be registered, before addSigner, addRecoveryMethod or wallet creation send
     * it. It checks the fields the API stores only, so a config without its signing callback passes.
     */
    validateRegistration?(config: SignerConfigForChain<C>): void;
    buildInternalConfig(
        config: SignerConfigForChain<C> | ApiSourcedServerSignerConfig,
        ctx: SignerDescriptorContext<C>
    ): InternalSignerConfig<C>;
    canAutoAssemble(
        config: SignerConfigForChain<C> | ApiSourcedServerSignerConfig,
        ctx: SignerDescriptorContext<C>
    ): boolean;
    /**
     * Completes a config the API cannot register as given, before addSigner / addRecoveryMethod send it (a passkey
     * without a credential id gets its credential created). Returns the config unchanged when nothing is missing.
     */
    prepareRegistration?(
        config: SignerConfigForChain<C>,
        ctx: SignerDescriptorContext<C>
    ): Promise<SignerConfigForChain<C>>;
    addSignerPayload(config: SignerConfigForChain<C>, ctx: SignerDescriptorContext<C>): RegisterSignerParams["signer"];
    matchesRecovery(
        config: SignerConfigForChain<C>,
        recovery: RecoverySignerConfigForChain<C>,
        ctx: SignerDescriptorContext<C>
    ): boolean;
    /**
     * When matchesRecovery is true, whether to replace the stored recovery config with the
     * user-provided one. False for passkey: its recovery match is type-only (the api-sourced
     * recovery config has no credential id), so adopting the user's id-bearing config could
     * overwrite the recovery identity with the wrong credential.
     */
    readonly adoptsRecoveryConfigOnMatch: boolean;
    /**
     * Type-specific guidance for SignerManager.require() when no signer is active: the message
     * explaining how to make this recovery signer usable (server secret / external-wallet onSign),
     * or null when there is no type-specific guidance — require() then applies the generic
     * auto-assemblability fallback.
     */
    signerUnavailableReason(): string | null;
}
