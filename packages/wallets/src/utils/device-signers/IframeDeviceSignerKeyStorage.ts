import { getEnvironmentForKey, APIKeyEnvironmentPrefix, WithLoggerContext } from "@crossmint/common-sdk-base";
import { WebAuthnP256 } from "ox";
import { DeviceSignerKeyStorage, type DeviceSignerBiometricOptions } from "./DeviceSignerKeyStorage";
import { type DeviceKeyAlgorithm, deviceKeyLocator, joinP256Signature } from "./device-keys";
import { walletsLogger } from "../../logger";
import { hasPartitionedStorage } from "./storage-partitioning";
import { InvalidWalletConfigError, UnsupportedBrowserError } from "../errors";

const DEVICE_SIGNER_URL_MAP: Record<APIKeyEnvironmentPrefix, string> = {
    [APIKeyEnvironmentPrefix.DEVELOPMENT]: "https://development.devicekey.store", // "http://localhost:3002"
    [APIKeyEnvironmentPrefix.STAGING]: "https://staging.devicekey.store",
    [APIKeyEnvironmentPrefix.PRODUCTION]: "https://devicekey.store",
};

const DEFAULT_TIMEOUT_MS = 60_000;

const INDEXEDDB_FATAL_CODE = "indexeddb-fatal";

const SIGNER_LOCATOR_STORAGE_PREFIX = "crossmint:device-signer-locator:";
const APPROVING_MEMBERS_STORAGE_PREFIX = "crossmint:device-recovery-approving-members:";

const FRAME_KEY_ALGORITHMS = {
    p256: "p256",
    mlDsa87: "ml-dsa-87",
    mlDsa65: "ml-dsa-65",
} as const satisfies Record<DeviceKeyAlgorithm, string>;

type FrameKeyAlgorithm = (typeof FRAME_KEY_ALGORITHMS)[DeviceKeyAlgorithm];

const SDK_KEY_ALGORITHMS: Record<FrameKeyAlgorithm, DeviceKeyAlgorithm> = {
    p256: "p256",
    "ml-dsa-87": "mlDsa87",
    "ml-dsa-65": "mlDsa65",
};

type FrameSignature = { r: string; s: string } | { signature: string };

type IframeRpcResponse =
    | { type: "response"; id: string; result: unknown }
    | { type: "error"; id: string; error: string; code?: string };

type BiometricRequestMessage = {
    type: "biometric-request";
    id: string;
    action: "createCredential" | "sign";
    payload: { name: string } | { credentialId: string; challenge: string };
};

/**
 * Callback invoked before a WebAuthn ceremony to obtain user activation.
 * Implementations should show a UI prompt and resolve when the user interacts (e.g. clicks a button).
 * @param action - The biometric action being requested: `"createCredential"` for wallet creation, `"sign"` for transaction signing.
 */
export type BiometricRequestHandler = (action: "createCredential" | "sign") => Promise<void>;

/**
 * DeviceSignerKeyStorage backed by a hidden iframe.
 * All crypto operations are delegated to the iframe via postMessage RPC,
 * keeping key material isolated in the iframe's origin.
 */
export class IframeDeviceSignerKeyStorage extends DeviceSignerKeyStorage {
    private iframePromise: Promise<HTMLIFrameElement> | null = null;
    private reloading: Promise<void> | null = null;
    private readonly iframeUrl: string;
    private biometricRequestHandler: BiometricRequestHandler | null = null;
    private biometricListener: ((event: MessageEvent) => void) | null = null;
    private biometricOptions: DeviceSignerBiometricOptions = {};

    /**
     * @param apiKey - Crossmint API key. Selects the device signer frame for its environment.
     * @param biometricOptions - Biometric policy for the keys this storage creates. Default: `{ biometricPolicy: "none" }`.
     */
    constructor(apiKey: string, biometricOptions: DeviceSignerBiometricOptions = {}) {
        super(apiKey);
        this.setBiometricOptions(biometricOptions);

        if (typeof window !== "undefined" && !hasPartitionedStorage()) {
            throw new UnsupportedBrowserError(
                "Device signer requires a browser with third-party storage partitioning (Chrome ≥ 115, Firefox ≥ 103, or Safari). " +
                    "Embedded runtimes are excluded because they do not partition third-party storage: Android WebView — " +
                    "which is what in-app browsers such as Facebook, Instagram and TikTok use on Android — and Electron. " +
                    "Without storage partitioning, different embedders of the same iframe can share IndexedDB. " +
                    "See https://developer.chrome.com/blog/storage-partitioning"
            );
        }

        const environment = getEnvironmentForKey(apiKey);
        if (environment == null) {
            throw new Error("Unable to determine environment from API key");
        }
        this.iframeUrl = DEVICE_SIGNER_URL_MAP[environment];
    }

