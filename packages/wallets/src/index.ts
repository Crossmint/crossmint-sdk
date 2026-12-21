// SDK
export { createCrossmint, CrossmintWallets } from "./sdk";

// Recovery methods
export { recoveryMethodsFromCreateArgs } from "./utils/recovery";

// Errors
export {
    DuplicateRecoverySignerError,
    InvalidRecoveryConfigError,
    NotSupportedOnApiVersionError,
    RecoveryAdminSignerConflictError,
    RecoveryNotSupportedOnChainError,
    RecoverySignerConflictError,
    RecoverySignerLimitExceededError,
    SignerLimitExceededError,
    DeviceSignerAwaitingApprovalError,
    DEVICE_SIGNER_NATIVE_ERROR_CODES,
    TransientDeviceKeystoreFailureError,
    DeviceKeyUnusableError,
    DeviceKeyUserAuthenticationRequiredError,
    shouldDeleteDeviceKeyForError,
    RecoveryMethodRequiredError,
    SignerRequiredError,
    WalletNotAvailableError,
    InvalidTransferAmountError,
    QuorumSignerNotSupportedError,
    TransactionAwaitingApprovalError,
    QuorumSelectionAmbiguousError,
    QuorumApprovingMembersRequiredError,
    QuorumRequestError,
    type QuorumRequestErrorReason,
    type DeviceSignerNativeErrorCode,
    type DeviceKeystoreRetryPolicy,
    type DeviceKeyUnusableReason,
    TransactionExpiredError,
    TransactionFailedError,
    TransactionConfirmationTimeoutError,
    QuorumApprovalRejectedError,
    ApprovalSigningTimeoutError,
    SignerOperationRejectedError,
    WalletCreationError,
    TransactionCancelledError,
    UnsupportedBrowserError,
    NotAuthorizedError,
    TransactionNotCreatedError,
    JWTExpiredError,
    JWTInvalidError,
    JWTDecryptionError,
    JWTIdentifierError,
    CollateralFundsInTransitError,
    CollateralFundingTemporarilyUnavailableError,
    CollateralWithdrawalUnavailableError,
    CollateralWithdrawalIntegrityError,
} from "./utils/errors";

// API
export { ApiClient as WalletsApiClient, type RegisterSignerPasskeyParams, type Scope, type TransferScope } from "./api";
export type {
    WalletLocator,
    CreateWalletParams,
    CreateWalletResponse,
    SendResponse,
    FundWalletParams,
    FundWalletResponse,
    GetBalanceResponse,
    GetTransactionResponse,
    CancelTransactionResponse,
    CancelTransactionSuccessResponse,
    ApproveTransactionParams,
} from "./api/types";

// Wallets
export { Wallet } from "./wallets/wallet";
export { SolanaWallet } from "./wallets/solana";
export { EVMWallet } from "./wallets/evm";
export { StellarWallet } from "./wallets/stellar";

// Core types
export type {
    Transfers,
    Balances,
    ClientSideWalletArgsFor,
    ClientSideWalletCreateArgs,
    Signer,
    SignerStatus,
    EVMTransactionInput,
    Transaction,
    WalletArgsFor,
    WalletCreateArgs,
    Callbacks,
    WalletOptions,
    WalletPlugin,
    Signature,
    SolanaTransactionInput,
    ApproveParams,
    ApproveOptions,
    AddSignerOptions,
    RemoveSignerOptions,
    AddRecoveryMethodOptions,
    RemoveRecoveryMethodOptions,
    AddRecoveryMethodReturnType,
    RemoveRecoveryMethodReturnType,
    RecoverResult,
    RecoverOptions,
    ApprovingMember,
    ApprovingMembersOption,
} from "./wallets/types";
export type { Chain, EVMChain, SolanaChain, StellarChain } from "./chains/chains";

// Signer configuration types
export {
    isExportableSignerAdapter,
    AuthRejectedError,
    KeyExportError,
    OnboardingSessionExpiredError,
    OtpValidationError,
    SignerAuthenticationError,
    SignerStatusError,
} from "./signers/types";
export type {
    SignerAdapter,
    EmailSignerConfig,
    PhoneSignerConfig,
    ExternalWalletSignerConfig,
    ExternalWalletRegistrationConfig,
    EvmExternalWalletSignerConfig,
    ExternalWalletSignerConfigForChain,
    ServerSignerConfig,
    SignerConfigForChain,
    RecoverySignerConfigForChain,
    QuorumLocator,
    QuorumMemberType,
    QuorumMemberLocator,
    QuorumMember,
    QuorumMemberConfig,
    PasskeyQuorumMemberConfig,
    QuorumSignerConfig,
    QuorumRef,
    QuorumSigner,
    SignerLocator,
    EmailSignerLocator,
    PhoneSignerLocator,
    PasskeySignerLocator,
    DeviceSignerLocator,
    DeviceSignerConfig,
    PasskeyProvider,
    PasskeySignResult,
    ExternalWalletSignerLocator,
    ApiKeySignerLocator,
    SolanaExternalWalletSignerConfig,
    StellarExternalWalletSignerConfig,
    ExportableSignerAdapter,
    ExportSignerTEEConnection,
} from "./signers/types";

// Server signer
export { createServerSigner } from "./utils/server-signers";
export type { CreateServerSignerParams, ServerSigner } from "./utils/server-signers";

// Device Signer Key Storage Interface
export {
    DeviceSignerKeyStorage,
    IframeDeviceSignerKeyStorage,
    createDeviceSigner,
    mapDeviceSignerNativeError,
    rethrowMappedDeviceSignerNativeError,
} from "./utils/device-signers";
export type {
    BiometricPolicy,
    BiometricRequestHandler,
    DeviceKeyAlgorithm,
    DeviceSignerBiometricOptions,
} from "./utils/device-signers";
