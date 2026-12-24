import type {
    BaseSignResult,
    EmailInternalSignerConfig,
    EmailSignerLocator,
    ExportSignerTEEConnection,
    PhoneInternalSignerConfig,
    PhoneSignerLocator,
    SignerAdapter,
} from "../types";
import {
    AuthRejectedError,
    KeyExportError,
    OnboardingSessionExpiredError,
    OtpValidationError,
    SignerAuthenticationError,
    SignerStatusError,
} from "../types";
import { NcsIframeManager } from "./ncs-iframe-manager";
import { validateAPIKey, WithLoggerContext } from "@crossmint/common-sdk-base";
import type { SignerInputEvent, SignerOutputEvent } from "@crossmint/client-signers";
import { walletsLogger } from "../../logger";
import { normalizeEmail } from "../../utils/signer-validation";

type AuthPromise = {
    promise: Promise<void>;
    resolve: () => void;
    reject: (error: Error) => void;
    // Set when an attempt failed but another can still succeed (a wrong code): the signature stays
    // pending so the user can retry, and this is the reason it fails with if they give up.
    retryableError?: Error;
};

export abstract class NonCustodialSigner implements SignerAdapter {
    public readonly type: "email" | "phone";
    private _needsAuth = true;
    private _authPromise: AuthPromise | null = null;
    private _initializationPromise: Promise<void> | null = null;
    private _onboardingConnectionGeneration: number | null = null;
    // Holds the session JWT and API key: `#` keeps them out of console.log and JSON.stringify output.
    readonly #config: EmailInternalSignerConfig | PhoneInternalSignerConfig;

    protected get config(): EmailInternalSignerConfig | PhoneInternalSignerConfig {
        return this.#config;
    }

    constructor(config: EmailInternalSignerConfig | PhoneInternalSignerConfig) {
        this.#config = config;
        // Only initialize the signer if running client-side
        if (typeof window !== "undefined") {
            this._initializationPromise = this.initialize();
        }
        this.type = this.config.type;
    }

    locator(): EmailSignerLocator | PhoneSignerLocator {
        return this.config.locator;
    }

    address() {
        return this.config.address;
    }

    abstract signMessage(message: string): Promise<BaseSignResult>;

    private async initialize() {
        try {
            // Initialize iframe if no custom handshake parent is provided
            if (this.config.clientTEEConnection == null) {
                const parsedAPIKey = validateAPIKey(this.config.crossmint.apiKey);
                if (!parsedAPIKey.isValid) {
                    throw new Error("Invalid API key");
                }
                const iframeManager = new NcsIframeManager({
                    environment: parsedAPIKey.environment,
                });
                this.config.clientTEEConnection = await iframeManager.initialize();
            }
        } finally {
            this._initializationPromise = null;
        }
    }

    abstract signTransaction(transaction: string): Promise<{ signature: string }>;

    private async getTEEConnection() {
        if (this.config.clientTEEConnection == null) {
            // If there's already an initialization in progress, wait for it
            if (this._initializationPromise) {
                await this._initializationPromise;
                if (this.config.clientTEEConnection == null) {
                    throw new Error("Failed to initialize TEE connection");
                }
                return this.config.clientTEEConnection;
            }

            // Start initialization and store the promise to prevent concurrent initializations
            this._initializationPromise = this.initializeTEEConnection();

            try {
                await this._initializationPromise;
            } finally {
                // Clear the promise after completion (success or failure)
                this._initializationPromise = null;
            }
        }

        if (this.config.clientTEEConnection == null) {
            throw new Error("TEE connection is not initialized");
        }
        return this.config.clientTEEConnection;
    }

    private async initializeTEEConnection(): Promise<void> {
        walletsLogger.info("TEE connection not initialized, initializing now");

        const parsedAPIKey = validateAPIKey(this.config.crossmint.apiKey);
        if (!parsedAPIKey.isValid) {
            throw new Error("Invalid API key");
        }
        const iframeManager = new NcsIframeManager({
            environment: parsedAPIKey.environment,
        });
        this.config.clientTEEConnection = await iframeManager.initialize();

        if (this.config.clientTEEConnection == null) {
            throw new Error("Failed to initialize TEE connection");
        }

        walletsLogger.info("TEE connection initialized successfully");
    }

