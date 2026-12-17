export * from "./hooks";
export * from "./providers";
export * from "./components";
export type { NativePasskeyConfig } from "./native/passkey/createNativePasskeyProvider";

export type { CrossmintEvent, CrossmintEventMap } from "@crossmint/client-sdk-base";

export { getIdentityVerificationCredentials } from "@crossmint/client-sdk-base";
export type {
    CrossmintIdentityVerificationProps,
    IdentityVerificationAppearance,
    IdentityVerificationCredentials,
    IdentityVerificationStatus,
    IdentityVerificationError,
} from "@crossmint/client-sdk-base";

export { OfframpSignatureRejectedError } from "@crossmint/client-sdk-base";
export type {
    CrossmintEmbeddedOfframpProps,
    EmbeddedOfframpCredentials,
    EmbeddedOfframpPayer,
    OfframpStatus,
    OfframpErrorReason,
} from "@crossmint/client-sdk-base";

export { createCrossmintWalletSigner } from "@crossmint/client-sdk-react-base";

export type { SDKExternalUser, OAuthProvider } from "@crossmint/common-sdk-auth";

export type { CrossmintWalletBaseContext, OtpSignerFunctions } from "@crossmint/client-sdk-react-base";

export {
    type Transfers,
    type Balances,
    type Chain,
    type ClientSideWalletArgsFor,
    type ClientSideWalletCreateArgs,
    type Signer,
    type Transaction,
    type Signature,
    EVMWallet,
    SolanaWallet,
    StellarWallet,
    TransactionConfirmationTimeoutError,
    Wallet,
} from "@crossmint/wallets-sdk";