    /**
     * Set a handler that is called before each WebAuthn ceremony to obtain user activation.
     * The handler should show a UI prompt (e.g. PasskeyPrompt) and resolve when the user clicks.
     */
    setBiometricRequestHandler(handler: BiometricRequestHandler): void {
        this.biometricRequestHandler = handler;
    }

    /**
     * Set the biometric policy for the keys this storage creates from now on. Keys that already exist keep theirs.
     * A wallet keeps the storage instance it loaded with, so change the policy here rather than replace the storage.
     */
    setBiometricOptions(biometricOptions: DeviceSignerBiometricOptions): void {
        if (
            biometricOptions.biometricPolicy === "session" &&
            !(Number.isFinite(biometricOptions.biometricExpirationTime) && biometricOptions.biometricExpirationTime > 0)
        ) {
            throw new InvalidWalletConfigError(
                'biometricExpirationTime must be a positive number of seconds when biometricPolicy is "session"'
            );
        }
        this.biometricOptions = biometricOptions;
    }

    @WithLoggerContext({
        logger: walletsLogger,
        methodName: "deviceSignerKeyStorage.generateKey",
    })
    async generateKey(params: Parameters<DeviceSignerKeyStorage["generateKey"]>[0] = {}): Promise<string> {
        // createDeviceSigner passes no policy, so the storage's own policy applies to wallet creation and recovery
        const { biometricPolicy, biometricExpirationTime } =
            params.biometricPolicy != null ? params : this.biometricOptions;
        const preferred = params.algorithms?.[0];
        const result = await this.rpc<{ publicKeyBase64: string; algorithm?: FrameKeyAlgorithm }>("generateKey", {
            address: params.address,
            biometricPolicy,
            biometricExpirationTime,
            algorithm: preferred == null ? undefined : FRAME_KEY_ALGORITHMS[preferred],
        });
        // an older frame ignores the requested algorithm and omits it in the response, and it only makes P-256 keys
        const algorithm = SDK_KEY_ALGORITHMS[result.algorithm ?? "p256"];
        if (params.algorithms != null && !params.algorithms.includes(algorithm)) {
            throw new Error(
                `The device signer frame created a ${result.algorithm ?? "p256"} key, but the request accepts only [${params.algorithms.join(", ")}]`
            );
        }
        return result.publicKeyBase64;
    }

    @WithLoggerContext({
        logger: walletsLogger,
        methodName: "deviceSignerKeyStorage.mapAddressToKey",
    })
    async mapAddressToKey(address: string, publicKeyBase64: string): Promise<void> {
        await this.rpc("mapAddressToKey", { address, publicKeyBase64 });
    }

    @WithLoggerContext({
        logger: walletsLogger,
        methodName: "deviceSignerKeyStorage.getKey",
    })
    async getKey(address: string): Promise<string | null> {
        const result = await this.rpc<{ publicKeyBase64: string | null }>("getKey", { address });
        return result.publicKeyBase64;
    }

    @WithLoggerContext({
        logger: walletsLogger,
        methodName: "deviceSignerKeyStorage.hasKey",
    })
    async hasKey(publicKeyBase64: string): Promise<boolean> {
        const result = await this.rpc<{ hasKey: boolean }>("hasKey", { publicKeyBase64 });
        return result.hasKey;
    }

    @WithLoggerContext({
        logger: walletsLogger,
        methodName: "deviceSignerKeyStorage.signMessage",
    })
    async signMessage(address: string, message: string): Promise<{ r: string; s: string }> {
        const result = await this.rpc<FrameSignature>("signMessage", { address, message });
        if ("signature" in result) {
            throw new Error("The device signer key is an ML-DSA key, which must sign with signature()");
        }
        return result;
    }

    @WithLoggerContext({
        logger: walletsLogger,
        methodName: "deviceSignerKeyStorage.signature",
    })
    async signature(address: string, message: string): Promise<string> {
        const result = await this.rpc<FrameSignature>("signMessage", { address, message });
        return "signature" in result ? result.signature : joinP256Signature(result.r, result.s);
    }

    @WithLoggerContext({
        logger: walletsLogger,
        methodName: "deviceSignerKeyStorage.deleteKey",
    })
    async deleteKey(address: string): Promise<void> {
        await this.rpc("deleteKey", { address });
    }

    /** Start loading the iframe, so the first key lookup doesn't wait for it. */
    preload(): void {
        if (typeof document === "undefined") {
            return;
        }
        // a failed load is retried, and surfaced, by the next RPC
        this.getIframe().catch(() => {});
    }

