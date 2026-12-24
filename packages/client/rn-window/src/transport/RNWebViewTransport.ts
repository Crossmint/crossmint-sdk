import "../polyfills";
import type { z } from "zod";
import type { WebViewMessageEvent } from "react-native-webview";
import type { WebViewInstance } from "../rn-webview/WebViewInstance";
import type { EventMap, SimpleMessageEvent, Transport } from "@crossmint/client-sdk-window";
import { generateRandomString } from "@crossmint/client-sdk-window";
import type { RefObject } from "react";

export class RNWebViewTransport<OutgoingEvents extends EventMap = EventMap> implements Transport<OutgoingEvents> {
    private listeners = new Map<string, (event: SimpleMessageEvent) => void>();
    private isWebView: boolean;
    private globalListenerAttached = false;
    private readonly targetOrigin?: string;

    /**
     * @param targetOrigin When set, a message injected into the WebView is delivered only while the page's
     * `window.location.origin` equals it. Must be an http or https origin as the page reports it.
     */
    constructor(
        private webviewRef?: RefObject<WebViewInstance | null>,
        targetOrigin?: string
    ) {
        this.isWebView = typeof (window as any).ReactNativeWebView !== "undefined";
        if (targetOrigin !== undefined) {
            assertPageOrigin(targetOrigin);
            this.targetOrigin = targetOrigin;
        }
    }

    private handleGlobalMessage = (event: MessageEvent) => {
        // Hosts deliver messages as synthetic events (null source); a frame or popup carries its own window.
        if (event.source != null && event.source !== window) {
            return;
        }
        const eventName = event.data?.event;
        if (eventName) {
            console.info(`[RNTransport WebView] received: ${String(eventName)}`);
        }
        this.dispatchToListeners({
            type: "message",
            data: event.data,
        });
    };

    private dispatchToListeners(event: SimpleMessageEvent) {
        for (const listener of this.listeners.values()) {
            try {
                listener(event);
            } catch (e) {
                console.error(`[RNTransport ${this.isWebView ? "WebView" : "RN"}] Error in listener:`, e);
            }
        }
    }

    send<K extends keyof OutgoingEvents>(message: { event: K; data: z.infer<OutgoingEvents[K]> }): void {
        if (this.isWebView) {
            if ((window as any).ReactNativeWebView?.postMessage) {
                (window as any).ReactNativeWebView.postMessage(JSON.stringify(message));
            } else {
                console.error("[RNTransport WebView] ReactNativeWebView.postMessage not available");
            }
        } else {
            if (this.webviewRef?.current?.injectJavaScript) {
                const messageStr = JSON.stringify(message);
                // The way to send message to RN is to inject a script into the WebView
                const script = `
                    (function() {
                        if (window.onMessageFromRN) {
                            window.onMessageFromRN(${JSON.stringify(messageStr)});
                        } else {
                            console.error("[RN] onMessageFromRN not found");
                        }
                        true;
                    })()
                `;
                // The script runs in whatever page the WebView shows when it executes, so the origin check
                // must run inside it: a check in React Native can pass before the page navigates away.
                this.webviewRef.current.injectJavaScript(
                    this.targetOrigin === undefined
                        ? script
                        : `if (window.location.origin === ${JSON.stringify(this.targetOrigin)}) {${script}}`
                );
            } else {
                console.warn("[RNTransport RN] WebView ref not available for injection");
            }
        }
    }

    addMessageListener(listener: (event: SimpleMessageEvent) => void): string {
        const id = generateRandomString();
        this.listeners.set(id, listener);

        if (this.isWebView && !this.globalListenerAttached) {
            window.addEventListener("message", this.handleGlobalMessage);
            this.globalListenerAttached = true;
        }

        return id;
    }

    removeMessageListener(id: string): void {
        const listener = this.listeners.get(id);
        if (listener != null) {
            this.listeners.delete(id);
        }

        if (this.isWebView && this.globalListenerAttached && this.listeners.size === 0) {
            window.removeEventListener("message", this.handleGlobalMessage);
            this.globalListenerAttached = false;
        }
    }

    public handleMessage = (event: WebViewMessageEvent) => {
        if (!this.isWebView) {
            try {
                const data = event.nativeEvent.data;

                // Handle plain string messages like "frame-ready"
                if (data === "frame-ready") {
                    // Frame is ready, no need to parse as JSON
                    return;
                }

                const parsedData = JSON.parse(data);
                const eventName = parsedData?.event;
                if (eventName) {
                    console.info(`[RNTransport RN] received from WebView: ${String(eventName)}`);
                }
                this.dispatchToListeners({
                    type: "message",
                    data: parsedData,
                });
            } catch (error) {
                console.error(
                    "[RNTransport RN] Error parsing/handling WebView message:",
                    error instanceof Error ? error.message : String(error),
                    "Raw data:",
                    event.nativeEvent.data
                );
            }
        }
    };

    /**
     * Reloads the WebView. Only available when running in React Native (not inside the WebView).
     */
    public reload(): void {
        if (this.isWebView) {
            return;
        }

        if (this.webviewRef?.current?.reload) {
            this.webviewRef.current.reload();
        } else {
            console.error("[RNTransport RN] WebView ref not available for reload");
        }
    }
}

// React Native's URL polyfill does not implement `origin` on every version, so match the serialized origin.
// `window.location.origin` is lower case and omits the default port; any other spelling would never match.
// It keeps the trailing dot of a fully qualified host name (`https://example.com.`), so the pattern allows one.
const PAGE_ORIGIN_PATTERN = /^(https?):\/\/(?:[a-z0-9-]+(?:\.[a-z0-9-]+)*\.?|\[[0-9a-f:.]+\])(?::([1-9]\d{0,4}))?$/;
const DEFAULT_PORT_BY_SCHEME: Record<string, string> = { http: "80", https: "443" };

function assertPageOrigin(origin: string): void {
    const match = PAGE_ORIGIN_PATTERN.exec(origin);
    const scheme = match?.[1];
    const port = match?.[2];
    const valid =
        scheme !== undefined &&
        (port === undefined || (Number(port) <= 65535 && port !== DEFAULT_PORT_BY_SCHEME[scheme]));
    if (!valid) {
        throw new Error(
            `[RNWebViewTransport] targetOrigin must be an http or https origin as window.location.origin reports it ` +
                `(lower case, no path, no default port), for example "https://www.crossmint.com". Received: ${JSON.stringify(origin)}`
        );
    }
}
