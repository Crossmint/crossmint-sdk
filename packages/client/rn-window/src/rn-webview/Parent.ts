import type { EventMap, EventEmitterWithHandshakeOptions, SendActionArgs } from "@crossmint/client-sdk-window";
import { HandshakeParent } from "@crossmint/client-sdk-window";
import type { RefObject } from "react";
import type { WebViewMessageEvent } from "react-native-webview";
import type { WebViewInstance } from "./WebViewInstance";
import type { z } from "zod";
import { RNWebViewTransport } from "../transport/RNWebViewTransport";

/**
 * Recovery options for handling fatal errors in WebView operations.
 * When enabled, WebViewParent will automatically reload the WebView and retry operations
 * when specific error codes are encountered. The retry uses the original timeout unchanged.
 */
export interface RecoveryOptions {
    /**
     * Array of error codes that should trigger WebView reload and retry.
     * Example: ["indexeddb-fatal"]
     */
    recoverableErrorCodes: string[];
    /**
     * Outgoing event names that, on a timeout or recoverable error, should reload and re-handshake the
     * WebView (advancing connectionGeneration so the caller can detect the reload) but NOT replay the
     * request. Use for requests that depend on frame-side session state and would be guaranteed to fail
     * on a freshly reloaded frame, e.g. completing onboarding. Replaying those just wastes a round-trip
     * before the caller's own recovery runs.
     */
    reloadWithoutRetryEvents?: string[];
}

export interface WebViewParentOptions<IncomingEvents extends EventMap, OutgoingEvents extends EventMap>
    extends EventEmitterWithHandshakeOptions<IncomingEvents, OutgoingEvents> {
    /**
     * Optional recovery configuration for automatic WebView reload and retry on fatal errors.
     * When not provided, no automatic recovery is performed (backward compatible).
     */
    recovery?: RecoveryOptions;
    /**
     * Mounts the WebView and resolves once it exists. When set, a request made before the WebView is mounted
     * mounts it and completes the handshake first, so the owner can create the WebView on first use.
     */
    mountWebView?: () => Promise<void>;
    /**
     * The origin of the page that may receive this parent's messages, in the form `window.location.origin` reports:
     * `http` or `https`, lower case, no path, no default port. When set, each message injected into the WebView is
     * delivered only while the page is on that origin, and the constructor throws for a value in any other form.
     * It filters messages sent to the page only; messages from the page are not checked against it. When not set,
     * a message reaches whatever page the WebView shows.
     */
    targetOrigin?: string;
}

export class WebViewParent<IncomingEvents extends EventMap, OutgoingEvents extends EventMap> extends HandshakeParent<
    IncomingEvents,
    OutgoingEvents
> {
    protected transport: RNWebViewTransport<OutgoingEvents>;
    private recoveryOptions?: RecoveryOptions;
    private mountWebView?: () => Promise<void>;
    private _reconnectFlight?: Promise<void>;

    /**
     * @param webviewRef A React ref to the WebView component
     * @param options Optional EventEmitter, handshake, and recovery options
     */
    constructor(
        private readonly webviewRef: RefObject<WebViewInstance | null>,
        options?: WebViewParentOptions<IncomingEvents, OutgoingEvents>
    ) {
        const transport = new RNWebViewTransport<OutgoingEvents>(webviewRef, options?.targetOrigin);
        super(transport, options);
        this.transport = transport;
        this.recoveryOptions = options?.recovery;
        this.mountWebView = options?.mountWebView;
    }

    /**
     * Should be passed to the React Native WebView's onMessage prop to forward events into the transport
     */
    public handleMessage = (event: WebViewMessageEvent): void => {
        if (this.transport instanceof RNWebViewTransport) {
            this.transport.handleMessage(event);
        } else {
            console.error("[WebViewParent] Transport is not an instance of RNWebViewTransport");
        }
    };

    /**
     * Reloads the WebView and re-establishes handshake.
     * Uses single-flight pattern to prevent concurrent reloads.
     */
    private async reloadAndHandshake(): Promise<void> {
        if (this._reconnectFlight == null) {
            this._reconnectFlight = (async () => {
                try {
                    console.info("[WebViewParent] Reloading WebView and re-establishing handshake");
                    this.isConnected = false;
                    this.transport.reload();
                    await this.handshakeWithChild();
                    console.info("[WebViewParent] WebView reload and handshake completed");
                } finally {
                    this._reconnectFlight = undefined;
                }
            })();
        }
        return await this._reconnectFlight;
    }

    private async ensureWebViewMounted(): Promise<void> {
        if (this.webviewRef.current != null || this.mountWebView == null) {
            return;
        }
        await this.mountWebView();
        // A request sent before the page answers the handshake waits out its whole timeout.
        await this.handshakeWithChild();
    }

    /**
     * Checks if a response is an error response with a recoverable error code.
     */
    private isRecoverableError(response: unknown): response is { status: "error"; code: string } {
        if (this.recoveryOptions == null) {
            return false;
        }

        const r = response as any;
        const code = r?.code;
        return (
            r?.status === "error" &&
            typeof code === "string" &&
            this.recoveryOptions.recoverableErrorCodes.includes(code)
        );
    }

    /**
     * Checks if an error from sendAction is a timeout rejection.
     * EventEmitter.sendAction rejects with a plain string starting with "Timed out" or "Max retries".
     */
    private isTimeoutError(error: unknown): boolean {
        if (this.recoveryOptions == null) {
            return false;
        }
        return typeof error === "string" && (error.startsWith("Timed out") || error.startsWith("Max retries"));
    }

    /**
     * Override sendAction to add automatic recovery for fatal errors and timeouts.
     * When a recoverable error or timeout is detected, reloads WebView and retries once
     * with the original timeout.
     */
    public override async sendAction<K extends keyof OutgoingEvents, R extends keyof IncomingEvents>(
        args: SendActionArgs<IncomingEvents, OutgoingEvents, K, R>
    ): Promise<z.infer<IncomingEvents[R]>> {
        await this.ensureWebViewMounted();

        const reloadWithoutRetry =
            this.recoveryOptions?.reloadWithoutRetryEvents?.includes(String(args.event)) ?? false;

        let response: z.infer<IncomingEvents[R]>;
        try {
            response = await super.sendAction(args);
        } catch (error) {
            if (this.isTimeoutError(error)) {
                await this.reloadAndHandshake();
                if (reloadWithoutRetry) {
                    // The frame is recovered (generation advanced) so the caller can detect the reload,
                    // but replaying this request would just fail again. Surface the timeout instead.
                    console.info("[WebViewParent] Timeout detected, reloaded WebView without retrying");
                    throw error;
                }
                console.info("[WebViewParent] Timeout detected, reloading WebView and retrying");
                return await super.sendAction(args);
            }
            throw error;
        }

        if (this.isRecoverableError(response)) {
            await this.reloadAndHandshake();
            if (reloadWithoutRetry) {
                console.info(`[WebViewParent] Recoverable error (code: ${response.code}), reloaded without retrying`);
                return response;
            }
            console.info(`[WebViewParent] Recoverable error (code: ${response.code}), reloading and retrying`);
            return await super.sendAction(args);
        }

        return response;
    }
}