    @WithLoggerContext({
        logger: walletsLogger,
        methodName: "handleAuthRequired",
    })
    protected async handleAuthRequired() {
        const authData = this.getAuthDataOrThrow();
        const clientTEEConnection = await this.getTEEConnection();

        if (this.config.onAuthRequired == null) {
            throw new Error(
                `${this.type} signer requires the onAuthRequired callback to handle OTP verification. ` +
                    `This callback manages the authentication flow (sending OTP and verifying user input). ` +
                    `If using our React/React Native SDK, this is handled automatically by the provider. ` +
                    `For other environments, implement: onAuthRequired: (needsAuth, sendOtp, verifyOtp, reject) => { /* your UI logic */ }`
            );
        }

        // Determine if we need to authenticate the user via OTP or not
        walletsLogger.info("get-status: sending request");
        const startTime = Date.now();
        const signerResponse = await clientTEEConnection.sendAction({
            event: "request:get-status",
            responseEvent: "response:get-status",
            data: { authData, data: { authId: this.getAuthId() } },
            options: DEFAULT_EVENT_OPTIONS,
        });
        const durationMs = Date.now() - startTime;

        if (signerResponse?.status !== "success") {
            const errorMessage =
                signerResponse?.status === "error"
                    ? signerResponse.error || "Failed to retrieve signer status"
                    : "Failed to retrieve signer status";
            const errorCode = signerResponse?.status === "error" ? signerResponse.code : undefined;
            walletsLogger.error("get-status: failed", {
                status: signerResponse?.status,
                error: signerResponse?.status === "error" ? signerResponse.error : undefined,
                code: errorCode,
                durationMs,
            });
            if (isUnauthorizedResponse(errorMessage, errorCode)) {
                throw new SignerAuthenticationError(errorMessage, errorCode);
            }
            throw new SignerStatusError(errorMessage, errorCode);
        }

        walletsLogger.info("get-status: response received", {
            signerStatus: signerResponse.signerStatus,
            durationMs,
        });

        if (signerResponse.signerStatus === "ready") {
            this._needsAuth = false;
            return;
        } else {
            this._needsAuth = true;
        }

        walletsLogger.info("Auth required, initiating OTP flow", { needsAuth: this._needsAuth });

        const authPromise: AuthPromise = this.createAuthPromise();
        const { promise, reject } = authPromise;
        this._authPromise = authPromise;

        if (this.config.onAuthRequired) {
            try {
                await this.config.onAuthRequired(
                    this.config.type,
                    this.locator(),
                    this._needsAuth,
                    () => this.sendMessageWithOtp(),
                    (otp) => this.verifyOtp(otp),
                    async () => {
                        walletsLogger.info("Auth rejected", { authRejected: true });
                        this._needsAuth = false;
                        // We call onAuthRequired again so the needsAuth state is updated for the dev
                        if (this.config.onAuthRequired != null) {
                            await this.config.onAuthRequired(
                                this.config.type,
                                this.locator(),
                                this._needsAuth,
                                () => this.sendMessageWithOtp(),
                                (otp) => this.verifyOtp(otp),
                                () => this._authPromise?.reject(new AuthRejectedError())
                            );
                        }
                        reject(authPromise.retryableError ?? new AuthRejectedError());
                    }
                );
                // The callback finished without a correct code after a wrong one: nothing will retry.
                if (authPromise.retryableError != null) {
                    reject(authPromise.retryableError);
                }
            } catch (error) {
                walletsLogger.error("handleAuthRequired error", { error });
                reject(error as Error);
            }
        }

        try {
            await promise;
        } catch (error) {
            walletsLogger.error("handleAuthRequired promise error", { error });
            throw error;
        }
    }

