import { WithLoggerContext } from "@crossmint/common-sdk-base";
import { walletsLogger } from "../logger";

import type {
    RecoverySignerConfig,
    ApiClient,
    CreateWalletParams,
    CreateWalletResponse,
    GetWalletSuccessResponse,
    QuorumSignerInput,
    RegisterSignerPasskeyParams,
    Signer as SignerResponse,
    RegisterSignerParams,
} from "../api";
import {
    DEVICE_SIGNER_KEY_TYPE_NOT_SUPPORTED_ERROR_CODE,
    DEVICE_SIGNER_NOT_SUPPORTED_ERROR_CODE,
    InvalidRecoveryConfigError,
    WalletCreationError,
    WalletNotAvailableError,
    throwIfQuorumApiError,
    throwIfRecoverySignerApiError,
} from "../utils/errors";
import { type Chain, validateChainForEnvironment } from "../chains/chains";
import {
    isQuorumSigner,
    type ExternalWalletRegistrationConfig,
    type PasskeyProvider,
    type PasskeySignerConfig,
    type QuorumSignerConfig,
    type RecoverySignerConfigForChain,
    type SignerConfigForChain,
} from "../signers/types";
import { quorumsMatchingInput, toQuorumSignerInput } from "../quorum/config";
import { Wallet, type WalletFactoryConstructorArgs } from "./wallet";
import type { RecoverySignerConfigFor, WalletArgsFor, WalletCreateArgs } from "./types";
import {
    hasRecoveryMethodList,
    recoveryMethodsFromCreateArgs,
    recoveryMethodsFromWalletConfig,
} from "../utils/recovery";
import { compareSignerConfigs, normalizeValueForComparison } from "../utils/signer-validation";
import { getSignerLocator } from "../utils/signer-locator";
import { createPasskeyCredential } from "../signers/passkey";
import { deriveServerSignerDetails, deriveServerSignerCandidates } from "../signers/server";
import type { DeviceSignerKeyStorage } from "@/utils/device-signers/DeviceSignerKeyStorage";
import {
    type DeviceKey,
    type DeviceKeyAlgorithm,
    deviceKeyApiPublicKey,
    deviceKeyLocator,
    parseDeviceKey,
} from "@/utils/device-signers/device-keys";

const SIGNER_MISMATCH_ERROR =
    "When 'signers' is provided to a method that may fetch an existing wallet, each specified signer must exist in that wallet's configuration.";

type SmartWalletConfig = {
    /** @deprecated The API still returns the first admin signer here; `recoveryMethods` holds all of them. */
    adminSigner: RecoverySignerConfig | PasskeySignerConfig;
    recoveryMethods?: Array<RecoverySignerConfig | PasskeySignerConfig>;
    delegatedSigners?: SignerResponse[];
};

/** A recovery signer once passkey creation and server signer derivation have been resolved. */
type ResolvedRecoverySigner =
    | RecoverySignerConfig
    | RegisterSignerPasskeyParams
    | { type: "server"; address: string }
    | QuorumSignerInput;

/** A delegated signer as the create request carries it. */
type BuiltSigner = { signer: string } | RegisterSignerParams | { signer: PasskeySignerConfig };

/**
 * The recovery half of a wallet-creation request. The API rejects requests carrying both fields
 * (`RECOVERY_ADMIN_SIGNER_CONFLICT`), so a list goes under `recoveryMethods` while a single signer uses
 * the `adminSigner` field.
 */
type RecoveryRequestConfig = { adminSigner: ResolvedRecoverySigner } | { recoveryMethods: ResolvedRecoverySigner[] };

const STELLAR_DEVICE_KEY_ALGORITHMS: DeviceKeyAlgorithm[] = ["mlDsa87", "p256"];

/** Mirrors `RecoverySignerConfigFor`: a device key lives on one device, so it can never recover a wallet. */
function canBeRecoveryMethod(type: string): boolean {
    return type !== "device";
}

export class WalletFactory {
    constructor(private readonly apiClient: ApiClient) {}

