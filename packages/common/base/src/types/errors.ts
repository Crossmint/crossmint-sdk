export const PaymentErrors = {
    MINT_CONFIG_INVALID: "payments:mint-config.invalid",
    PAYMENT_METHOD_INVALID: "payments:payment-method.invalid",
    EMAIL_INVALID: "payments:email.invalid",
    CLIENT_ID_INVALID: "payments:client-id.invalid",
    REQUIRED_RECIPIENT: "payments:recipient.required",
    MINTING_CONTRACT_MISSING: "payments:minting-contract.missing",
    COLLECTION_DISABLED: "payments:collection.disabled",
    COLLECTION_UNAVAILABLE: "payments:collection.unavailable",
    COLLECTION_UNVERIFIED: "payments:collection.unverified",
    PROJECT_UNVERIFIED: "payments:project.unverified",
    COLLECTION_SOLD_OUT: "payments:collection.sold-out",
    COLLECTION_NOT_LIVE: "payments:collection.not-live",
    COLLECTION_SALE_ENDED: "payments:collection.sale-ended",
    USER_WALLET_LIMIT_REACHED: "payments:user-wallet.limit-reached",
    USER_WALLET_NOT_WHITELISTED: "payments:user-wallet.not-whitelisted",
    USER_WALLET_INVALID: "payments:user-wallet.invalid",
    PAYMENT_REJECTED_GENERIC_DECLINE: "payments:payment-rejected.generic-decline",
    PAYMENT_REJECTED_INSUFFICIENT_FUNDS: "payments:payment-rejected.insufficient-funds",
    PAYMENT_REJECTED_CARD_LOST: "payments:payment-rejected.card-lost",
    PAYMENT_REJECTED_CARD_STOLEN: "payments:payment-rejected.card-stolen",
    PAYMENT_REJECTED_CARD_EXPIRED: "payments:payment-rejected.card-expired",
    PAYMENT_REJECTED_CARD_INCORRECT_CVC: "payments:payment-rejected.card-incorrect-cvc",
    PAYMENT_REJECTED_PROCESSING_ERROR: "payments:payment-rejected.processing-error",
    PAYMENT_REJECTED_CARD_INCORRECT_NUMBER: "payments:payment-rejected.card-incorrect-number",
    TRANSACTION_ERROR_GENERIC: "payments:transaction-error.generic",
    CONTRACT_EXECUTION_REVERTED_GENERIC: "payments:contract-execution-reverted.generic",
    EMBEDDED_CHECKOUT_NOT_ENABLED: "payments:embedded-checkout.not-enabled",
} as const;
export type PaymentErrors = (typeof PaymentErrors)[keyof typeof PaymentErrors];

export const ValidationErrors = {
    AMOUNT_REQUIRED: "validation:amount.required",
    WALLET_ADDRESS_REQUIRED: "validation:wallet-address.required",
    INVALID_EMAIL: "validation:email.invalid",
    TOKEN_ENVIRONMENT_MISMATCH: "validation:token.environment-mismatch",
    UNSUPPORTED_TOKEN: "validation:token.unsupported",
} as const;

export const LimitErrors = {
    SINGLE_PURCHASE_EXCEEDED: "limits:single-purchase.exceeded",
    DAILY_TRANSACTION_EXCEEDED: "limits:daily-transaction.exceeded",
    TOKEN_DAILY_VOLUME_EXCEEDED: "limits:token-daily-volume.exceeded",
} as const;

export const ProjectErrors = {
    ADDON_REQUIRED: "project:addon.required",
} as const;

export const SmartWalletErrorCode = {
    TRANSFER: "smart-wallet:transfer",
    SMART_WALLETS_NOT_ENABLED: "smart-wallet:not-enabled",
    USER_WALLET_ALREADY_CREATED: "smart-wallet:user-wallet-already-created",
    WALLET_CONFIG: "smart-wallet:config",
    ADMIN_MISMATCH: "smart-wallet:config.admin-mismatch",
    PASSKEY_MISMATCH: "smart-wallet:config.passkey-mismatch",
    ADMIN_SIGNER_ALREADY_USED: "smart-wallet:config.admin-signer-already-used",
    PASSKEY_PROMPT: "smart-wallet:passkey.prompt",
    PASSKEY_INCOMPATIBLE_AUTHENTICATOR: "smart-wallet:passkey.incompatible-authenticator",
    PASSKEY_REGISTRATION: "smart-wallet:passkey.registration",
    UNCATEGORIZED: "smart-wallet:uncategorized", // smart wallet specific catch-all error code
} as const;
export type SmartWalletErrorCode = (typeof SmartWalletErrorCode)[keyof typeof SmartWalletErrorCode];

export const WalletErrorCode = {
    API_KEY_INVALID: "wallet:api-key-invalid",
    SIGNER_INVALID: "wallet:signer-invalid",
    WALLET_NOT_AVAILABLE: "wallet:wallet-not-available",
    WALLET_CREATION_FAILED: "wallet:wallet-creation-failed",
    WALLET_TYPE_INVALID: "wallet:wallet-type-invalid",
    MESSAGE_INVALID: "wallet:message-invalid",
    NO_SIGNATURE: "wallet:no-signature",
    SIGNING_FAILED: "wallet:signing-failed",
    NO_TRANSACTION: "wallet:no-transaction",
    TRANSACTION_FAILED: "wallet:transaction-failed",
    ENVIRONMENT_INVALID: "wallet:environment-invalid",
    RECIPIENT_ADDRESS_INVALID: "wallet:recipient-address-invalid",
    /** Local Android Keystore device key is permanently unusable; recovery may delete and recreate it. */
    DEVICE_KEY_UNUSABLE: "wallet:device-key-unusable",
    /** Transient Android Keystore/HAL failure; keep the key and retry (reboot may help). */
    TRANSIENT_DEVICE_KEYSTORE_FAILURE: "wallet:transient-device-keystore-failure",
    /** Device key needs unlock/user authentication; the key itself remains valid. */
    DEVICE_KEY_USER_AUTHENTICATION_REQUIRED: "wallet:device-key-user-authentication-required",
};
export type WalletErrorCode = (typeof WalletErrorCode)[keyof typeof WalletErrorCode];

export const CrossmintErrors = {
    ...PaymentErrors,
    ...SmartWalletErrorCode,
    ...WalletErrorCode,
    ...ValidationErrors,
    ...LimitErrors,
    ...ProjectErrors,
    NOT_AUTHORIZED: "not-authorized",
    CROSSMINT_SERVICE: "crossmint-service",
    JWT_EXPIRED: "not-authorized.jwt-expired",
    JWT_INVALID: "not-authorized.jwt-invalid",
    JWT_DECRYPTION: "not-authorized.jwt-decryption",
    JWT_IDENTIFIER: "not-authorized.jwt-identifier",
    OUT_OF_CREDITS: "out-of-credits",
};

export type CrossmintErrors = (typeof CrossmintErrors)[keyof typeof CrossmintErrors];
