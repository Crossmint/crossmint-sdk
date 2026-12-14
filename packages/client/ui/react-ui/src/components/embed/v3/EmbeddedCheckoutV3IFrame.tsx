import { useCrossmint } from "@crossmint/client-sdk-react-base";
import { lazy, useContext, useEffect, useRef, useState } from "react";

import {
    type CrossmintEmbeddedCheckoutV3Props,
    type EmbeddedCheckoutV3IFrameEmitter,
    crossmintEmbeddedCheckoutV3Service,
} from "@crossmint/client-sdk-base";
import { IFRAME_AUTH_URL_FLAG, provideIframeAuth } from "@crossmint/client-sdk-window";

import { createCrossmintApiClient } from "@/utils/createCrossmintApiClient";
import { type AuthRequiredWatch, watchAuthRequired } from "@/utils/watchAuthRequired";
import { useAuthRevision } from "@/hooks/useAuthRevision";
import { useTrustCheckoutWindow } from "@/hooks/useTrustCheckoutWindow";
import { LoggerContext } from "../../../providers/CrossmintProvider";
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
    // A new order has no client secret yet.
    const auth = { jwt: props.jwt, clientSecret: "clientSecret" in props ? props.clientSecret : undefined };
    const authRevision = useAuthRevision(auth);
    const latestAuth = useRef(auth);
    useEffect(() => {
        latestAuth.current = auth;
    });
    // The URL asks for auth:set only when a credential exists.
    const hasCredential = Boolean(auth.jwt || auth.clientSecret);
    const src = embeddedCheckoutService.iframe.getUrl(memoizedProps.current, {
        auth: IFRAME_AUTH_URL_FLAG.value,
        authRevision,
    });
    const logger = useContext(LoggerContext);
    const authWatch = useRef<AuthRequiredWatch | null>(null);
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

    // biome-ignore lint/correctness/useExhaustiveDependencies: a new src (new credentials, a new order, any new prop) loads a new document, and that document must ask again.
    useEffect(() => {
        if (iframeClient == null || !hasCredential) {
            return;
        }
        const watch = watchAuthRequired({ client: iframeClient, component: "embeddedCheckout", logger });
        authWatch.current = watch;
        return () => {
            watch.stop();
            if (authWatch.current === watch) {
                authWatch.current = null;
            }
        };
    }, [iframeClient, hasCredential, src, logger]);

    useEffect(() => {
        if (iframeClient == null) {
            return;
        }
        const heightListener = iframeClient.on("ui:height.changed", (data) => setHeight(data.height));

        return () => {
            iframeClient.off(heightListener);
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
                src={src}
                onLoad={() => authWatch.current?.restartAfterLoad()}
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