    // Client-side
    public async getWallet<C extends Chain>(args: WalletArgsFor<C>): Promise<Wallet<C>>;
    // Server-side
    public async getWallet<C extends Chain>(walletLocator: string, args: WalletArgsFor<C>): Promise<Wallet<C>>;
    @WithLoggerContext({
        logger: walletsLogger,
        methodName: "walletFactory.getWallet",
        buildContext(_thisArg: WalletFactory, args: unknown[]) {
            if (typeof args[0] === "string") {
                const walletArgs = args[1] as WalletArgsFor<Chain> | undefined;
                return { walletLocator: args[0] as string, chain: walletArgs?.chain };
            }
            const walletArgs = args[0] as WalletArgsFor<Chain>;
            return { chain: walletArgs?.chain };
        },
    })
    public async getWallet<C extends Chain>(
        argsOrLocator: string | WalletArgsFor<C>,
        maybeArgs?: WalletArgsFor<C>
    ): Promise<Wallet<C>> {
        let walletLocator: string;
        let args: WalletArgsFor<C>;

        if (typeof argsOrLocator === "string") {
            if (!this.apiClient.isServerSide) {
                throw new WalletCreationError(
                    "getWallet with walletLocator is only available on the server side. Use getWallet(args) instead."
                );
            }
            if (maybeArgs == null) {
                throw new WalletCreationError(
                    "Wallet configuration is required when using walletLocator: https://docs.crossmint.com/sdk-reference/wallets/type-aliases/WalletArgsFor"
                );
            }
            walletLocator = argsOrLocator;
            args = maybeArgs;
        } else {
            if (this.apiClient.isServerSide) {
                throw new WalletCreationError(
                    "getWallet on server side requires a walletLocator parameter. Use getWallet(walletLocator, args) instead."
                );
            }
            args = argsOrLocator;
            walletLocator = this.getWalletLocator(args);
        }

        const validatedArgs = { ...args, chain: validateChainForEnvironment(args.chain, this.apiClient.environment) };
        const createArgs = validatedArgs as WalletCreateArgs<C>;
        if (createArgs.recovery != null || createArgs.recoveryMethods != null) {
            this.validatedRecoverySignerList(recoveryMethodsFromCreateArgs(createArgs), validatedArgs.chain);
        }

        walletsLogger.info("walletFactory.getWallet.start");

        // Signer initialization reads device keys right after the wallet loads: start loading the key
        // storage (an iframe on web) now, alongside the request.
        validatedArgs.options?.deviceSignerKeyStorage?.preload?.();

        const existingWallet = await this.apiClient.getWallet(walletLocator);
        if ("error" in existingWallet) {
            walletsLogger.warn("walletFactory.getWallet.notFound", {
                error: existingWallet.error,
            });
            throw new WalletNotAvailableError(JSON.stringify(existingWallet));
        }

        walletsLogger.info("walletFactory.getWallet.success", {
            address: existingWallet.address,
        });

        return await this.createWalletInstance(existingWallet, validatedArgs);
    }