    /**
     * Older signer frames answer every `request:sign` with a bare `response:sign`, so two in-flight
     * requests would both resolve with whichever signature comes back first. Until the frame behind a
     * connection proves it echoes our `requestId`, requests are queued per frame connection (which may
     * be shared by several signers); once it does, requests go out in parallel and each caller matches
     * on its own id. A reconnect starts the probing over.
     */
    protected requestSignature(data: SignerInputEvent<"sign">["data"]): Promise<SignerOutputEvent<"sign"> | undefined> {
        const connection = this.config.clientTEEConnection;
        if (connection == null || echoesRequestId(connection)) {
            return this.sendSignRequest(data);
        }
        const previous = lastSignRequestByConnection.get(connection) ?? Promise.resolve();
        const request = previous.then(
            () => this.sendSignRequest(data),
            () => this.sendSignRequest(data)
        );
        lastSignRequestByConnection.set(
            connection,
            request.catch(() => undefined)
        );
        return request;
    }

    private async sendSignRequest(
        data: SignerInputEvent<"sign">["data"]
    ): Promise<SignerOutputEvent<"sign"> | undefined> {
        const jwt = this.getJwtOrThrow();
        const connection = this.config.clientTEEConnection;
        const requestId = newSignRequestId();
        const correlated = connection != null && echoesRequestId(connection);
        walletsLogger.info("sign: sending request", { keyType: data.keyType, requestId });
        const startTime = Date.now();
        const res = await connection?.sendAction({
            event: "request:sign",
            responseEvent: "response:sign",
            data: {
                authData: {
                    jwt,
                    apiKey: this.config.crossmint.apiKey,
                },
                data,
                requestId,
            },
            options: {
                ...DEFAULT_EVENT_OPTIONS,
                // A bare response can only be ours while requests are still queued one at a time.
                condition: (response) =>
                    response.requestId === requestId || (!correlated && response.requestId == null),
            },
        });
        if (connection != null && res?.requestId != null) {
            echoGenerationByConnection.set(connection, connection.connectionGeneration);
        }
        walletsLogger.info("sign: response received", {
            status: res?.status,
            durationMs: Date.now() - startTime,
        });
        return res;
    }

    public async ensureAuthenticated(): Promise<void> {
        this.getJwtOrThrow();
        if (this.config.resetSignerFrame != null) {
            await this.config.resetSignerFrame();
        }
        await this.handleAuthRequired();
    }

    protected getJwtOrThrow() {
        const jwt = this.config.crossmint.jwt;
        if (jwt == null || jwt.trim() === "") {
            throw new SignerAuthenticationError(
                `${this.type} signer requires a valid Crossmint JWT. The user's session is missing or has expired: ` +
                    "re-authenticate the user and refresh the JWT before retrying.",
                JWT_REQUIRED_ERROR_CODE
            );
        }
        return jwt;
    }

    private getAuthDataOrThrow() {
        return { jwt: this.getJwtOrThrow(), apiKey: this.config.crossmint.apiKey };
    }

    private createAuthPromise(): {
        promise: Promise<void>;
        resolve: () => void;
        reject: (error: Error) => void;
    } {
        let resolvePromise!: () => void;
        let rejectPromise!: (error: Error) => void;

        const promise = new Promise<void>((resolve, reject) => {
            resolvePromise = resolve;
            rejectPromise = reject;
        });

        return { promise, resolve: resolvePromise, reject: rejectPromise };
    }

    private async sendMessageWithOtp() {
        try {
            await this.startOnboarding();
        } catch (error) {
            // The UI layer's send handlers swallow the thrown error and call `reject`, which would settle the
            // auth promise with a generic AuthRejectedError, so settle it with the auth failure first.
            if (error instanceof SignerAuthenticationError) {
                this._authPromise?.reject(error);
            }
            throw error;
        }
    }

