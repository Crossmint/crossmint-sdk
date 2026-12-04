import { useCrossmint } from "@crossmint/client-sdk-react-base";
import { lazy, useEffect, useRef, useState } from "react";

import {
    type CrossmintEmbeddedCheckoutV3Props,
    type EmbeddedCheckoutV3IFrameEmitter,
    crossmintEmbeddedCheckoutV3Service,
    getIframeAuth,
    provideIframeAuth,
} from "@crossmint/client-sdk-base";

import { createCrossmintApiClient } from "@/utils/createCrossmintApiClient";
import { useTrustCheckoutWindow } from "@/hooks/useTrustCheckoutWindow";
import { PayerConnectionHandler } from "./crypto/PayerConnectionHandler";
import type { PayerSupportedBlockchains } from "@crossmint/common-sdk-base";

const CryptoWalletConnectionHandler = lazy(() =>
    // @ts-expect-error - Error because we dont use 'module' field in tsconfig, which is expected because we use tsup to compile
    import("./crypto/CryptoWalletConnectionHandler").then((mod) => ({
        default: mod.CryptoWalletConnectionHandler,
    }))
);

export function EmbeddedCheckoutV3IFrame(props: CrossmintEmbeddedCheckoutV3Props) {
    const [iframeClient, setIframeClient] = useState<EmbeddedCheckoutV3IFrameEmitter | null>(null);
    const [height, setHeight] = useState(0);
    const [eventEnableCrypto, setEventEnableCrypto] = useState(false);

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

    const ref = useRef<HTMLIFrameElement>(null);
    const latestAuth = useRef(getIframeAuth(props));
    latestAuth.current = getIframeAuth(props);
    const authRevision = useAuthRevision(latestAuth.current);
    const trustCheckoutWindow = useTrustCheckoutWindow();

    useEffect(() => {
        const checkoutWindow = ref.current?.contentWindow;
        if (checkoutWindow == null || trustCheckoutWindow == null) {
            return;
        }
        return trustCheckoutWindow(checkoutWindow);
    }, [trustCheckoutWindow]);

    useEffect(() => {
        const iframe = ref.current;
        if (!iframe || iframeClient) {
            return;
        }
        setIframeClient(embeddedCheckoutService.iframe.createClient(iframe));
    }, [ref.current, iframeClient]);

    useEffect(() => {
        if (iframeClient == null) {
            return;
        }
        return provideIframeAuth(iframeClient, () => latestAuth.current);
    }, [iframeClient]);

    useEffect(() => {
        if (iframeClient == null) {
            return;
        }
        iframeClient.on("ui:height.changed", (data) => setHeight(data.height));

        return () => {
            iframeClient.off("ui:height.changed");
        };
    }, [iframeClient]);

    useEffect(() => {
        if (iframeClient == null) {
            return;
        }
        const onCryptoLoadListener = iframeClient.on("crypto:load", () => {
            setEventEnableCrypto(true);
            iframeClient.send("crypto:load.success", {});
        });

        return () => {
            iframeClient.off(onCryptoLoadListener);
        };
    }, [iframeClient]);

    return (
        <>
            <iframe
                ref={ref}
                src={withAuthRevision(embeddedCheckoutService.iframe.getUrl(memoizedProps.current), authRevision)}
                id="crossmint-embedded-checkout.iframe"
                role="crossmint-embedded-checkout.iframe"
                allow="payment *; microphone; camera"
                style={{
                    boxShadow: "none",
                    border: "none",
                    padding: "0px",
                    width: "100%",
                    minWidth: "100%",
                    overflow: "hidden",
                    display: "block",
                    userSelect: "none",
                    transform: "translate(0px)",
                    opacity: "1",
                    transition: "ease 0s, opacity 0.4s ease 0.1s",
                    height: `${height}px`,
                    backgroundColor: "transparent",
                }}
            />
            {eventEnableCrypto || memoizedProps.current.payment.crypto.enabled ? (
                memoizedProps.current.payment.crypto.payer != null ? (
                    <PayerConnectionHandler
                        payer={memoizedProps.current.payment.crypto.payer}
                        iframeClient={iframeClient}
                    />
                ) : (
                    <CryptoWalletConnectionHandler
                        iframeClient={iframeClient}
                        apiKeyEnvironment={apiClient["parsedAPIKey"].environment}
                    />
                )
            ) : null}
            <span id="crossmint-focus-target" tabIndex={-1} />
        </>
    );
}

/**
 * Counts credential changes. The credentials are no longer in the URL, so a new value would not reload the checkout on
 * its own; a reload keeps one buyer's checkout from carrying on with another buyer's session.
 */
export function useAuthRevision(auth: { jwt?: string; clientSecret?: string }): number {
    const key = `${auth.jwt ?? ""}|${auth.clientSecret ?? ""}`;
    const revision = useRef({ key, count: 0 });
    if (revision.current.key !== key) {
        revision.current = { key, count: revision.current.count + 1 };
    }
    return revision.current.count;
}

export function withAuthRevision(url: string, revision: number): string {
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