    @WithLoggerContext({
        logger: walletsLogger,
        methodName: "walletFactory.createWallet",
        buildContext(_thisArg: WalletFactory, args: unknown[]) {
            const walletArgs = args[0] as WalletCreateArgs<Chain>;
            return { chain: walletArgs.chain };
        },
    })
    public async createWallet<C extends Chain>(args: WalletCreateArgs<C>): Promise<Wallet<C>> {
        const validatedArgs = { ...args, chain: validateChainForEnvironment(args.chain, this.apiClient.environment) };
        const recoveryMethods = recoveryMethodsFromCreateArgs(validatedArgs);
        if (recoveryMethods.length === 0) {
            throw new InvalidRecoveryConfigError(
                hasRecoveryMethodList(validatedArgs)
                    ? "At least one recovery method is required"
                    : "A recovery method is required"
            );
        }
        const recoverySigners = this.validatedRecoverySignerList(recoveryMethods, validatedArgs.chain);
        await validatedArgs.options?.callbacks?.onWalletCreationStart?.();
        walletsLogger.info("walletFactory.createWallet.start");

        if (!this.apiClient.isServerSide && validatedArgs.owner != null) {
            walletsLogger.error("walletFactory.createWallet.error", {
                error: "Owner field cannot be specified in client-side createWallet calls",
            });
            throw new WalletCreationError(
                "Owner field cannot be specified in client-side createWallet calls. Owner is determined from JWT authentication."
            );
        }

        // Inject a device signer as the default when key storage is available and the caller supplied none.
        // Some providers reject it at creation; createSmartWallet retries without it, gated on this same flag.
        const explicitSigners = validatedArgs.signers ?? [];
        const didAutoInjectDeviceSigner =
            validatedArgs.options?.deviceSignerKeyStorage != null && !explicitSigners.some((s) => s.type === "device");
        const signersToRegister = didAutoInjectDeviceSigner
            ? [...explicitSigners, { type: "device" } as SignerConfigForChain<C>]
            : explicitSigners;
        let { builtSigners, generatedDeviceKey } = await this.registerSigners(
            signersToRegister,
            validatedArgs.chain,
            validatedArgs.options?.deviceSignerKeyStorage,
            validatedArgs.options?.passkeyProvider
        );

        const resolvedRecoverySigners: ResolvedRecoverySigner[] = [];
        // Sequential: resolving a passkey signer prompts the user, and browsers reject concurrent WebAuthn calls.
        for (const recoverySigner of recoverySigners) {
            resolvedRecoverySigners.push(
                await this.resolveRecoverySigner(
                    recoverySigner,
                    validatedArgs.chain,
                    validatedArgs.options?.passkeyProvider
                )
            );
        }
        const recoveryRequestConfig = this.buildRecoveryRequestConfig(validatedArgs, resolvedRecoverySigners);

        let walletResponse = await this.createSmartWallet(
            validatedArgs,
            recoveryRequestConfig,
            builtSigners,
            didAutoInjectDeviceSigner
        );

        const deviceSignerKeyStorage = validatedArgs.options?.deviceSignerKeyStorage;
        if (
            "error" in walletResponse &&
            (walletResponse as { code?: string }).code === DEVICE_SIGNER_KEY_TYPE_NOT_SUPPORTED_ERROR_CODE &&
            generatedDeviceKey != null &&
            generatedDeviceKey.algorithm !== "p256" &&
            deviceSignerKeyStorage != null
        ) {
            walletsLogger.info("walletFactory.createWallet.deviceSignerKeyTypeNotSupported.retryWithP256", {
                chain: validatedArgs.chain,
                keyType: generatedDeviceKey.algorithm,
                fallbackReason: DEVICE_SIGNER_KEY_TYPE_NOT_SUPPORTED_ERROR_CODE,
            });
            const rejectedPublicKey = deviceKeyApiPublicKey(generatedDeviceKey);
            const p256Key = parseDeviceKey(await deviceSignerKeyStorage.generateKey({}));
            builtSigners = builtSigners.map((builtSigner) =>
                this.isBuiltDeviceSigner(builtSigner) &&
                (builtSigner.signer as { publicKey?: unknown }).publicKey === rejectedPublicKey
                    ? this.builtDeviceSigner(p256Key, deviceSignerKeyStorage)
                    : builtSigner
            );
            generatedDeviceKey = p256Key;
            walletResponse = await this.createSmartWallet(
                validatedArgs,
                recoveryRequestConfig,
                builtSigners,
                didAutoInjectDeviceSigner
            );
        }

        if ("error" in walletResponse) {
            walletsLogger.error("walletFactory.createWallet.error", {
                error: walletResponse.error,
            });
            throwIfRecoverySignerApiError(walletResponse);
            throwIfQuorumApiError(walletResponse);
            throw new WalletCreationError(
                walletResponse.message ?? JSON.stringify(walletResponse),
                JSON.stringify(walletResponse),
                walletResponse.code
            );
        }

        walletsLogger.info("walletFactory.createWallet.success", {
            address: walletResponse.address,
        });

        if (generatedDeviceKey != null && deviceSignerKeyStorage != null) {
            await this.mapGeneratedDeviceKey(walletResponse, generatedDeviceKey, deviceSignerKeyStorage);
        }

        return await this.createWalletInstance(walletResponse, validatedArgs);
    }

    private async mapGeneratedDeviceKey(
        walletResponse: GetWalletSuccessResponse,
        deviceKey: DeviceKey,
        deviceSignerKeyStorage: DeviceSignerKeyStorage
    ): Promise<void> {
        const locator = deviceKeyLocator(deviceKey.publicKeyBase64);
        const delegatedSigners = (walletResponse.config as SmartWalletConfig).delegatedSigners ?? [];
        if (!delegatedSigners.some((signer) => signer.locator === locator)) {
            return;
        }
        try {
            await deviceSignerKeyStorage.mapAddressToKey(walletResponse.address, deviceKey.publicKeyBase64);
        } catch (error) {
            walletsLogger.warn("walletFactory.createWallet.mapAddressToKey.error", { error });
        }
    }

    /** Creates the smart wallet, retrying once without the auto-injected device signer if the provider rejects it. */
    private async createSmartWallet<C extends Chain>(
        args: WalletCreateArgs<C>,
        recoveryRequestConfig: RecoveryRequestConfig,
        builtSigners: Array<BuiltSigner>,
        didAutoInjectDeviceSigner: boolean
    ): Promise<CreateWalletResponse> {
        const buildParams = (delegatedSigners: typeof builtSigners): CreateWalletParams =>
            ({
                type: "smart",
                chainType: this.getChainType(args.chain),
                config: {
                    ...recoveryRequestConfig,
                    ...(args.plugins ? { plugins: args.plugins } : {}),
                    ...(delegatedSigners != null ? { delegatedSigners } : {}),
                },
                owner: args.owner ?? undefined,
                alias: args.alias ?? undefined,
            }) as CreateWalletParams;

        const walletResponse = await this.apiClient.createWallet(buildParams(builtSigners));

        const rejectedDeviceSigner =
            didAutoInjectDeviceSigner &&
            "error" in walletResponse &&
            (walletResponse as { code?: string }).code === DEVICE_SIGNER_NOT_SUPPORTED_ERROR_CODE;
        if (!rejectedDeviceSigner) {
            return walletResponse;
        }

        walletsLogger.info("walletFactory.createWallet.deviceSignerUnsupported.retryWithoutDeviceSigner", {
            chain: args.chain,
        });
        const signersWithoutDeviceSigner = builtSigners.filter((s) => !this.isBuiltDeviceSigner(s));
        return await this.apiClient.createWallet(buildParams(signersWithoutDeviceSigner));
    }

