import { useCrossmint } from "@crossmint/client-sdk-react-base";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import type { WebViewMessageEvent } from "react-native-webview";

import {
    type CrossmintEmbeddedCheckoutV3Props,
    crossmintEmbeddedCheckoutV3Service,
    getIframeAuth,
    provideIframeAuth,
} from "@crossmint/client-sdk-base";
import { RNWebView, WebViewParent, type WebViewInstance } from "@crossmint/client-sdk-rn-window";
import { embeddedCheckoutV3IncomingEvents, embeddedCheckoutV3OutgoingEvents } from "@crossmint/client-sdk-base";

import { createCrossmintApiClient } from "@/utils/createCrossmintApiClient";
import { pageOrigin } from "@/utils/embed/pageOrigin";
import { userAgent } from "@/utils/embed/userAgent";
import { PayerConnectionHandler } from "./crypto/PayerConnectionHandler";
import type { PayerSupportedBlockchains } from "@crossmint/common-sdk-base";
import { localEventEmitter, type LocalEventEmitterEvents } from "@/utils/eventEmitter";

export function EmbeddedCheckoutV3WebView(props: CrossmintEmbeddedCheckoutV3Props) {
    const [webViewClient, setWebViewClient] = useState<WebViewParent<
        typeof embeddedCheckoutV3IncomingEvents,
        typeof embeddedCheckoutV3OutgoingEvents
    > | null>(null);
    const [height, setHeight] = useState(0);

    const initialChainRef = useRef(props.payment.crypto.payer?.initialChain);

    const memoizedProps = useRef(props);
    if (havePropsChanged(props, memoizedProps.current)) {
        const newProps = { ...props };
        const initialChainPreservation = shouldPreserveInitialChain(props, initialChainRef.current);
        if (initialChainPreservation.shouldPreserve) {
            newProps.payment.crypto.payer = initialChainPreservation.updatedPayer;
        }
        memoizedProps.current = newProps;
    }

    const { crossmint } = useCrossmint();
    const apiClient = createCrossmintApiClient(crossmint, {
        usageOrigin: "client",
    });
    const embeddedCheckoutService = crossmintEmbeddedCheckoutV3Service({ apiClient });

    const webViewRef = useRef<WebViewInstance>(null);
    const latestAuth = useRef(getIframeAuth(props));
    latestAuth.current = getIframeAuth(props);
    const authRevision = useAuthRevision(latestAuth.current);
    const checkoutUrl = withAuthRevision(embeddedCheckoutService.iframe.getUrl(memoizedProps.current), authRevision);
    const checkoutOrigin = useRef(pageOrigin(checkoutUrl));
    checkoutOrigin.current = pageOrigin(checkoutUrl);
    // The WebView can navigate away from checkout, and the bridge injects into whatever page is loaded.
    const loadedOrigin = useRef<string | null>(null);

    useEffect(() => {
        const webView = webViewRef.current;
        if (!webView || webViewClient) {
            return;
        }

        const client = new WebViewParent(
            { current: webView },
            {
                incomingEvents: embeddedCheckoutV3IncomingEvents,
                outgoingEvents: embeddedCheckoutV3OutgoingEvents,
            }
        );
        setWebViewClient(client);
    }, [webViewRef.current, webViewClient]);

    useEffect(() => {
        if (webViewClient == null) {
            return;
        }
        return provideIframeAuth(webViewClient, () =>
            loadedOrigin.current != null && loadedOrigin.current === checkoutOrigin.current ? latestAuth.current : {}
        );
    }, [webViewClient]);

    useEffect(() => {
        if (webViewClient == null) {
            return;
        }

        const handleHeightChanged = (data: { height: number }) => setHeight(data.height);
        webViewClient.on("ui:height.changed", handleHeightChanged);

        // Listen for order:updated events and re-emit as local event
        const handleOrderUpdated = (data: LocalEventEmitterEvents["order:updated"]) => {
            localEventEmitter.emit("order:updated", data);
        };
        webViewClient.on("order:updated", handleOrderUpdated);

        return () => {
            webViewClient.off("ui:height.changed");
            webViewClient.off("order:updated");
        };
    }, [webViewClient]);

    const handleMessage = (event: WebViewMessageEvent) => {
        loadedOrigin.current = pageOrigin(event.nativeEvent.url);
        if (webViewClient) {
            webViewClient.handleMessage(event);
        }
    };

    return (
        <View style={{ flex: 1 }}>
            <RNWebView
                ref={webViewRef}
                globals={crossmint.appId ? { crossmintAppId: crossmint.appId } : undefined}
                source={{
                    uri: checkoutUrl,
                }}
                onLoadStart={(event) => {
                    loadedOrigin.current = pageOrigin(event.nativeEvent.url);
                }}
                onMessage={handleMessage}
                style={{
                    width: "100%",
                    minWidth: "100%",
                    height,
                    backgroundColor: "transparent",
                    overflow: undefined,
                    opacity: 1,
                    padding: 0,
                    boxShadow: "none",
                    borderWidth: 0,
                    transform: [{ translateX: 0 }],
                }}
                allowsInlineMediaPlayback={true}
                mediaPlaybackRequiresUserAction={false}
                allowsBackForwardNavigationGestures={false}
                allowsLinkPreview={false}
                scrollEnabled={true}
                bounces={false}
                showsHorizontalScrollIndicator={false}
                showsVerticalScrollIndicator={false}
                domStorageEnabled={true}
                mixedContentMode="always"
                allowFileAccess={true}
                allowUniversalAccessFromFileURLs={true}
                geolocationEnabled={true}
                userAgent={userAgent}
                paymentRequestEnabled={true}
            />
            {memoizedProps.current.payment.crypto.enabled ? (
                memoizedProps.current.payment.crypto.payer != null ? (
                    <PayerConnectionHandler
                        payer={memoizedProps.current.payment.crypto.payer}
                        webViewClient={webViewClient}
                    />
                ) : (
                    <ThrowError message="If 'payment.crypto.enabled' is true, 'payment.crypto.payer' must be provided. Support for not providing a payer is not yet implemented." />
                )
            ) : null}
        </View>
    );
}