    destroy(): void {
        if (this.biometricListener != null) {
            window.removeEventListener("message", this.biometricListener);
            this.biometricListener = null;
        }

        if (this.iframePromise != null) {
            this.iframePromise
                .then((iframe) => iframe.remove())
                .catch(() => {
                    /* noop */
                });
            this.iframePromise = null;
        }
    }

    // ── Internal helpers ─────────────────────────────────────────────

    private async rpc<T = unknown>(type: string, payload: Record<string, unknown>): Promise<T> {
        const response = await this.sendRpc<T>(type, payload);

        if (response.fatal) {
            walletsLogger.warn(
                `[IframeDeviceSignerKeyStorage] Recoverable IDB error on "${type}", reloading iframe and retrying`
            );
            await this.reloadIframe();
            const retry = await this.sendRpc<T>(type, payload);
            if (retry.fatal) {
                throw new Error(`Device signer IDB fatal error on "${type}" persisted after iframe reload`);
            }
            return retry.value;
        }

        return response.value;
    }

    private async sendRpc<T = unknown>(
        type: string,
        payload: Record<string, unknown>
    ): Promise<{ value: T; fatal: false } | { fatal: true }> {
        const iframe = await this.getIframe();
        const contentWindow = iframe.contentWindow;
        if (contentWindow == null) {
            throw new Error("Device signer iframe has no contentWindow");
        }

        const id = crypto.randomUUID();
        const expectedOrigin = new URL(this.iframeUrl).origin;

        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                window.removeEventListener("message", handler);
                reject(new Error(`Device signer RPC "${type}" timed out after ${DEFAULT_TIMEOUT_MS}ms`));
            }, DEFAULT_TIMEOUT_MS);

            function handler(event: MessageEvent<IframeRpcResponse>) {
                const data = event.data;
                if (data == null || data.id !== id) {
                    return;
                }

                if (event.origin !== expectedOrigin) {
                    return;
                }

                clearTimeout(timeout);
                window.removeEventListener("message", handler);

                if (data.type === "error" && data.code === INDEXEDDB_FATAL_CODE) {
                    resolve({ fatal: true });
                } else if (data.type === "error") {
                    reject(new Error(data.error));
                } else {
                    resolve({ value: data.result as T, fatal: false });
                }
            }

            window.addEventListener("message", handler);
            contentWindow.postMessage({ type, id, payload }, this.iframeUrl);
        });
    }

    /**
     * Destroy the current iframe and create a fresh one.
     * Uses a single-flight pattern to prevent concurrent reloads.
     */
    private async reloadIframe(): Promise<void> {
        if (this.reloading != null) {
            return this.reloading;
        }

        const reload = (async () => {
            try {
                this.destroy();
                await this.getIframe();
            } finally {
                this.reloading = null;
            }
        })();

        this.reloading = reload;
        return reload;
    }

    private setupBiometricListener(iframe: HTMLIFrameElement): void {
        const expectedOrigin = new URL(this.iframeUrl).origin;

        this.biometricListener = async (event: MessageEvent) => {
            if (event.origin !== expectedOrigin) {
                return;
            }

            const data = event.data as BiometricRequestMessage;
            if (data?.type !== "biometric-request") {
                return;
            }

            const contentWindow = iframe.contentWindow;
            if (contentWindow == null) {
                return;
            }

            try {
                // Request user activation via the registered handler (e.g. PasskeyPrompt)
                if (this.biometricRequestHandler != null) {
                    await this.biometricRequestHandler(data.action);
                }

                let result: unknown = null;

                if (data.action === "createCredential") {
                    const payload = data.payload as { name: string };
                    // the frame names the passkey after the device key, which is about 3.5 KB for ML-DSA-87
                    const name = deviceKeyLocator(payload.name).slice("device:".length);
                    const credential = await WebAuthnP256.createCredential({ name });
                    result = {
                        id: credential.id,
                        publicKey: {
                            x: `0x${credential.publicKey.x.toString(16)}`,
                            y: `0x${credential.publicKey.y.toString(16)}`,
                        },
                    };
                } else if (data.action === "sign") {
                    const payload = data.payload as { credentialId: string; challenge: string };
                    const { signature, metadata } = await WebAuthnP256.sign({
                        credentialId: payload.credentialId,
                        challenge: payload.challenge as `0x${string}`,
                    });
                    result = {
                        signature: {
                            r: `0x${signature.r.toString(16)}`,
                            s: `0x${signature.s.toString(16)}`,
                        },
                        metadata,
                    };
                }

                contentWindow.postMessage({ type: "biometric-response", id: data.id, result }, this.iframeUrl);
            } catch (err: unknown) {
                const message = err instanceof Error ? err.message : "Unknown biometric error";
                contentWindow.postMessage({ type: "biometric-response", id: data.id, error: message }, this.iframeUrl);
            }
        };

        window.addEventListener("message", this.biometricListener);
    }

    private getIframe(): Promise<HTMLIFrameElement> {
        if (this.iframePromise == null) {
            this.iframePromise = this.createIframe().catch((error) => {
                this.iframePromise = null;
                throw error;
            });
        }
        return this.iframePromise;
    }

    private createIframe(): Promise<HTMLIFrameElement> {
        const iframe = document.createElement("iframe");
        iframe.src = this.iframeUrl;

        // Invisible but functional — follows the pattern from NcsIframeManager
        Object.assign(iframe.style, {
            position: "absolute",
            opacity: "0",
            pointerEvents: "none",
            width: "0",
            height: "0",
            border: "none",
            top: "-9999px",
            left: "-9999px",
        });

        return new Promise((resolve, reject) => {
            iframe.onload = () => {
                this.setupBiometricListener(iframe);
                resolve(iframe);
            };
            iframe.onerror = () => reject(new Error("Failed to load device signer iframe"));
            document.body.appendChild(iframe);
        });
    }

    async saveSignerLocator(address: string, signerLocator: string): Promise<void> {
        try {
            window.localStorage.setItem(`${SIGNER_LOCATOR_STORAGE_PREFIX}${address}`, signerLocator);
        } catch (error) {
            walletsLogger.warn("deviceSignerKeyStorage.saveSignerLocator.failed", { error });
        }
    }

    async getSavedSignerLocator(address: string): Promise<string | null> {
        try {
            return window.localStorage.getItem(`${SIGNER_LOCATOR_STORAGE_PREFIX}${address}`);
        } catch (error) {
            walletsLogger.warn("deviceSignerKeyStorage.getSavedSignerLocator.failed", { error });
            return null;
        }
    }

    async saveApprovingMembers(address: string, memberLocators: string[] | null): Promise<void> {
        try {
            const key = `${APPROVING_MEMBERS_STORAGE_PREFIX}${address}`;
            if (memberLocators == null) {
                window.localStorage.removeItem(key);
            } else {
                window.localStorage.setItem(key, JSON.stringify(memberLocators));
            }
        } catch (error) {
            walletsLogger.warn("deviceSignerKeyStorage.saveApprovingMembers.failed", { error });
        }
    }

    async getSavedApprovingMembers(address: string): Promise<string[] | null> {
        try {
            const saved = window.localStorage.getItem(`${APPROVING_MEMBERS_STORAGE_PREFIX}${address}`);
            return saved == null ? null : (JSON.parse(saved) as string[]);
        } catch (error) {
            walletsLogger.warn("deviceSignerKeyStorage.getSavedApprovingMembers.failed", { error });
            return null;
        }
    }

    getDeviceName(): string {
        if (typeof navigator === "undefined") {
            return "Unknown Device";
        }

        const ua = navigator.userAgent;

        const device = this.parseDevice(ua);
        const browser = this.parseBrowser(ua);

        if (device != null && browser != null) {
            return `${browser} on ${device}`;
        }

        return device ?? browser ?? "Unknown Device";
    }

    private parseDevice(ua: string): string | null {
        // iOS devices
        if (/iPad/.test(ua)) {
            return "iPad";
        }
        if (/iPhone/.test(ua)) {
            return "iPhone";
        }

        // macOS — try to detect hardware via platform
        if (/Macintosh|Mac OS X/.test(ua)) {
            return "Mac";
        }

        // Windows
        if (/Windows/.test(ua)) {
            return "Windows";
        }

        // Android
        if (/Android/.test(ua)) {
            return "Android";
        }

        // Linux
        if (/Linux/.test(ua)) {
            return "Linux";
        }

        // Chrome OS
        if (/CrOS/.test(ua)) {
            return "ChromeOS";
        }

        return null;
    }

    private parseBrowser(ua: string): string | null {
        // Order matters — check more specific browsers first
        if (/Edg\//.test(ua)) {
            return "Edge";
        }
        if (/OPR\/|Opera/.test(ua)) {
            return "Opera";
        }
        // Brave intentionally mirrors Chrome's UA; check the navigator.brave API instead
        if (typeof navigator !== "undefined" && "brave" in navigator) {
            return "Brave";
        }
        if (/Chrome\//.test(ua)) {
            return "Chrome";
        }
        if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) {
            return "Safari";
        }
        if (/Firefox\//.test(ua)) {
            return "Firefox";
        }

        return null;
    }
}
