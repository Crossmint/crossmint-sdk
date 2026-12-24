import { type ReactNode, useCallback, useRef, useMemo, useEffect, useState, useContext, type RefObject } from "react";
import { Platform, View } from "react-native";
import type { WebViewMessageEvent } from "react-native-webview";

import { RNWebView, WebViewParent, type WebViewInstance } from "@crossmint/client-sdk-rn-window";
import {
    environmentUrlConfig,
    signerInboundEvents,
    signerOutboundEvents,
    SignerErrorCode,
} from "@crossmint/client-signers";
import { validateAPIKey, type UIConfig } from "@crossmint/common-sdk-base";
import {
    CrossmintWalletBaseProvider,
    CrossmintWalletBaseContext,
    type UIRenderProps,
    type CreateOnLogin,
    useCrossmint,
} from "@crossmint/client-sdk-react-base";
import {
    type DeviceSignerBiometricOptions,
    type DeviceSignerKeyStorage,
    recoveryMethodsFromCreateArgs,
} from "@crossmint/wallets-sdk";
import { createDeviceSignerKeyStorage } from "@/native/createDeviceSignerKeyStorage";
import { includesPasskeySigner } from "@/utils/passkey-signers";
import { type NativePasskeyConfig, createNativePasskeyProvider } from "@/native/passkey/createNativePasskeyProvider";

import { EmailSignersDialog } from "@/components/signers/EmailSignersDialog";
import { PhoneSignersDialog } from "@/components/signers/PhoneSignersDialog";
import { useLogger } from "@crossmint/client-sdk-react-base";
import { LoggerContext } from "./CrossmintProvider";

export interface CrossmintWalletProviderProps {
    /** Wallet configuration for automatic creation on user login. Defines the chain and signer type for the wallet. */
    createOnLogin?: CreateOnLogin;
    /** Optional appearance configuration for styling built-in UI components. */
    appearance?: UIConfig;
    /** When true (default), built-in OTP signer UI prompts are shown during signing flows. When false, signing flows must be handled manually via the useWalletOtpSigner hook. */
    showOtpSignerPrompt?: boolean;
    /** Optional lifecycle callbacks invoked during wallet creation and transaction signing. */
    callbacks?: {
        /** Called when a wallet creation flow begins. */
        onWalletCreationStart?: () => Promise<void>;
        /** Called when a transaction signing flow begins. */
        onTransactionStart?: () => Promise<void>;
    };
    /**
     * Storage implementation for device signer keys. Defaults to `NativeDeviceSignerKeyStorage`
     * (Secure Enclave on iOS, Android Keystore on Android). Override for testing or custom storage.
     */
    deviceSignerKeyStorage?: DeviceSignerKeyStorage;
    /**
     * Biometric protection for device signer keys created on this device (Face ID / Touch ID on iOS, strong
     * biometrics on Android). `"always"` asks on every signature, `"session"` once per `biometricExpirationTime`
     * seconds (a whole number from 1 to 300). Default: `{ biometricPolicy: "none" }`. A key keeps the policy it was created with. Needs a
     * development build: Expo Go's software keys cannot require biometrics, so any other policy throws there. Ignored
     * when a custom `deviceSignerKeyStorage` has no `setBiometricOptions` method.
     */
    deviceSigner?: DeviceSignerBiometricOptions;
    /**
     * Enables passkey signers through the platform passkey APIs, on every chain: the relying party (`rpId`) and
     * `Passkey` from the `react-native-passkey` package. Requires an app associated with `rpId` (iOS
     * `webcredentials:` associated domain, Android Digital Asset Links) and a development build (Expo Go cannot run
     * native modules). Without it, passkey signers are rejected.
     */
    passkeys?: NativePasskeyConfig;
    /** @internal */
    children: ReactNode;
}

type BiometricOptionsSetter = { setBiometricOptions(options: DeviceSignerBiometricOptions): void };

const MAX_HANDSHAKE_RETRIES = 2;

type PageLoadState = "not-started" | "loading" | "loaded" | "failed";

// These all configure the non-custodial (TEE) signer webview, not the device signer. "deviceStorage"
// is the signer frame's own in-frame key storage; on iOS that webview storage isn't reliable across
// launches, so we keep the key in memory and reload the frame before each signature.
const USES_EPHEMERAL_SIGNER_STORAGE = Platform.OS === "ios";
const DEVICE_STORAGE_QUERY_PARAM = "deviceStorage";
const DEVICE_STORAGE_MEMORY = "memory";