    private buildRecoveryRequestConfig<C extends Chain>(
        args: WalletCreateArgs<C>,
        resolvedRecoverySigners: ResolvedRecoverySigner[]
    ): RecoveryRequestConfig {
        // A quorum is never an admin signer on EVM, so it goes under `recoveryMethods` even when passed alone.
        if (hasRecoveryMethodList(args) || resolvedRecoverySigners.some((signer) => signer.type === "quorum")) {
            return { recoveryMethods: resolvedRecoverySigners };
        }
        return { adminSigner: resolvedRecoverySigners[0] };
    }

    private validatedRecoverySignerList<C extends Chain>(
        recoveryMethods: Array<RecoverySignerConfigFor<C>>,
        chain: C
    ): Array<RecoverySignerConfigFor<C>> {
        if (recoveryMethods.length === 0) {
            throw new InvalidRecoveryConfigError("At least one recovery method is required");
        }
        for (const method of recoveryMethods) {
            if (!canBeRecoveryMethod(method.type)) {
                throw new InvalidRecoveryConfigError(
                    `A "${method.type}" signer cannot be a recovery method on ${chain}. Register it under \`signers\` instead.`
                );
            }
        }
        return recoveryMethods;
    }

    /** Creates the passkey / derives the server signer address a recovery signer needs to be sent to the API. */
    private async resolveRecoverySigner<C extends Chain>(
        recovery: RecoverySignerConfigFor<C>,
        chain: C,
        passkeyProvider?: PasskeyProvider
    ): Promise<ResolvedRecoverySigner> {
        if (recovery.type === "quorum") {
            return this.quorumInput(recovery, chain);
        }
        if (recovery.type === "passkey" && recovery.id == null) {
            return await this.createPasskeySigner(recovery as SignerConfigForChain<C>, passkeyProvider);
        }
        if (recovery.type === "server") {
            const { derivedAddress } = deriveServerSignerDetails(
                recovery,
                chain,
                this.apiClient.projectId,
                this.apiClient.environment
            );
            return { type: "server", address: derivedAddress };
        }
        return recovery as ResolvedRecoverySigner;
    }

    // Matches a device signer in object form. Callers only run this when didAutoInjectDeviceSigner is
    // true (no caller-supplied device signer), so the sole match is the one we injected.
    private isBuiltDeviceSigner(builtSigner: BuiltSigner): boolean {
        const signer = builtSigner.signer;
        return typeof signer === "object" && signer != null && signer.type === "device";
    }

    // `channel` (OTP delivery preference for phone signers) is a client-only field that the
    // wallet-creation API never persists or returns, so it's always sourced from the caller's config.
    private mergePhoneChannel<T extends { type: string }>(
        apiConfig: T,
        inputConfig?: { type: string; channel?: "sms" | "whatsapp" }
    ): T {
        if (apiConfig.type !== "phone" || inputConfig?.type !== "phone" || inputConfig.channel == null) {
            return apiConfig;
        }
        return { ...apiConfig, channel: inputConfig.channel };
    }

