import {
    DEVICE_SIGNER_NATIVE_ERROR_CODES,
    DeviceKeyUnusableError,
    type DeviceKeyUnusableReason,
    type DeviceKeystoreRetryPolicy,
    DeviceKeyUserAuthenticationRequiredError,
    TransientDeviceKeystoreFailureError,
} from "../errors";

type NativeErrorLike = {
    code?: unknown;
    message?: unknown;
};

type DeviceSignerErrorMeta = {
    keystoreErrorCode?: number;
    retryPolicy?: DeviceKeystoreRetryPolicy;
    reason?: DeviceKeyUnusableReason;
};

const META_MARKER = " | meta=";

const RETRY_POLICIES = new Set<DeviceKeystoreRetryPolicy>([
    "never",
    "exponential_backoff",
    "when_connectivity_available",
    "after_next_reboot",
    "unknown",
]);

const UNUSABLE_REASONS = new Set<DeviceKeyUnusableReason>([
    "permanently_invalidated",
    "corrupted",
    "does_not_exist",
    "unrecoverable",
    "permanent_system_failure",
    "unknown",
]);

/**
 * Maps a native Expo `CrossmintDeviceSigner` rejection into a typed wallets-sdk error when the
 * native bridge attached a stable Keystore failure code (WAL-14564).
 *
 * Returns `undefined` when the error is not a recognized device-signer Keystore failure so callers
 * can rethrow the original value.
 */
export function mapDeviceSignerNativeError(error: unknown): Error | undefined {
    if (
        error instanceof TransientDeviceKeystoreFailureError ||
        error instanceof DeviceKeyUnusableError ||
        error instanceof DeviceKeyUserAuthenticationRequiredError
    ) {
        return error;
    }

    const native = asNativeError(error);
    if (native == null || typeof native.code !== "string") {
        return undefined;
    }

    const message = typeof native.message === "string" ? native.message : String(error);
    const { displayMessage, meta } = parseMessageAndMeta(message);
    const details = message !== displayMessage ? message : undefined;

    switch (native.code) {
        case DEVICE_SIGNER_NATIVE_ERROR_CODES.TRANSIENT_DEVICE_KEYSTORE_FAILURE:
            return new TransientDeviceKeystoreFailureError(displayMessage, {
                keystoreErrorCode: meta.keystoreErrorCode,
                retryPolicy: meta.retryPolicy,
                details,
            });
        case DEVICE_SIGNER_NATIVE_ERROR_CODES.DEVICE_KEY_UNUSABLE:
            return new DeviceKeyUnusableError(displayMessage, {
                keystoreErrorCode: meta.keystoreErrorCode,
                reason: meta.reason,
                details,
            });
        case DEVICE_SIGNER_NATIVE_ERROR_CODES.DEVICE_KEY_USER_AUTHENTICATION_REQUIRED:
            return new DeviceKeyUserAuthenticationRequiredError(displayMessage, details);
        default:
            return undefined;
    }
}

/**
 * Rethrows [mapDeviceSignerNativeError] when it matches; otherwise rethrows `error` unchanged.
 */
export function rethrowMappedDeviceSignerNativeError(error: unknown): never {
    throw mapDeviceSignerNativeError(error) ?? error;
}

function asNativeError(error: unknown): NativeErrorLike | null {
    if (typeof error !== "object" || error == null) {
        return null;
    }
    return error as NativeErrorLike;
}

function parseMessageAndMeta(message: string): { displayMessage: string; meta: DeviceSignerErrorMeta } {
    const markerIndex = message.lastIndexOf(META_MARKER);
    if (markerIndex < 0) {
        return { displayMessage: message, meta: {} };
    }
    const displayMessage = message.slice(0, markerIndex);
    const rawMeta = message.slice(markerIndex + META_MARKER.length);
    return { displayMessage, meta: parseMetaJson(rawMeta) };
}

function parseMetaJson(raw: string): DeviceSignerErrorMeta {
    try {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        const keystoreErrorCode =
            typeof parsed.keystoreErrorCode === "number" && Number.isFinite(parsed.keystoreErrorCode)
                ? parsed.keystoreErrorCode
                : undefined;
        const retryPolicy =
            typeof parsed.retryPolicy === "string" &&
            RETRY_POLICIES.has(parsed.retryPolicy as DeviceKeystoreRetryPolicy)
                ? (parsed.retryPolicy as DeviceKeystoreRetryPolicy)
                : undefined;
        const reason =
            typeof parsed.reason === "string" && UNUSABLE_REASONS.has(parsed.reason as DeviceKeyUnusableReason)
                ? (parsed.reason as DeviceKeyUnusableReason)
                : undefined;
        return { keystoreErrorCode, retryPolicy, reason };
    } catch {
        return {};
    }
}