const PASSKEY_RN_ERROR =
    "Passkey signers in React Native need the `passkeys` prop on CrossmintWalletProvider: `passkeys={{ rpId, passkey: Passkey }}`, with `Passkey` from the `react-native-passkey` package. Otherwise use a different signer type such as 'device' or 'external-wallet'.";

function hasPasskeySigner(config?: CreateOnLogin): boolean {
    if (config == null) {
        return false;
    }
    return includesPasskeySigner(recoveryMethodsFromCreateArgs(config)) || includesPasskeySigner(config.signers);
}

/**
 * Wraps children and overrides the wallet context to reject passkey operations.
 * This sits between CrossmintWalletBaseProvider (which sets the context) and
 * the app's children (which consume it via useWallet).
 */
function PasskeyGuard({ children }: { children: ReactNode }) {
    const baseContext = useContext(CrossmintWalletBaseContext);

    const guardedCreateWallet: typeof baseContext.createWallet = useCallback(
        async (args) => {
            if (includesPasskeySigner(recoveryMethodsFromCreateArgs(args)) || includesPasskeySigner(args.signers)) {
                throw new Error(PASSKEY_RN_ERROR);
            }
            return baseContext.createWallet(args);
        },
        [baseContext.createWallet]
    );

    const guardedCreatePasskeySigner: typeof baseContext.createPasskeySigner = useCallback(async (_passkeyName) => {
        throw new Error(PASSKEY_RN_ERROR);
    }, []);

    const guardedContext = useMemo(
        () => ({
            ...baseContext,
            createWallet: guardedCreateWallet,
            createPasskeySigner: guardedCreatePasskeySigner,
        }),
        [baseContext, guardedCreateWallet, guardedCreatePasskeySigner]
    );

    return <CrossmintWalletBaseContext.Provider value={guardedContext}>{children}</CrossmintWalletBaseContext.Provider>;
}