    private async createWalletInstance<C extends Chain>(
        walletResponse: GetWalletSuccessResponse,
        args: WalletArgsFor<C>
    ): Promise<Wallet<C>> {
        this.validateExistingWalletConfig(walletResponse, args);

        // For server and external-wallet signers, use the user-provided recovery config to preserve
        // runtime data the API cannot store (server secret, external-wallet onSign callback).
        // Same for signers, if there is only one server or external-wallet signer, use the user-provided one.
        // For all other types (passkey, device, etc.), use the API response which contains the full
        // signer details (e.g. passkey credential ID).
        const createArgs = args as WalletCreateArgs<C>;
        const walletConfig = walletResponse.config as SmartWalletConfig;
        // `recoveryMethods` holds every admin signer; older responses (and wallets created with a single
        // signer) only carry the deprecated singular `adminSigner`.
        const apiRecoverySigners = recoveryMethodsFromWalletConfig<C>(walletConfig);
        const recoverySigners = this.mergeRecoverySigners(
            apiRecoverySigners,
            recoveryMethodsFromCreateArgs(createArgs),
            args.chain
        );

        const apiDelegatedSigners = walletConfig.delegatedSigners;
        let signers = apiDelegatedSigners;
        if (
            signers != null &&
            signers.length === 1 &&
            (signers[0].type === "server" || signers[0].type === "external-wallet")
        ) {
            signers = createArgs.signers as SignerResponse[];
        } else if (signers != null) {
            // `channel` (OTP delivery preference for phone signers) is a client-only field that never
            // round-trips through the wallet-creation API response, so merge it back in from the caller's
            // config for any delegated phone signers.
            const inputSigners = createArgs.signers;
            signers = signers.map((s) =>
                this.mergePhoneChannel(
                    s,
                    inputSigners?.find(
                        (input) => input.type === "phone" && s.type === "phone" && getSignerLocator(input) === s.locator
                    )
                )
            ) as SignerResponse[];
        }

        // Preserve the API-sourced server signer recovery addresses so the wallet can identify
        // legacy derivations even when the user-provided config replaces the API one.
        const apiRecoveryServerSignerAddresses = apiRecoverySigners
            .filter((s) => s.type === "server" && "address" in s && !("secret" in s))
            .map((s) => (s as { address: string }).address);

        // Preserve the API-sourced server signer delegated addresses so the wallet can identify
        // legacy derivations even when the user-provided config replaces the API one.
        const apiDelegatedServerSignerAddresses = (apiDelegatedSigners ?? [])
            .filter((s) => s.type === "server" && "address" in s && !("secret" in s))
            .map((s) => (s as { address: string }).address);

        const walletArgs: WalletFactoryConstructorArgs<C> = {
            chain: args.chain,
            address: walletResponse.address,
            owner: walletResponse.owner,
            options: args.options,
            alias: args.alias,
            recovery: recoverySigners,
            apiRecoveryServerSignerAddresses,
            apiDelegatedServerSignerAddresses,
            signers: (signers ?? []) as SignerConfigForChain<C>[],
            apiSigners: apiDelegatedSigners as SignerResponse[] | undefined,
        };
        const wallet = new Wallet(walletArgs, this.apiClient);

        // Await signer initialization so that needsRecovery() returns the correct
        // value immediately after getWallet() / createWallet() resolves.
        await wallet.waitForInit();

        return wallet;
    }

    /**
     * Pairs each recovery signer returned by the API with the caller's config for the same signer, keeping the
     * caller's config for server and external-wallet signers (it carries the secret / onSign callback the
     * API cannot store) and the API's config otherwise (it carries e.g. the passkey credential ID).
     */
    private mergeRecoverySigners<C extends Chain>(
        apiRecoverySigners: Array<RecoverySignerConfigForChain<C>>,
        inputRecoverySigners: Array<RecoverySignerConfigForChain<C> | QuorumSignerConfig<C>>,
        chain: C
    ): Array<RecoverySignerConfigForChain<C>> {
        const unmatchedInputSigners = [...inputRecoverySigners];
        const pairedInputSigners = new Map<number, RecoverySignerConfigForChain<C> | QuorumSignerConfig<C>>();
        // Pair on signer identity first and only then on type alone, so that a server signer whose API-reported
        // address comes from a legacy derivation still keeps the caller's config (and its secret).
        const matchers = [
            (input: RecoverySignerConfigForChain<C> | QuorumSignerConfig<C>, api: RecoverySignerConfigForChain<C>) =>
                this.matchesRecoverySigner(input, api, chain),
            (input: RecoverySignerConfigForChain<C> | QuorumSignerConfig<C>, api: RecoverySignerConfigForChain<C>) =>
                input.type === api.type,
        ];
        for (const matches of matchers) {
            apiRecoverySigners.forEach((apiRecoverySigner, index) => {
                if (pairedInputSigners.has(index)) {
                    return;
                }
                const inputIndex = unmatchedInputSigners.findIndex((input) => matches(input, apiRecoverySigner));
                if (inputIndex === -1) {
                    return;
                }
                pairedInputSigners.set(index, unmatchedInputSigners.splice(inputIndex, 1)[0]);
            });
        }

        return apiRecoverySigners.map((apiRecoverySigner, index) => {
            const inputRecoverySigner = pairedInputSigners.get(index);
            if (inputRecoverySigner == null) {
                return apiRecoverySigner;
            }
            if (inputRecoverySigner.type === "server" || inputRecoverySigner.type === "external-wallet") {
                return inputRecoverySigner;
            }
            return this.mergePhoneChannel(apiRecoverySigner, inputRecoverySigner);
        });
    }