    private async startOnboarding() {
        const authData = this.getAuthDataOrThrow();
        const handshakeParent = await this.getTEEConnection();
        const authId = this.getAuthId();
        walletsLogger.info("start-onboarding: sending request");
        const startTime = Date.now();
        const channel = this.config.type === "phone" ? this.config.channel : undefined;
        const response = await handshakeParent.sendAction({
            event: "request:start-onboarding",
            responseEvent: "response:start-onboarding",
            data: {
                authData,
                data: { authId, ...(channel != null ? { channel } : {}) },
            },
            options: DEFAULT_EVENT_OPTIONS,
        });
        const durationMs = Date.now() - startTime;
        this._onboardingConnectionGeneration = handshakeParent.connectionGeneration;
        walletsLogger.info("start-onboarding: response received", {
            status: response?.status,
            durationMs,
        });

        if (response?.status === "success" && response.signerStatus === "ready") {
            this._needsAuth = false;
            return;
        }

        if (response?.status === "error") {
            walletsLogger.error("start-onboarding: failed", { error: response.error, code: response.code });
            const errorMessage = response.error || "Failed to initiate OTP process.";
            if (isUnauthorizedResponse(errorMessage, response.code)) {
                throw new SignerAuthenticationError(errorMessage, response.code);
            }
            throw new OtpValidationError(errorMessage, response.code);
        }
    }

    protected getAuthId() {
        if (this.config.type === "email") {
            return this.config.email != null ? `email:${normalizeEmail(this.config.email)}` : this.config.locator;
        }
        return this.config.phone != null ? `phone:${this.config.phone}` : this.config.locator;
    }

    private async verifyOtp(encryptedOtp: string) {
        let response: SignerOutputEvent<"complete-onboarding">;
        try {
            const handshakeParent = await this.getTEEConnection();
            walletsLogger.info("complete-onboarding: sending request");
            const startTime = Date.now();
            response = await handshakeParent.sendAction({
                event: "request:complete-onboarding",
                responseEvent: "response:complete-onboarding",
                data: {
                    authData: this.getAuthDataOrThrow(),
                    data: {
                        onboardingAuthentication: { encryptedOtp },
                    },
                },
                options: DEFAULT_EVENT_OPTIONS,
            });
            walletsLogger.info("complete-onboarding: response received", {
                status: response?.status,
                durationMs: Date.now() - startTime,
            });
        } catch (err) {
            walletsLogger.error("complete-onboarding: error", { error: err });
            return await this.handleOnboardingVerificationFailure(err as Error);
        }

        if (response?.status === "success") {
            this._needsAuth = false;
            // We call onAuthRequired again so the needsAuth state is updated for the dev
            if (this.config.onAuthRequired != null) {
                await this.config.onAuthRequired(
                    this.config.type,
                    this.locator(),
                    this._needsAuth,
                    () => this.sendMessageWithOtp(),
                    (otp) => this.verifyOtp(otp),
                    () => this._authPromise?.reject(new AuthRejectedError())
                );
            }
            this._authPromise?.resolve();
            return;
        }

        walletsLogger.error("complete-onboarding: OTP validation failed", {
            status: response?.status,
            error: response?.status === "error" ? response.error : undefined,
            code: response?.status === "error" ? response.code : undefined,
        });
        const errorMessage =
            response?.status === "error"
                ? response.error || "Failed to validate encrypted OTP"
                : "Failed to validate encrypted OTP";
        const errorCode = response?.status === "error" ? response.code : undefined;
        return await this.handleOnboardingVerificationFailure(new OtpValidationError(errorMessage, errorCode));
    }