/** Counts credential changes, so a new buyer reloads the checkout as it did when the credentials were in the URL. */
function useAuthRevision(auth: { jwt?: string; clientSecret?: string }): number {
    const key = `${auth.jwt ?? ""}|${auth.clientSecret ?? ""}`;
    const revision = useRef({ key, count: 0 });
    if (revision.current.key !== key) {
        revision.current = { key, count: revision.current.count + 1 };
    }
    return revision.current.count;
}

function withAuthRevision(url: string, revision: number): string {
    return revision === 0 ? url : `${url}&authRevision=${revision}`;
}

function havePropsChanged(
    parentProps: CrossmintEmbeddedCheckoutV3Props,
    currentRefProps: CrossmintEmbeddedCheckoutV3Props
): boolean {
    return JSON.stringify(parentProps) !== JSON.stringify(currentRefProps);
}

function shouldPreserveInitialChain(
    props: CrossmintEmbeddedCheckoutV3Props,
    storedInitialChain: PayerSupportedBlockchains | undefined
): { shouldPreserve: true; updatedPayer: typeof props.payment.crypto.payer } | { shouldPreserve: false } {
    if (props.payment.crypto.payer && storedInitialChain != null) {
        return {
            shouldPreserve: true,
            updatedPayer: {
                ...props.payment.crypto.payer,
                initialChain: storedInitialChain,
            },
        };
    }
    return { shouldPreserve: false };
}

function ThrowError({ message }: { message: string }) {
    throw new Error(message);
    // biome-ignore lint/correctness/noUnreachable: Need a return statement to satisfy JSX return type
    return null;
}