    /**
     * Whether a caller-provided recovery signer config denotes the same signer as one the API returned.
     * Wallets can have several recovery signers of the same type, so the identifying field is compared too:
     * for server signers that means deriving the address the caller's secret maps to.
     */
    private matchesRecoverySigner<C extends Chain>(
        inputRecoverySigner: RecoverySignerConfigForChain<C> | QuorumSignerConfig<C>,
        apiRecoverySigner: RecoverySignerConfig | PasskeySignerConfig | RecoverySignerConfigForChain<C>,
        chain: C
    ): boolean {
        if (inputRecoverySigner.type !== apiRecoverySigner.type) {
            return false;
        }
        // A quorum matches on its threshold and member set; a listed `QuorumSigner` reads like a config here.
        if (inputRecoverySigner.type === "quorum" && isQuorumSigner(apiRecoverySigner)) {
            const input = this.quorumInput(inputRecoverySigner as QuorumSignerConfig<C>, chain);
            return quorumsMatchingInput([apiRecoverySigner], input).length === 1;
        }
        if (inputRecoverySigner.type === "email" && "email" in apiRecoverySigner) {
            return (
                normalizeValueForComparison(inputRecoverySigner.email) ===
                normalizeValueForComparison(apiRecoverySigner.email)
            );
        }
        if (inputRecoverySigner.type === "phone" && "phone" in apiRecoverySigner) {
            return inputRecoverySigner.phone === apiRecoverySigner.phone;
        }
        if (inputRecoverySigner.type === "external-wallet" && "address" in apiRecoverySigner) {
            return inputRecoverySigner.address === apiRecoverySigner.address;
        }
        if (inputRecoverySigner.type === "server" && "address" in apiRecoverySigner) {
            if (!("secret" in inputRecoverySigner)) {
                return inputRecoverySigner.address === apiRecoverySigner.address;
            }
            const { primary, legacy } = deriveServerSignerCandidates(
                inputRecoverySigner,
                chain,
                this.apiClient.projectId,
                this.apiClient.environment
            );
            return (
                primary.derivedAddress === apiRecoverySigner.address ||
                legacy?.derivedAddress === apiRecoverySigner.address
            );
        }
        return true;
    }

    private quorumInput<C extends Chain>(config: QuorumSignerConfig<C>, chain: C): QuorumSignerInput {
        return toQuorumSignerInput(config as QuorumSignerConfig<Chain>, {
            chain,
            projectId: this.apiClient.projectId,
            environment: this.apiClient.environment,
        });
    }

    private getWalletLocator<C extends Chain>(args: WalletArgsFor<C>): string {
        return `me:${this.getChainType(args.chain)}:smart` + (args.alias != null ? `:alias:${args.alias}` : "");
    }

    private async createPasskeySigner<C extends Chain>(
        signer: SignerConfigForChain<C>,
        passkeyProvider?: PasskeyProvider
    ): Promise<RegisterSignerPasskeyParams> {
        if (signer.type !== "passkey") {
            throw new Error("Signer is not a passkey");
        }
        return await createPasskeyCredential(signer, passkeyProvider);
    }