    private async handleOnboardingVerificationFailure(error: Error): Promise<void> {
        this._needsAuth = true;

        const connection = this.config.clientTEEConnection;
        const frameReloaded =
            this._onboardingConnectionGeneration != null &&
            connection != null &&
            connection.connectionGeneration !== this._onboardingConnectionGeneration;

        if (frameReloaded) {
            walletsLogger.warn("tee.signer.onboarding.reissued", {
                reason: "signer frame reloaded mid-onboarding, re-issuing OTP",
                onboardingGeneration: this._onboardingConnectionGeneration,
                currentGeneration: connection?.connectionGeneration,
            });
            try {
                await this.sendMessageWithOtp();
            } catch (reissueError) {
                this._authPromise?.reject(reissueError as Error);
                throw reissueError;
            }
            if (!this._needsAuth) {
                // The re-issued onboarding came back ready, so no new code was sent and the signer is
                // already authenticated. Resolve instead of telling the user a fresh code is coming.
                this._authPromise?.resolve();
                return;
            }
            throw new OnboardingSessionExpiredError();
        }

        const retryable = error instanceof OtpValidationError && !isUnauthorizedResponse(error.message, error.code);
        if (retryable && this._authPromise != null) {
            this._authPromise.retryableError = error;
        } else {
            this._authPromise?.reject(error);
        }
        throw error;
    }

    /**
     * Export the private key for this signer
     * @throws {Error} If signer is not authenticated
     */
    async _exportPrivateKey(
        exportTEEConnection: ExportSignerTEEConnection,
        onExport?: () => void | Promise<void>
    ): Promise<void> {
        // Use ensureAuthenticated (not handleAuthRequired) so export resets the signer frame on iOS
        // just like signing does, rather than authenticating against a possibly stale ephemeral frame.
        await this.ensureAuthenticated();
        const jwt = this.getJwtOrThrow();

        const { scheme, encoding } = this.getChainKeyParams();

        if (onExport != null) {
            const listenerId = exportTEEConnection.on("event:key-exported", (data) => {
                exportTEEConnection.off(listenerId);
                if (data.status !== "success") return;
                Promise.resolve()
                    .then(() => onExport())
                    .catch(() => {
                        console.error("[NCS Signer] onExport callback error");
                    });
            });
        }

        const response = await exportTEEConnection.sendAction({
            event: "request:export-signer",
            responseEvent: "response:export-signer",
            data: {
                authData: {
                    jwt,
                    apiKey: this.config.crossmint.apiKey,
                },
                data: {
                    scheme,
                    encoding,
                    walletAddress: this.config.address,
                    authId: this.getAuthId(),
                },
            },
            options: DEFAULT_EVENT_OPTIONS,
        });

        if (response?.status === "error") {
            walletsLogger.error("export-signer: failed", {
                error: response.error,
                code: response.code,
            });
            throw new KeyExportError(response.error || "Failed to export private key", response.code);
        }
    }

    /**
     * Get the appropriate scheme and encoding based on the chain
     * Must be implemented by concrete classes
     */
    protected abstract getChainKeyParams(): {
        scheme: "secp256k1" | "ed25519";
        encoding: "base58" | "hex" | "strkey";
    };
}

export const DEFAULT_EVENT_OPTIONS = {
    timeoutMs: 30_000,
};

export const JWT_REQUIRED_ERROR_CODE = "jwt-required";

const UNAUTHORIZED_ERROR_CODES = new Set(["unauthorized", "unauthenticated"]);
const lastSignRequestByConnection = new WeakMap<object, Promise<unknown>>();
// Keyed by connection, valued with the handshake generation that proved the echo: a frame reload
// (same connection object, new handshake) may bring a frame that does not echo, so probe again.
const echoGenerationByConnection = new WeakMap<object, number>();

function echoesRequestId(connection: { connectionGeneration: number }): boolean {
    const provenGeneration = echoGenerationByConnection.get(connection);
    return provenGeneration != null && provenGeneration === connection.connectionGeneration;
}

function newSignRequestId(): string {
    if (typeof crypto !== "undefined" && crypto.randomUUID != null) {
        return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// The signer frame reports a rejected JWT as a bare `HTTP 401: <statusText>` (statusText is empty in React Native).
function isUnauthorizedResponse(errorMessage: string, code: string | undefined): boolean {
    if (code != null && UNAUTHORIZED_ERROR_CODES.has(code.toLowerCase())) {
        return true;
    }
    return /\bHTTP 401\b/.test(errorMessage);
}
