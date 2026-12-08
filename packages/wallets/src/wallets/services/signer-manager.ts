import { ApiClientError } from "@crossmint/common-sdk-base";

import type { ApiClient, GetSignerResponse, Signer as APISigner, WalletLocator } from "../../api";
import type { Chain } from "../../chains/chains";
import { getSignerDescriptor, type SignerDescriptorContext } from "../../signers/descriptors";
import type { ServerSignerResolver } from "../../signers/server/resolver";
import { assembleSigner } from "../../signers";
import {
    isApiSourcedServerSignerConfig,
    isQuorumSigner,
    type InternalSignerConfig,
    type QuorumLocator,
    type QuorumSigner,
    type RecoverySignerConfigForChain,
    type SignerAdapter,
    type SignerConfigForChain,
    type SignerLocator,
    throwIfQuorumSigner,
} from "../../signers/types";
import { InvalidRecoveryConfigError, RecoveryMethodRequiredError } from "../../utils/errors";
import { getSignerLocator, hasQuorumLocatorPrefix, isSameSignerLocator } from "../../utils/signer-locator";
import {
    getPendingSignerOperation,
    mapApiSignerToSigner,
    registrationDesignatedMembers,
    registrationQuorum,
} from "../../utils/signer-mapping";
import { resolveSignerChangeRole } from "../../quorum/roles";
import { walletsLogger } from "../../logger";
import type { PendingSignerOperation, Signer as WalletSigner, SignerStatus, WalletOptions } from "../types";

export type SignerManagerParams<C extends Chain> = {
    apiClient: ApiClient;
    options: WalletOptions | undefined;
    chain: C;
    walletAddress: string;
    walletLocator: () => WalletLocator;
    serverSignerResolver: ServerSignerResolver;
    /** The wallet's recovery signers; the first entry is the primary one. Must not be empty. */
    recoverySigners: Array<RecoverySignerConfigForChain<C>>;
    initialSigners: SignerConfigForChain<C>[];
    signers: () => Promise<WalletSigner[]>;
    signer?: SignerAdapter;
};

const USE_SIGNER_REQUIRED =
    "No signer is set. This wallet requires calling wallet.useSigner() before signing operations.";

// The API answers 404 for a signer the wallet does not have, and the client throws it as an ApiClientError.
function isSignerNotFound(error: unknown): boolean {
    return error instanceof ApiClientError && error.status === 404;
}

/** A recovery method that signs on its own, as opposed to a quorum. */
type SingleRecoverySigner<C extends Chain> = Exclude<RecoverySignerConfigForChain<C>, QuorumSigner>;

function isSingleRecovery<C extends Chain>(entry: RecoverySignerConfigForChain<C>): entry is SingleRecoverySigner<C> {
    return !isQuorumSigner(entry);
}

// How a signer change picks its approver: an explicit `signer` option.
export type ApproverRequest = { explicit?: string };

/** The approver a signer change sends, and the key that signs its approval: null for a quorum, created unsigned. */
export type Approver = { locator: string | undefined; signer: SignerAdapter | null };

/** A key selected with useRecoveryMethod() that is only a member of a recovery quorum, and its member locator. */
export type RecoveryMember<C extends Chain> = { config: RecoverySignerConfigForChain<C>; locator: string };

export class SignerManager<C extends Chain> {
    #activeSigner: SignerAdapter | undefined;
    #recoverySigners: Array<RecoverySignerConfigForChain<C>>;
    #selectedRecovery: { index: number; config: RecoverySignerConfigForChain<C> } | null = null;
    // A key selected with useRecoveryMethod() that is only a member of a recovery quorum: that quorum approves.
    #selectedMember: RecoveryMember<C> | null = null;
    #apiClient: ApiClient;
    #options: WalletOptions | undefined;
    #chain: C;
    #walletAddress: string;
    #walletLocator: () => WalletLocator;
    #serverSignerResolver: ServerSignerResolver;
    #initialSigners: SignerConfigForChain<C>[];
    #signers: () => Promise<WalletSigner[]>;

    constructor(params: SignerManagerParams<C>) {
        this.#apiClient = params.apiClient;
        this.#options = params.options;
        this.#chain = params.chain;
        this.#walletAddress = params.walletAddress;
        this.#walletLocator = params.walletLocator;
        this.#serverSignerResolver = params.serverSignerResolver;
        if (params.recoverySigners.length === 0) {
            throw new InvalidRecoveryConfigError("At least one recovery signer is required");
        }
        this.#recoverySigners = [...params.recoverySigners];
        this.#initialSigners = params.initialSigners;
        this.#signers = params.signers;
        this.#activeSigner = params.signer;
    }