    private validateExistingWalletConfig<C extends Chain>(
        existingWallet: GetWalletSuccessResponse,
        args: WalletArgsFor<C> | WalletCreateArgs<C>
    ): void {
        if (
            args.owner != null &&
            existingWallet.owner != null &&
            normalizeValueForComparison(args.owner) !== normalizeValueForComparison(existingWallet.owner)
        ) {
            throw new WalletCreationError("Wallet owner does not match existing wallet's linked user");
        }

        if (
            (args.chain === "solana" && existingWallet.chainType !== "solana") ||
            (args.chain !== "solana" && existingWallet.chainType === "solana") ||
            (args.chain === "stellar" && existingWallet.chainType !== "stellar") ||
            (args.chain !== "stellar" && existingWallet.chainType === "stellar")
        ) {
            throw new WalletCreationError(
                `Wallet chain does not match existing wallet's chain. You must use chain: ${existingWallet.chainType}.`
            );
        }

        if (existingWallet.type !== "smart") {
            return;
        }

        const createArgs = args as WalletCreateArgs<C>;
        const recoveryMethods = recoveryMethodsFromCreateArgs(createArgs);
        if (createArgs.recovery != null || createArgs.recoveryMethods != null || createArgs.signers != null) {
            const config = existingWallet.config as SmartWalletConfig;
            const existingWalletSigners =
                config?.recoveryMethods ?? (config?.adminSigner != null ? [config.adminSigner] : []);

            const unmatchedExistingSigners = [...existingWalletSigners] as Array<RecoverySignerConfigForChain<C>>;
            for (const inputRecoverySigner of recoveryMethods) {
                if (existingWalletSigners.length === 0) {
                    break;
                }
                const matchIndex = unmatchedExistingSigners.findIndex((existingWalletSigner) =>
                    this.matchesRecoverySigner(inputRecoverySigner, existingWalletSigner, args.chain)
                );
                // A quorum is identified by its threshold and member set alone, so only an exact match counts.
                if (inputRecoverySigner.type === "quorum") {
                    if (matchIndex === -1) {
                        throw new WalletCreationError(
                            "The quorum recovery method does not match any of the existing wallet's quorums: the threshold and members must be the same"
                        );
                    }
                    unmatchedExistingSigners.splice(matchIndex, 1);
                    continue;
                }
                // A server signer is identified by the address its secret derives to. Falling back to a
                // type-only match would let any secret pass, so an address miss is a mismatch.
                if (
                    matchIndex === -1 &&
                    inputRecoverySigner.type === "server" &&
                    "secret" in inputRecoverySigner &&
                    unmatchedExistingSigners.some((s) => s.type === "server")
                ) {
                    throw new WalletCreationError(
                        "The server recovery signer does not match the existing wallet's server recovery signer: its secret derives to a different address"
                    );
                }
                const existingWalletSigner =
                    matchIndex === -1
                        ? unmatchedExistingSigners.find((s) => s.type === inputRecoverySigner.type)
                        : unmatchedExistingSigners[matchIndex];
                if (existingWalletSigner == null) {
                    throw new WalletCreationError(
                        "The wallet recovery signer type does not match the existing wallet's recovery signer type"
                    );
                }
                compareSignerConfigs(inputRecoverySigner, existingWalletSigner);
                if (matchIndex !== -1) {
                    unmatchedExistingSigners.splice(matchIndex, 1);
                }
            }

            const inputSigners = createArgs.signers;
            if (inputSigners != null) {
                this.validateSigners(existingWallet, inputSigners, args.chain);
            }
        }
    }

    private validateSigners<C extends Chain>(
        existingWallet: GetWalletSuccessResponse,
        inputSigners: Array<SignerConfigForChain<C> | ExternalWalletRegistrationConfig | QuorumSignerConfig<C>>,
        chain: C
    ): void {
        const config = existingWallet.config as SmartWalletConfig;
        const existingSigners = config?.delegatedSigners;

        // If no signers specified in input, no validation needed
        if (inputSigners.length === 0) {
            return;
        }

        // If input has signers but wallet has none, that's an error
        if (existingSigners == null || existingSigners.length === 0) {
            throw new WalletCreationError(
                `${inputSigners.length} signer(s) specified, but wallet "${existingWallet.address}" has no signers. ${SIGNER_MISMATCH_ERROR}`
            );
        }

        for (const inputSigner of inputSigners) {
            if (inputSigner.type === "quorum") {
                const delegatedQuorums = existingSigners.filter(isQuorumSigner);
                if (quorumsMatchingInput(delegatedQuorums, this.quorumInput(inputSigner, chain)).length === 0) {
                    throw new WalletCreationError(
                        `No delegated quorum in wallet "${existingWallet.address}" has this threshold and these members. ${SIGNER_MISMATCH_ERROR}`
                    );
                }
                continue;
            }
            const matchingExistingSigner = existingSigners.find((existingSigner) => {
                if (this.isMatchingPasskeySigner(inputSigner, existingSigner, config)) {
                    return true;
                }
                if (existingSigner.type === "device" && inputSigner.type === "device") {
                    return true;
                }
                if (inputSigner.type === "server") {
                    const { primary, legacy } = deriveServerSignerCandidates(
                        inputSigner,
                        chain,
                        this.apiClient.projectId,
                        this.apiClient.environment
                    );
                    return (
                        existingSigner.locator === `server:${primary.derivedAddress}` ||
                        (legacy != null && existingSigner.locator === `server:${legacy.derivedAddress}`)
                    );
                }
                return existingSigner.locator === getSignerLocator(inputSigner);
            });

            if (matchingExistingSigner == null) {
                const walletSignersList = existingSigners.map((s) => s.locator).join(", ");
                throw new WalletCreationError(
                    `Signer '${inputSigner.type}' does not exist in wallet "${existingWallet.address}". Available signers: ${walletSignersList}. ${SIGNER_MISMATCH_ERROR}`
                );
            }

            compareSignerConfigs(inputSigner, matchingExistingSigner);
        }
    }