function CrossmintWalletProviderInternal({
    children,
    createOnLogin,
    appearance,
    showOtpSignerPrompt = true,
    callbacks,
    deviceSignerKeyStorage: deviceSignerKeyStorageProp,
    deviceSigner,
    passkeys,
}: CrossmintWalletProviderProps) {
    // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally captures the initial value once to stabilize the reference; policy changes go through setBiometricOptions below
    const deviceSignerKeyStorage = useMemo(
        () => deviceSignerKeyStorageProp ?? createDeviceSignerKeyStorage(deviceSigner), // eslint-disable-line react-hooks/exhaustive-deps
        []
    );
    const biometricPolicy = deviceSigner?.biometricPolicy;
    const biometricExpirationTime = deviceSigner?.biometricExpirationTime;
    // biome-ignore lint/correctness/useExhaustiveDependencies: depend on the policy values, not on every new `deviceSigner` object literal
    useEffect(() => {
        // Without `deviceSigner`, keep the storage's own policy (a custom storage may set one).
        if (deviceSigner != null) {
            (deviceSignerKeyStorage as Partial<BiometricOptionsSetter>).setBiometricOptions?.(deviceSigner);
        }
    }, [deviceSignerKeyStorage, biometricPolicy, biometricExpirationTime]);
    const passkeyRpId = passkeys?.rpId;
    const passkeyRpName = passkeys?.rpName;
    const passkeyModule = passkeys?.passkey;
    const passkeyProvider = useMemo(
        () =>
            passkeyRpId != null && passkeyModule != null
                ? createNativePasskeyProvider({ rpId: passkeyRpId, rpName: passkeyRpName, passkey: passkeyModule })
                : undefined,
        [passkeyRpId, passkeyRpName, passkeyModule]
    );
    const { crossmint } = useCrossmint("CrossmintWalletProvider must be used within CrossmintProvider");
    const logger = useLogger(LoggerContext);
    const { apiKey, appId } = crossmint;

    const parsedAPIKey = useMemo(() => {
        const result = validateAPIKey(apiKey);
        if (!result.isValid) {
            throw new Error("Invalid API key");
        }
        return result;
    }, [apiKey]);

    const frameUrl = useMemo(() => {
        const baseUrl = environmentUrlConfig[parsedAPIKey.environment];
        if (USES_EPHEMERAL_SIGNER_STORAGE) {
            const url = new URL(baseUrl);
            url.searchParams.set(DEVICE_STORAGE_QUERY_PARAM, DEVICE_STORAGE_MEMORY);
            return url.toString();
        }
        return baseUrl;
    }, [parsedAPIKey.environment]);

    const webviewRef = useRef<WebViewInstance>(null);
    const webViewParentRef = useRef<WebViewParent<typeof signerOutboundEvents, typeof signerInboundEvents> | null>(
        null
    );
    const initializeWebViewRef = useRef<() => Promise<void>>(async () => undefined);
    if (webViewParentRef.current == null) {
        webViewParentRef.current = new WebViewParent(webviewRef as RefObject<WebViewInstance>, {
            incomingEvents: signerOutboundEvents,
            outgoingEvents: signerInboundEvents,
            handshakeOptions: {
                timeoutMs: 30_000,
                intervalMs: 100,
            },
            recovery: {
                recoverableErrorCodes: [SignerErrorCode.IndexedDbFatal],
                // complete-onboarding depends on the frame's in-memory onboarding session. If it
                // times out because the frame was killed, retrying against the reloaded frame is
                // guaranteed to fail; reload to advance the generation, then let the signer's own
                // recovery re-issue a fresh OTP instead of wasting a retry.
                reloadWithoutRetryEvents: ["request:complete-onboarding"],
            },
            // A wallet can reach an email or phone signer its create args did not declare, e.g. one the API
            // returns or one added later with addSigner, so the first request mounts the WebView.
            mountWebView: () => initializeWebViewRef.current(),
        });
    }

    const [needsWebView, setNeedsWebView] = useState<boolean>(false);
    const handshakeTriggeredRef = useRef<boolean>(false);
    const handshakeInProgressRef = useRef<boolean>(false);
    const handshakeGenerationRef = useRef<number>(0);
    const handshakeStartTimeRef = useRef<number>(0);
    const handshakeRetryCountRef = useRef<number>(0);
    const pageLoadStateRef = useRef<PageLoadState>("not-started");

    const secureGlobals = useMemo(() => {
        if (appId != null) {
            return { crossmintAppId: appId };
        }
        return {};
    }, [appId]);

    const performHandshake = useCallback(
        async (trigger: "frame-ready" | "onLoadEnd" | "eager") => {
            if (webViewParentRef.current != null) {
                const parent = webViewParentRef.current;

                // Prevent concurrent or duplicate handshakes
                if (handshakeInProgressRef.current) {
                    logger.info("react-native.wallet.webview.handshake.skip.in-progress", {
                        trigger,
                        generation: handshakeGenerationRef.current,
                    });
                    return;
                }
                if (handshakeTriggeredRef.current && parent.isConnected) {
                    logger.info("react-native.wallet.webview.handshake.skip.already-connected", {
                        trigger,
                        generation: handshakeGenerationRef.current,
                    });
                    return;
                }

                handshakeInProgressRef.current = true;
                const handshakeStartTime = Date.now();
                handshakeStartTimeRef.current = handshakeStartTime;
                const generation = handshakeGenerationRef.current;
                try {
                    logger.info("react-native.wallet.webview.handshake.start", {
                        trigger,
                        generation,
                        platform: Platform.OS,
                    });
                    handshakeTriggeredRef.current = true;
                    parent.isConnected = false;
                    await parent.handshakeWithChild();
                    const durationMs = Date.now() - handshakeStartTime;
                    handshakeRetryCountRef.current = 0;
                    logger.info("react-native.wallet.webview.handshake.success", {
                        trigger,
                        generation,
                        durationMs,
                    });
                } catch (e) {
                    const durationMs = Date.now() - handshakeStartTime;
                    const errorMessage = e instanceof Error ? e.message : String(e);
                    const isTimeout = errorMessage.startsWith("Timed out") || errorMessage.startsWith("Max retries");

                    if (isTimeout && handshakeRetryCountRef.current < MAX_HANDSHAKE_RETRIES) {
                        handshakeRetryCountRef.current++;
                        const retryAttempt = handshakeRetryCountRef.current;

                        logger.info("react-native.wallet.webview.handshake.retry", {
                            trigger,
                            generation,
                            durationMs,
                            retryAttempt,
                            maxRetries: MAX_HANDSHAKE_RETRIES,
                            error: errorMessage,
                            pageLoadState: pageLoadStateRef.current,
                        });

                        // Increment generation so stale attempts don't interfere
                        handshakeGenerationRef.current++;
                        handshakeTriggeredRef.current = false;
                        handshakeInProgressRef.current = false;
                        if (webViewParentRef.current != null) {
                            webViewParentRef.current.isConnected = false;
                        }
                        webviewRef.current?.reload();
                        performHandshake("eager");
                        return;
                    }

                    handshakeRetryCountRef.current = 0;
                    if (generation === handshakeGenerationRef.current) {
                        handshakeTriggeredRef.current = false;
                    }
                    logger.error("react-native.wallet.webview.handshake.error", {
                        trigger,
                        generation,
                        durationMs,
                        error: errorMessage,
                        retriesExhausted: isTimeout,
                        pageLoadState: pageLoadStateRef.current,
                    });
                    console.error("[CrossmintWalletProvider] Handshake error:", e, {
                        pageLoadState: pageLoadStateRef.current,
                    });
                } finally {
                    if (generation === handshakeGenerationRef.current) {
                        handshakeInProgressRef.current = false;
                    }
                }
            } else {
                logger.warn("react-native.wallet.webview.handshake.skip", {
                    trigger,
                    reason: "parent not initialized",
                });
            }
        },
        [logger]
    );

    useEffect(() => {
        if (needsWebView && webviewRef.current != null && !handshakeTriggeredRef.current) {
            // Start handshake immediately — don't wait for onLoadEnd or frame-ready.
            // The parent polls handshakeRequest every 100ms for 30s, so by the time
            // the child finishes init and calls handshakeWithParent(), the request
            // will arrive within 100ms. This eliminates the 15-23s gap on slow
            // devices where onLoadEnd fires long after the child is ready.
            performHandshake("eager");
        }
    }, [needsWebView, performHandshake]);

    const onWebViewLoad = useCallback(async () => {
        // onLoadEnd is a fallback — eager handshake should have started already.
        // This still triggers in case the eager start couldn't run (e.g. ref timing).
        logger.info("react-native.wallet.webview.onLoadEnd", {
            handshakeInProgress: handshakeInProgressRef.current,
            isConnected: webViewParentRef.current?.isConnected ?? false,
            generation: handshakeGenerationRef.current,
            pageLoadState: pageLoadStateRef.current,
        });
        await performHandshake("onLoadEnd");
    }, [logger, performHandshake]);

    const resetSignerFrame = useCallback(async () => {
        const parent = webViewParentRef.current;
        if (webviewRef.current == null || parent == null) {
            logger.warn("react-native.wallet.webview.reset.skip", { reason: "webview not ready" });
            return;
        }

        logger.info("react-native.wallet.webview.reset.start", { generation: handshakeGenerationRef.current });

        handshakeGenerationRef.current++;
        handshakeTriggeredRef.current = false;
        handshakeInProgressRef.current = false;
        handshakeRetryCountRef.current = 0;
        parent.isConnected = false;

        webviewRef.current.reload();
        performHandshake("eager");

        const startTime = Date.now();
        const timeoutMs = 30_000;
        while (!parent.isConnected && Date.now() - startTime < timeoutMs) {
            await new Promise((resolve) => setTimeout(resolve, 50));
        }

        if (!parent.isConnected) {
            logger.error("react-native.wallet.webview.reset.timeout", {
                durationMs: Date.now() - startTime,
                pageLoadState: pageLoadStateRef.current,
            });
            throw new Error("Timed out reloading the signer frame");
        }

        logger.info("react-native.wallet.webview.reset.complete", {
            durationMs: Date.now() - startTime,
            generation: handshakeGenerationRef.current,
        });
    }, [logger, performHandshake]);

    const handleMessage = useCallback(
        (event: WebViewMessageEvent) => {
            const parent = webViewParentRef.current;
            if (parent == null) {
                return;
            }

            const rawData = event.nativeEvent.data;

            // Handle "frame-ready" signal from child — child is ready to handshake.
            // With eager handshake, the parent is already polling, so the handshake
            // should already be in progress or complete. Log for diagnostics.
            if (rawData === "frame-ready") {
                logger.info("react-native.wallet.webview.frame-ready.received", {
                    handshakeInProgress: handshakeInProgressRef.current,
                    isConnected: webViewParentRef.current?.isConnected ?? false,
                    generation: handshakeGenerationRef.current,
                    msSinceHandshakeStart:
                        handshakeStartTimeRef.current > 0 ? Date.now() - handshakeStartTimeRef.current : null,
                });
                performHandshake("frame-ready");
                return;
            }

            try {
                const messageData = JSON.parse(rawData);
                if (messageData && typeof messageData.type === "string" && messageData.type.startsWith("console.")) {
                    const consoleMethod = messageData.type.split(".")[1];
                    const args = (messageData.data || []).map((argStr: string) => {
                        try {
                            if (
                                argStr === "[Function]" ||
                                argStr === "[Circular Reference]" ||
                                argStr === "[Unserializable Object]"
                            ) {
                                return argStr;
                            }
                            return JSON.parse(argStr);
                        } catch {
                            return argStr;
                        }
                    });

                    const logMessage = `react-native.wallet.webview.console.${consoleMethod}`;
                    const logContext = { webview_args: args };

                    switch (consoleMethod) {
                        case "log":
                            logger.info(logMessage, logContext);
                            break;
                        case "error":
                            logger.error(logMessage, logContext);
                            break;
                        case "warn":
                            logger.warn(logMessage, logContext);
                            break;
                        case "info":
                            logger.info(logMessage, logContext);
                            break;
                        case "debug":
                            logger.debug(logMessage, logContext);
                            break;
                        default:
                            logger.info(`react-native.wallet.webview.console.unknown`, {
                                webview_method: consoleMethod,
                                webview_args: args,
                            });
                    }
                    return;
                }
            } catch {}

            parent.handleMessage(event);
        },
        [logger, performHandshake]
    );

    const getClientTEEConnection = () => {
        if (webViewParentRef.current == null) {
            throw new Error("WebView not ready or handshake incomplete");
        }
        return webViewParentRef.current;
    };

    const renderNativeUI = ({ emailSignerProps, phoneSignerProps }: UIRenderProps) => {
        if (!showOtpSignerPrompt) {
            return null;
        }
        return (
            <>
                <EmailSignersDialog {...emailSignerProps} />
                <PhoneSignersDialog {...phoneSignerProps} />
            </>
        );
    };

    const initializeWebView = async () => {
        logger.info("react-native.wallet.webview.init.start");
        setNeedsWebView(true);

        let attempts = 0;
        const maxAttempts = 100; // 5 seconds total with 50ms intervals

        while (webviewRef.current == null && attempts < maxAttempts) {
            await new Promise((resolve) => setTimeout(resolve, 50));
            attempts++;
        }

        if (webviewRef.current == null) {
            logger.error("react-native.wallet.webview.init.timeout", {
                attempts,
            });
            throw new Error("WebView not ready or handshake incomplete");
        }

        logger.info("react-native.wallet.webview.init.success", { attempts });
    };
    initializeWebViewRef.current = initializeWebView;

    useEffect(() => {
        if (passkeyProvider == null && hasPasskeySigner(createOnLogin)) {
            throw new Error(PASSKEY_RN_ERROR);
        }
    }, [createOnLogin, passkeyProvider]);

    return (
        <CrossmintWalletBaseProvider
            createOnLogin={createOnLogin}
            appearance={appearance}
            showOtpSignerPrompt={showOtpSignerPrompt}
            initializeWebView={initializeWebView}
            callbacks={callbacks}
            renderUI={renderNativeUI}
            clientTEEConnection={getClientTEEConnection}
            resetSignerFrame={USES_EPHEMERAL_SIGNER_STORAGE ? resetSignerFrame : undefined}
            deviceSignerKeyStorage={deviceSignerKeyStorage}
            passkeyProvider={passkeyProvider}
        >
            {passkeyProvider != null ? children : <PasskeyGuard>{children}</PasskeyGuard>}

            {needsWebView && (
                <View
                    style={{
                        position: "absolute",
                        width: 1,
                        height: 1,
                        opacity: 0,
                        pointerEvents: "none",
                    }}
                >
                    <RNWebView
                        ref={webviewRef}
                        source={{ uri: frameUrl }}
                        globals={secureGlobals}
                        onLoadStart={() => {
                            pageLoadStateRef.current = "loading";
                            logger.info("react-native.wallet.webview.onLoadStart", {
                                generation: handshakeGenerationRef.current,
                            });
                        }}
                        onLoad={() => {
                            if (pageLoadStateRef.current !== "failed") {
                                pageLoadStateRef.current = "loaded";
                            }
                        }}
                        onLoadEnd={onWebViewLoad}
                        onMessage={handleMessage}
                        onError={(syntheticEvent) => {
                            pageLoadStateRef.current = "failed";
                            const { code, description, domain } = syntheticEvent.nativeEvent;
                            logger.error("react-native.wallet.webview.onError", {
                                generation: handshakeGenerationRef.current,
                                code,
                                description,
                                domain,
                            });
                            console.error("[CrossmintWalletProvider] WebView error:", syntheticEvent.nativeEvent);
                        }}
                        onHttpError={(syntheticEvent) => {
                            pageLoadStateRef.current = "failed";
                            const { statusCode, description } = syntheticEvent.nativeEvent;
                            logger.error("react-native.wallet.webview.onHttpError", {
                                generation: handshakeGenerationRef.current,
                                statusCode,
                                description,
                            });
                            console.error("[CrossmintWalletProvider] WebView HTTP error:", syntheticEvent.nativeEvent);
                        }}
                        onContentProcessDidTerminate={() => {
                            const prevGeneration = handshakeGenerationRef.current;
                            handshakeGenerationRef.current++;
                            logger.warn("react-native.wallet.webview.process.terminated", {
                                prevGeneration,
                                newGeneration: handshakeGenerationRef.current,
                                wasConnected: webViewParentRef.current?.isConnected ?? false,
                                hadHandshakeInProgress: handshakeInProgressRef.current,
                            });
                            handshakeTriggeredRef.current = false;
                            handshakeInProgressRef.current = false;
                            handshakeRetryCountRef.current = 0;
                            if (webViewParentRef.current != null) {
                                webViewParentRef.current.isConnected = false;
                            }
                            webviewRef.current?.reload();
                            // Start polling immediately — don't wait for onLoadEnd which fires 15-23s late on slow devices
                            performHandshake("eager");
                        }}
                        onRenderProcessGone={() => {
                            const prevGeneration = handshakeGenerationRef.current;
                            handshakeGenerationRef.current++;
                            logger.warn("react-native.wallet.webview.process.renderGone", {
                                prevGeneration,
                                newGeneration: handshakeGenerationRef.current,
                                wasConnected: webViewParentRef.current?.isConnected ?? false,
                                hadHandshakeInProgress: handshakeInProgressRef.current,
                            });
                            handshakeTriggeredRef.current = false;
                            handshakeInProgressRef.current = false;
                            handshakeRetryCountRef.current = 0;
                            if (webViewParentRef.current != null) {
                                webViewParentRef.current.isConnected = false;
                            }
                            webviewRef.current?.reload();
                            // Start polling immediately — don't wait for onLoadEnd which fires 15-23s late on slow devices
                            performHandshake("eager");
                        }}
                        style={{
                            width: 1,
                            height: 1,
                        }}
                        javaScriptCanOpenWindowsAutomatically={false}
                        thirdPartyCookiesEnabled={false}
                        sharedCookiesEnabled={false}
                        incognito={USES_EPHEMERAL_SIGNER_STORAGE}
                        setSupportMultipleWindows={false}
                        originWhitelist={[environmentUrlConfig[parsedAPIKey.environment]]}
                        cacheEnabled={!USES_EPHEMERAL_SIGNER_STORAGE}
                        cacheMode="LOAD_DEFAULT"
                    />
                </View>
            )}
        </CrossmintWalletBaseProvider>
    );
}

/**
 * Provider for wallet creation and management. Must be nested inside {@link CrossmintProvider}.
 * Handles secure communication with the Crossmint signer via a hidden WebView.
 */
export function CrossmintWalletProvider(props: CrossmintWalletProviderProps) {
    return <CrossmintWalletProviderInternal {...props} />;
}