    get activeSigner(): SignerAdapter | undefined {
        return this.#activeSigner;
    }

    setActiveSigner(signer: SignerAdapter | undefined): void {
        this.#activeSigner = signer;
    }

    /** The primary recovery signer, i.e. `recoverySigners[0]`. */
    get recovery(): RecoverySignerConfigForChain<C> {
        return this.#recoverySigners[0];
    }

    get recoverySigners(): Array<RecoverySignerConfigForChain<C>> {
        return [...this.#recoverySigners];
    }

    /** Delegated signers that sign on their own: every initial signer except quorums. */
    get singleInitialSigners(): SignerConfigForChain<C>[] {
        return this.#initialSigners.filter((signer) => !isQuorumSigner(signer));
    }

    /** The first recovery method that signs on its own, or null when every recovery method is a quorum. */
    get defaultRecovery(): SingleRecoverySigner<C> | null {
        return this.#singleRecoverySigners()[0] ?? null;
    }

    /** Recovery methods that sign on their own, in order: every recovery method except quorums. */
    #singleRecoverySigners(): SingleRecoverySigner<C>[] {
        return this.#recoverySigners.filter(isSingleRecovery);
    }

    // The recovery method `locator` names. The selected config wins over the stored entry: it carries what the caller
    // gave useRecoveryMethod() (a passkey callback, a credential id) and the stored entry does not.
    #recoveryNamed(locator: string): SingleRecoverySigner<C> | null {
        const isNamed = (entry: SingleRecoverySigner<C>) => {
            const stored = this.recoveryLocator(entry);
            return stored != null && isSameSignerLocator(stored, locator);
        };
        const selected = this.selectedRecovery;
        if (selected != null && isSingleRecovery(selected) && isNamed(selected)) {
            return selected;
        }
        return this.#singleRecoverySigners().find(isNamed) ?? null;
    }

    /** The default recovery method; throws when every recovery method is a quorum, which signs only through its members. */
    requireDefaultRecovery(): SingleRecoverySigner<C> {
        const recovery = this.defaultRecovery;
        if (recovery == null) {
            const quorums = this.#recoverySigners.filter(isQuorumSigner).map((quorum) => quorum.locator);
            throw new RecoveryMethodRequiredError(
                `Every recovery method of this wallet is a quorum (${quorums.join(", ")}), which signs only through its members. ` +
                    "Call wallet.useSigner() with a member's key to act as the quorum, or read wallet.recoveryMethods."
            );
        }
        return recovery;
    }

    /** The recovery method explicitly selected via `useRecoveryMethod()`, if any. */
    get selectedRecovery(): RecoverySignerConfigForChain<C> | null {
        return this.#selectedRecovery?.config ?? null;
    }

    /**
     * Select the recovery signer at `index` to authorize admin operations. `config` is the form to assemble it
     * from when the stored one is not usable on its own (a passkey recovery is stored without its credential
     * id, so the caller's id-bearing config is kept for the selection without rewriting the recovery list).
     */
    selectRecovery(index: number, config: RecoverySignerConfigForChain<C> = this.#recoverySigners[index]): void {
        this.#assertRecoveryIndex(index);
        this.#selectedRecovery = { index, config };
        this.#selectedMember = null;
    }

    /** The member selected with {@link selectRecoveryMember}, if any. */
    get selectedMember(): RecoveryMember<C> | null {
        return this.#selectedMember;
    }

    /** Select a key that is only a member of a recovery quorum: signer changes are then approved by that quorum. */
    selectRecoveryMember(config: RecoverySignerConfigForChain<C>, locator: string): void {
        this.#selectedMember = { config, locator };
        this.#selectedRecovery = null;
    }

    /** A selected member signs approvals with its own key when no key is active (EDD 007 §7 use case 6). */
    get memberStandsIn(): boolean {
        return this.#activeSigner == null && this.#selectedMember != null;
    }

    descriptorContext(): SignerDescriptorContext<C> {
        return {
            chain: this.#chain,
            walletAddress: this.#walletAddress,
            crossmint: this.#apiClient.crossmint,
            clientTEEConnection: this.#options?.clientTEEConnection,
            resetSignerFrame: this.#options?.resetSignerFrame,
            onAuthRequired: this.#options?.callbacks?.onAuthRequired,
            deviceSignerKeyStorage: this.#options?.deviceSignerKeyStorage,
            passkeyProvider: this.#options?.passkeyProvider,
            serverSigners: this.#serverSignerResolver,
        };
    }

    /** Replace the recovery signer at `index` with the caller's (typically fuller) config for the same signer. */
    adoptRecoveryConfig(index: number, config: SignerConfigForChain<C>): void {
        this.#assertRecoveryIndex(index);
        this.#recoverySigners[index] = config as RecoverySignerConfigForChain<C>;
    }

    /**
     * Replace a secret-carrying server recovery config with its address-only form, so the secret is
     * never retained (or exposed through `recoverySigners`) once the derivation has been resolved.
     */
    stripSecretFromRecovery(index: number, resolvedAddress: string): void {
        this.#assertRecoveryIndex(index);
        const recovery = this.#recoverySigners[index];
        if (recovery.type === "server" && !isApiSourcedServerSignerConfig(recovery)) {
            this.#recoverySigners[index] = {
                type: "server",
                address: resolvedAddress,
            } as RecoverySignerConfigForChain<C>;
        }
    }

    /** Record a recovery method once the API has confirmed it was added to the wallet. */
    addRecoverySigner(config: RecoverySignerConfigForChain<C>): void {
        const locator = this.recoveryLocator(config);
        const alreadyKnown =
            locator != null && this.#recoverySigners.some((recovery) => this.recoveryLocator(recovery) === locator);
        if (!alreadyKnown) {
            this.#recoverySigners.push(config);
        }
    }

    /** Forget a recovery method once the API has confirmed it was removed from the wallet. */
    removeRecoverySigner(locator: string): void {
        const selected = this.#selectedRecovery;
        const selectedEntry = selected == null ? null : this.#recoverySigners[selected.index];
        // The selected config may carry an identity the stored record lacks (an id-less passkey record).
        const removingSelected = selected != null && this.recoveryLocator(selected.config) === locator;
        this.#recoverySigners = this.#recoverySigners.filter(
            (recovery) =>
                this.recoveryLocator(recovery) !== locator && !(removingSelected && recovery === selectedEntry)
        );
        if (selected != null) {
            const index = removingSelected || selectedEntry == null ? -1 : this.#recoverySigners.indexOf(selectedEntry);
            this.#selectedRecovery = index === -1 ? null : { ...selected, index };
        }
    }

    #assertRecoveryIndex(index: number): void {
        if (index < 0 || index >= this.#recoverySigners.length) {
            throw new Error(`Recovery signer index ${index} is out of range`);
        }
    }

    /** A key that is only a quorum member: the API has no signer entry for it, so it takes its quorum's status. */
    assembleMember(internalConfig: InternalSignerConfig<C>, status: SignerStatus | undefined): SignerAdapter {
        const signer = assembleSigner(this.#chain, internalConfig, this.#options?.deviceSignerKeyStorage);
        signer.status = status;
        return signer;
    }

    async assemble(
        internalConfig: InternalSignerConfig<C>,
        options?: {
            isAdminSigner?: boolean;
            /**
             * Delegated signers as the API just returned them with the wallet. A signer listed here takes its
             * status from that entry (the same object GET /signers/{locator} returns) instead of a new request.
             */
            apiSigners?: APISigner[];
        }
    ): Promise<SignerAdapter> {
        const signer = assembleSigner(this.#chain, internalConfig, this.#options?.deviceSignerKeyStorage);
        const apiSigner = options?.apiSigners?.find((s) => s.locator === signer.locator());
        if (options?.isAdminSigner) {
            // Admin signers are always approved for their wallet — skip the getSigner API call
            // which only works for delegated signers (returns 404/400 for admin signers).
            signer.status = "active";
        } else if (apiSigner != null) {
            signer.status = mapApiSignerToSigner(apiSigner, this.#chain)?.status;
        } else {
            const signerState = await this.getSignerState(signer.locator());
            signer.status = signerState.signer?.status;
        }
        return signer;
    }

    require(): SignerAdapter {
        if (this.#activeSigner == null) {
            const singleInitialSigners = this.singleInitialSigners;
            if (singleInitialSigners.length > 1) {
                throw new Error(
                    "No signer is set. This wallet has multiple signers configured. " +
                        "Call wallet.useSigner() to select which signer to use before signing operations."
                );
            }
            if (this.defaultRecovery == null && singleInitialSigners.length === 1) {
                throw new Error(USE_SIGNER_REQUIRED);
            }
            const recovery = this.requireDefaultRecovery();
            const descriptor = getSignerDescriptor<C>(recovery.type);
            const typeReason = descriptor.signerUnavailableReason();
            if (typeReason != null) {
                throw new Error(typeReason);
            }
            if (!descriptor.canAutoAssemble(recovery, this.descriptorContext())) {
                throw new Error(USE_SIGNER_REQUIRED);
            }
            throw new Error(
                "This wallet is read-only because no signer was provided. Operations that require signing (send, approve, addSigner, etc.) are not available."
            );
        }
        return this.#activeSigner;
    }

    /**
     * The recovery method that authorizes a signer-management operation (add/remove signer), and the
     * `approver` locator to send to the API when the wallet has several recovery methods.
     *
     * A recovery method selected via `useRecoveryMethod()` always wins. Otherwise, a wallet with a single
     * recovery method authorizes with it whatever the active signer is. A wallet with several recovery
     * methods, quorums included as in Swift and Kotlin, needs the active signer to be one of those that sign
     * alone: the API has to know which key will approve, and an operational signer cannot authorize these changes.
     */
    resolveAuthorizingRecovery(): { recovery: RecoverySignerConfigForChain<C>; approver: SignerLocator | undefined } {
        const selected = this.selectedRecovery;
        if (selected != null) {
            return { recovery: selected, approver: this.recoveryLocator(selected) ?? undefined };
        }
        if (this.defaultRecovery == null) {
            const quorums = this.#recoverySigners.filter(isQuorumSigner).map((quorum) => quorum.locator);
            throw new RecoveryMethodRequiredError(
                `Every recovery method of this wallet is a quorum (${quorums.join(", ")}), so the approver must be chosen. ` +
                    "Call wallet.useRecoveryMethod() with a key that is a member of one, or pass the quorum as the signer option."
            );
        }
        const defaultRecovery = this.requireDefaultRecovery();
        if (this.#recoverySigners.length === 1) {
            return { recovery: defaultRecovery, approver: undefined };
        }
        const recoveryLocators = this.#recoverySigners.map((recovery) => this.recoveryLocator(recovery));
        const activeLocator = this.#activeSigner?.locator();
        const activeIndex = recoveryLocators.findIndex(
            (locator) => locator != null && activeLocator != null && isSameSignerLocator(locator, activeLocator)
        );
        if (activeIndex === -1) {
            const known = this.#recoverySigners
                .filter((recovery) => !isQuorumSigner(recovery))
                .map((recovery) => this.recoveryLocator(recovery))
                .filter((locator): locator is SignerLocator => locator != null);
            const selection = `Call wallet.useRecoveryMethod() with one of them (${known.join(", ")}) first.`;
            throw new RecoveryMethodRequiredError(
                activeLocator == null
                    ? `This wallet has multiple recovery methods, so the one authorizing this operation must be selected. ${selection}`
                    : `Signer "${activeLocator}" is not one of this wallet's recovery methods, and only a recovery method can add or remove signers. ${selection}`
            );
        }
        // The stored spelling, which can differ in case from the active signer's for EVM addresses.
        return { recovery: this.#recoverySigners[activeIndex], approver: recoveryLocators[activeIndex] ?? undefined };
    }

    /** Locator of a recovery method, or null when it cannot be known without deriving a server secret. */
    recoveryLocator(recovery: RecoverySignerConfigForChain<C>): SignerLocator | null {
        if (recovery.type === "server") {
            return isApiSourcedServerSignerConfig(recovery) ? `server:${recovery.address}` : null;
        }
        return getSignerLocator(recovery);
    }

    /**
     * A signer change's approver (EDD 007 §7 "Role"): an explicit approver as given (one of the wallet's recovery methods
     * also signs), else the recovery quorum of the member selected with `useRecoveryMethod()`, else the authorizing
     * recovery method of {@link resolveAuthorizingRecovery}. Resolved once, without touching the active signer, so calls
     * running side by side never see each other's approver.
     */
    resolveApprover({ explicit }: ApproverRequest): Approver {
        const member = this.#selectedMember;
        if (explicit != null) {
            const recovery = this.#recoveryNamed(explicit);
            if (recovery != null) {
                return { locator: explicit, signer: this.#assembleRecovery(recovery) };
            }
            // A quorum's change is created unsigned (EDD 007 §7), so it needs no held key; members sign with approve().
            if (hasQuorumLocatorPrefix(explicit)) {
                return { locator: explicit, signer: null };
            }
            return { locator: explicit, signer: this.#heldKey(member) };
        }
        if (member == null) {
            const { recovery, approver } = this.resolveAuthorizingRecovery();
            return { locator: approver, signer: this.#assembleRecovery(recovery) };
        }
        const role = this.#memberRole(member);
        // The member has since become a recovery method of its own: it approves as itself.
        if (role.kind === "self") {
            return { locator: role.locator, signer: this.#assembleRecovery(member.config) };
        }
        return { locator: role.locator, signer: null };
    }

    /** Whether {@link resolveApprover} with no explicit approver picks a recovery quorum; throws as it would when none can. */
    approvesAsQuorum(): boolean {
        const member = this.#selectedMember;
        if (member == null) {
            this.resolveAuthorizingRecovery();
            return false;
        }
        return this.#memberRole(member).kind === "quorum";
    }

    // The selected member's role in signer changes: its recovery quorum, or itself once it is a recovery method.
    #memberRole(member: RecoveryMember<C>) {
        const role = resolveSignerChangeRole({
            held: member.locator as SignerLocator,
            recoveryMethodLocators: this.#singleRecoverySigners()
                .map((recovery) => this.recoveryLocator(recovery))
                .filter((locator) => locator != null),
            recoveryQuorums: this.#recoverySigners.filter(isQuorumSigner),
        });
        if (role.kind === "none") {
            throw new RecoveryMethodRequiredError(
                `Signer "${member.locator}" is no longer a member of this wallet's recovery quorums. Call wallet.useRecoveryMethod() again.`
            );
        }
        return role;
    }

    // An explicit approver that is no recovery method or quorum is signed by the held keys: the active signer, else the
    // selected recovery method, else the selected member; with none, this client holds no key.
    #heldKey(member: RecoveryMember<C> | null): SignerAdapter {
        if (this.#activeSigner != null) {
            return this.#activeSigner;
        }
        const standIn = this.selectedRecovery ?? member?.config;
        if (standIn == null) {
            throw new RecoveryMethodRequiredError(
                "This client holds no key to sign the approval with. Call wallet.useRecoveryMethod() or wallet.useSigner() first."
            );
        }
        return this.#assembleRecovery(standIn);
    }

    /**
     * The key approve() signs with: the active signer, else the selected recovery method, else the selected member
     * (use case 6). It changes no state, so approvals running side by side cannot undo each other's key.
     */
    approvalSigner(): SignerAdapter {
        if (this.#activeSigner != null) {
            return this.#activeSigner;
        }
        const standIn = this.selectedRecovery ?? this.#selectedMember?.config;
        if (standIn == null) {
            return this.require();
        }
        return this.#assembleRecovery(standIn);
    }

    /**
     * The keys an approval may sign with: `additionalSigners`, the active signer, then the recovery method
     * selected with `useRecoveryMethod()`. Deduped by locator; the first one listed wins.
     */
    heldSigners(additionalSigners: SignerAdapter[] = []): SignerAdapter[] {
        const held = [...additionalSigners];
        if (this.#activeSigner != null) {
            held.push(this.#activeSigner);
        }
        const selected = this.selectedRecovery;
        if (selected != null) {
            held.push(this.#assembleRecovery(selected));
        }
        const member = this.#selectedMember;
        if (member != null) {
            held.push(this.#assembleRecovery(member.config));
        }
        return held.filter(
            (signer, index) =>
                held.findIndex((other) => isSameSignerLocator(other.locator(), signer.locator())) === index
        );
    }

    /** Builds a signer from a recovery method; throws when its config lacks what signing needs. */
    #assembleRecovery(config: RecoverySignerConfigForChain<C>): SignerAdapter {
        throwIfQuorumSigner(config);
        const recovery = config as SignerConfigForChain<C>;
        if (
            isApiSourcedServerSignerConfig(recovery) &&
            !this.#serverSignerResolver.hasRecoveryResolutionFor(recovery.address)
        ) {
            throw new Error(
                "Cannot assemble server signer: no secret available. " +
                    'Call wallet.useRecoveryMethod({ type: "server", secret: ... }) first with the recovery server secret.'
            );
        }
        const signerDescriptor = getSignerDescriptor<C>(recovery.type);
        const signerDescriptorContext = this.descriptorContext();
        if (
            recovery.type === "external-wallet" &&
            !signerDescriptor.canAutoAssemble(recovery, signerDescriptorContext)
        ) {
            throw new Error(
                "Cannot assemble external wallet signer: no onSign callback available. " +
                    'Call wallet.useRecoveryMethod({ type: "external-wallet", address: "0x...", onSign: async (tx) => ... }) first.'
            );
        }
        // The API lists an ML-DSA-65 recovery method by its public key only: refuse before a request is made
        // for an approval this client cannot sign.
        if (recovery.type === "ml-dsa-65" && !signerDescriptor.canAutoAssemble(recovery, signerDescriptorContext)) {
            throw new Error(
                "Cannot assemble ML-DSA-65 signer: no onSign callback available. " +
                    'Call wallet.useRecoveryMethod({ type: "ml-dsa-65", publicKey: "<base64>", onSign: async (payload) => ... }) first.'
            );
        }
        const recoveryInternalConfig = signerDescriptor.buildInternalConfig(recovery, signerDescriptorContext);
        return assembleSigner(this.#chain, recoveryInternalConfig, this.#options?.deviceSignerKeyStorage);
    }

    async getSignerState(signerLocator: SignerLocator): Promise<{
        response: GetSignerResponse | null;
        signer: WalletSigner | null;
        pendingOperation: PendingSignerOperation | null;
        /** The quorum that approves the registration, when its request names one: its members sign with `approve`. */
        approvingQuorum: QuorumLocator | null;
        /** The members that quorum designated to approve the registration, when it names them. */
        designatedMembers?: string[] | null;
        /** The signer could not be read (the request threw, other than a 404), so whether it is registered is unknown. */
        lookupFailed: boolean;
    }> {
        let signerResponse: GetSignerResponse | null = null;
        try {
            signerResponse = await this.#apiClient.getSigner(this.#walletLocator(), signerLocator);
        } catch (error) {
            walletsLogger.warn("wallet.signers.getSignerState.fetchFailed", { signerLocator, error });
            const lookupFailed = !isSignerNotFound(error);
            return { response: null, signer: null, pendingOperation: null, approvingQuorum: null, lookupFailed };
        }

        if (signerResponse == null || typeof signerResponse !== "object" || "error" in signerResponse) {
            walletsLogger.warn("wallet.signers.getSignerState.errorResponse", {
                signerLocator,
                response: signerResponse,
            });
            return { response: null, signer: null, pendingOperation: null, approvingQuorum: null, lookupFailed: false };
        }

        const signer = mapApiSignerToSigner(signerResponse, this.#chain);
        return {
            response: signerResponse,
            signer,
            pendingOperation: getPendingSignerOperation(signerResponse, this.#chain),
            approvingQuorum: registrationQuorum(signerResponse, this.#chain),
            designatedMembers: registrationDesignatedMembers(signerResponse, this.#chain),
            lookupFailed: false,
        };
    }

    async signerIsRegistered(signerLocator: SignerLocator | string): Promise<boolean> {
        return (await this.registeredSigner(signerLocator)) != null;
    }

    /** The wallet's own entry for this key, with its status on this chain, or null when the key has none. */
    async registeredSigner(signerLocator: SignerLocator | string): Promise<WalletSigner | null> {
        const existingSigners = await this.#signers();
        return existingSigners.find((s) => s.locator === signerLocator) ?? null;
    }

    async isSignerApproved(signerLocator: SignerLocator | string): Promise<boolean> {
        try {
            const signer = await this.#fetchSigner(signerLocator as SignerLocator);
            return this.isApprovedSignerStatus(signer?.status);
        } catch (error) {
            if (isSignerNotFound(error)) {
                return false;
            }
            walletsLogger.error("wallet.signers.isSignerApproved.failed", { signerLocator, error });
            throw error;
        }
    }

    isApprovedSignerStatus(status: SignerStatus | undefined): boolean {
        return status === "success" || status === "active";
    }

    async #fetchSigner(signerLocator: SignerLocator): Promise<WalletSigner | null> {
        const signerResponse = await this.#apiClient.getSigner(this.#walletLocator(), signerLocator);
        if (signerResponse == null || typeof signerResponse !== "object" || "error" in signerResponse) {
            throw new Error(`Failed to fetch the approval state of signer ${signerLocator}`);
        }
        return mapApiSignerToSigner(signerResponse, this.#chain);
    }
}