    /*
    Checks if the input signer is a matching passkey signer to the existing signer.
    If the existing wallet has only one passkey, the input signer can be a passkey signer without an ID.
    If the existing wallet has multiple passkeys, the input signer must be a passkey signer with an ID.
    */
    private isMatchingPasskeySigner<C extends Chain>(
        inputSigner: SignerConfigForChain<C> | ExternalWalletRegistrationConfig,
        existingSigner: SmartWalletConfig["adminSigner"] | SignerResponse,
        walletConfig: SmartWalletConfig
    ): boolean {
        const numberOfPasskeySigners =
            (walletConfig.delegatedSigners?.filter((s) => s.type === "passkey").length ?? 0) +
            (walletConfig.adminSigner.type === "passkey" ? 1 : 0);
        if (inputSigner.type === "passkey") {
            if (inputSigner.id == null && numberOfPasskeySigners === 1) {
                return existingSigner.type === "passkey";
            }
            if (inputSigner.id == null && numberOfPasskeySigners > 1) {
                throw new WalletCreationError(
                    "When creating a wallet with multiple passkeys, you must provide the passkey ID for each passkey."
                );
            }
        }
        return false;
    }

    private async registerSigners<C extends Chain>(
        signersList?: Array<SignerConfigForChain<C> | ExternalWalletRegistrationConfig | QuorumSignerConfig<C>>,
        chain?: C,
        deviceSignerKeyStorage?: DeviceSignerKeyStorage,
        passkeyProvider?: PasskeyProvider
    ): Promise<{ builtSigners: Array<BuiltSigner>; generatedDeviceKey: DeviceKey | null }> {
        const builtSigners: Array<BuiltSigner> = [];
        let generatedDeviceKey: DeviceKey | null = null;
        // Sequential: creating a passkey or a device key can prompt the user, and the platform rejects a second
        // prompt (browser WebAuthn, native passkey and biometric dialogs) while one is open.
        for (const signer of signersList ?? []) {
            if (signer.type === "device" && signer.publicKey == null && signer.locator == null) {
                if (deviceSignerKeyStorage == null) {
                    throw new WalletCreationError("Device signer key storage is required for device signers");
                }
                generatedDeviceKey = parseDeviceKey(
                    await deviceSignerKeyStorage.generateKey(
                        chain === "stellar" ? { algorithms: STELLAR_DEVICE_KEY_ALGORITHMS } : {}
                    )
                );
                walletsLogger.info("walletFactory.createWallet.deviceSigner.prepared", {
                    chain,
                    keyType: generatedDeviceKey.algorithm,
                    ...(chain === "stellar" && generatedDeviceKey.algorithm === "p256"
                        ? { fallbackReason: "the device key storage did not create an ML-DSA-87 key" }
                        : {}),
                });
                builtSigners.push(this.builtDeviceSigner(generatedDeviceKey, deviceSignerKeyStorage));
                continue;
            }
            builtSigners.push(await this.registerSigner(signer, chain, passkeyProvider));
        }
        return { builtSigners, generatedDeviceKey };
    }

    private builtDeviceSigner(deviceKey: DeviceKey, deviceSignerKeyStorage: DeviceSignerKeyStorage): BuiltSigner {
        return {
            signer: {
                type: "device",
                publicKey: deviceKeyApiPublicKey(deviceKey),
                name: deviceSignerKeyStorage.getDeviceName(),
            },
        };
    }

    private async registerSigner<C extends Chain>(
        signer: SignerConfigForChain<C> | ExternalWalletRegistrationConfig | QuorumSignerConfig<C>,
        chain?: C,
        passkeyProvider?: PasskeyProvider
    ): Promise<BuiltSigner> {
        if (signer.type === "quorum") {
            if (chain == null) {
                throw new WalletCreationError("A chain is required to register a quorum signer");
            }
            return { signer: this.quorumInput(signer, chain) };
        }
        if (signer.type === "passkey") {
            if (signer.id == null) {
                return { signer: await this.createPasskeySigner(signer, passkeyProvider) };
            }
            return { signer };
        }
        if (signer.type === "device") {
            if (signer.publicKey != null) {
                return {
                    signer: {
                        type: "device" as const,
                        publicKey: signer.publicKey,
                        name: signer.name,
                    },
                };
            }
            return { signer: signer.locator as string };
        }
        if (signer.type === "server" && chain != null) {
            const { derivedAddress } = deriveServerSignerDetails(
                signer,
                chain,
                this.apiClient.projectId,
                this.apiClient.environment
            );
            return { signer: `server:${derivedAddress}` };
        }
        return { signer: getSignerLocator(signer) as string };
    }

    private getChainType(chain: Chain): "solana" | "evm" | "stellar" {
        if (chain === "solana") {
            return "solana";
        }
        if (chain === "stellar") {
            return "stellar";
        }
        return "evm";
    }
}
