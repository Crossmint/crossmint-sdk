import { AgenticVerification, type AgenticVerificationInstance } from "@basis-theory/web-agentic";
import type {
    OrderIntentAgenticTokenRail,
    OrderIntentWithVerification,
    VerificationAppearance,
} from "@crossmint/client-sdk-base";
import { useContext, useEffect, useRef } from "react";

import { LoggerContext } from "../../providers/CrossmintProvider";
import { mapVerificationAppearanceToAgenticAppearance } from "../../utils/mapVerificationAppearanceToAgenticAppearance";
import { describeVerificationError } from "./verificationErrorLog";

const AGENTIC_API_URLS = {
    production: "https://api.basistheory.com/agentic",
    test: "https://api.test.basistheory.com/agentic",
} as const;

// After an `openRedirect` launch, Basis Theory polls `complete` 6 × this many times, every 2 s, and
// stops at the allowance's expiry. Its default (10) gives the buyer 2 minutes, too short for an
// issuer approval plus a passkey; 25 gives 5 minutes, the same as the popup flow.
const OPEN_REDIRECT_COMPLETE_POLL_ATTEMPTS = 25;
// After the host reports that the browser closed, Basis Theory gets this long to confirm the
// verification (a few polls) before the component stops waiting.
const OPEN_REDIRECT_CLOSE_GRACE_MS = 10_000;

export interface OrderIntentVerificationProps {
    /** The order intent returned by the API, including its `verificationConfig`. */
    orderIntent: OrderIntentWithVerification;
    /** Name of the agent shown to the user in the card network's verification UI. */
    displayName?: string;
    appearance?: VerificationAppearance;
    /** Called once the user has approved the allowance. Refetch the order intent afterwards. */
    onVerificationComplete?: () => void;
    onVerificationError?: (error: unknown) => void;
    /**
     * In a WebView, open a Visa or Mastercard redirect `uri` in ASWebAuthenticationSession or Custom Tabs.
     * Using the system browser preserves passkeys across verification attempts.
     * Do not close it from `onVerificationComplete`; return a promise: resolve on close, reject if it cannot open.
     */
    openRedirect?: (uri: string) => void | Promise<unknown>;
}

/**
 * Runs the card network's allowance verification for an order intent. Render it when the
 * intent's `agentic-token` rail reports `status: "pending_verification"`; it renders nothing
 * itself and opens the network's verification UI on mount.
 */
export function OrderIntentVerification({
    orderIntent,
    displayName,
    appearance,
    onVerificationComplete,
    onVerificationError,
    openRedirect,
}: OrderIntentVerificationProps) {
    const completeRef = useRef(onVerificationComplete);
    const errorRef = useRef(onVerificationError);
    // A ref, so a host that passes a new function on every render does not restart verification.
    const openRedirectRef = useRef(openRedirect);
    const hasOpenRedirect = openRedirect != null;
    // Optional: this component can be mounted without a CrossmintProvider.
    const logger = useContext(LoggerContext);
    const loggerRef = useRef(logger);
    const { orderIntentId } = orderIntent;
    const agenticAppearance = mapVerificationAppearanceToAgenticAppearance(appearance);
    const pendingProvider = orderIntent.rails.find(
        (rail): rail is OrderIntentAgenticTokenRail =>
            rail.rail === "agentic-token" && rail.status === "pending_verification"
    )?.provider;
    const { allowanceId, environment, publicApiKey } = orderIntent.verificationConfig;
    const hasAgenticAppearance = agenticAppearance != null;
    const primaryColor = agenticAppearance?.primaryColor;
    const secondaryColor = agenticAppearance?.secondaryColor;
    const backgroundColor = agenticAppearance?.backgroundColor;
    const fontColor = agenticAppearance?.fontColor;
    const successColor = agenticAppearance?.successColor;
    const errorColor = agenticAppearance?.errorColor;

    useEffect(() => {
        completeRef.current = onVerificationComplete;
    }, [onVerificationComplete]);

    useEffect(() => {
        errorRef.current = onVerificationError;
    }, [onVerificationError]);

    useEffect(() => {
        openRedirectRef.current = openRedirect;
    }, [openRedirect]);

    useEffect(() => {
        loggerRef.current = logger;
    }, [logger]);

    useEffect(() => {
        const logContext = { orderIntentId, allowanceId, provider: pendingProvider };
        if (pendingProvider == null) {
            loggerRef.current?.error("react.orderIntentVerification.failed", {
                ...logContext,
                "error.type": "no_pending_rail",
            });
            errorRef.current?.(new Error("Order intent does not have a rail pending verification"));
            return;
        }

        let cancelled = false;
        // Set once a terminal callback fired, so a closed browser and the verification result
        // never both report.
        let settled = false;
        let lastAction: string | undefined;
        let closeTimer: ReturnType<typeof setTimeout> | undefined;
        let verification: AgenticVerificationInstance | undefined;
        // Basis Theory reports the active allowance before `verifyAllowance` resolves (it shows a
        // success dialog first), so a close timer must not fire in that window.
        let verified = false;
        // Identifies the current browser: a Basis Theory retry opens a new one, and the old one's
        // close must not end the new attempt.
        let redirectId = 0;

        function onEvent(event: Record<string, unknown>) {
            if (event.type === "state_change" && typeof event.action === "string") {
                lastAction = event.action;
                if (event.status === "active") {
                    verified = true;
                    clearTimeout(closeTimer);
                }
            } else if (event.type === "restart") {
                redirectId++;
                clearTimeout(closeTimer);
            } else if (event.type === "ceremony_open") {
                loggerRef.current?.info("react.orderIntentVerification.ceremonyOpen", {
                    ...logContext,
                    network: event.network,
                });
            }
        }

        function abandon(error: unknown) {
            if (cancelled || settled || verified) {
                return;
            }
            settled = true;
            verification?.dispose();
            loggerRef.current?.info("react.orderIntentVerification.browserClosed", { ...logContext, lastAction });
            errorRef.current?.(error);
        }

        function launchRedirect(uri: string) {
            redirectId++;
            const launchId = redirectId;
            clearTimeout(closeTimer);
            const closed = openRedirectRef.current?.(uri);
            if (closed == null || typeof closed.then !== "function") {
                return;
            }
            closed.then(
                () => {
                    if (cancelled || settled || verified || launchId !== redirectId) {
                        return;
                    }
                    closeTimer = setTimeout(
                        () => abandon(new Error("The buyer closed the verification window before it finished.")),
                        OPEN_REDIRECT_CLOSE_GRACE_MS
                    );
                },
                (error: unknown) => {
                    if (launchId === redirectId) {
                        abandon(error);
                    }
                }
            );
        }

        async function verifyAllowance() {
            try {
                verification = AgenticVerification({
                    apiKey: publicApiKey,
                    apiBaseUrl: AGENTIC_API_URLS[environment],
                    displayName,
                    onEvent,
                    appearance: hasAgenticAppearance
                        ? {
                              primaryColor,
                              secondaryColor,
                              backgroundColor,
                              fontColor,
                              successColor,
                              errorColor,
                          }
                        : undefined,
                    openRedirect: hasOpenRedirect ? launchRedirect : undefined,
                    completePollAttempts: hasOpenRedirect ? OPEN_REDIRECT_COMPLETE_POLL_ATTEMPTS : undefined,
                });
                loggerRef.current?.info("react.orderIntentVerification.start", logContext);
                await verification.verifyAllowance(allowanceId, {
                    provider: pendingProvider,
                });
                if (settled) {
                    return;
                }
                settled = true;
                clearTimeout(closeTimer);
                if (!cancelled) {
                    loggerRef.current?.info("react.orderIntentVerification.success", logContext);
                    completeRef.current?.();
                }
            } catch (error) {
                if (settled) {
                    return;
                }
                settled = true;
                clearTimeout(closeTimer);
                if (!cancelled) {
                    const { level, context } = describeVerificationError(error);
                    loggerRef.current?.[level]("react.orderIntentVerification.failed", {
                        ...logContext,
                        ...context,
                        lastAction,
                    });
                    errorRef.current?.(error);
                }
            }
        }

        let abandonLogged = false;
        const logAbandoned = () => {
            if (settled || abandonLogged) {
                return;
            }
            abandonLogged = true;
            loggerRef.current?.info("react.orderIntentVerification.abandoned", { ...logContext, lastAction });
        };
        // Closing the tab does not unmount the component, and the logger's own page-exit flush has already
        // run by then, so the page exit logs the abandonment and flushes it again.
        const onPageHide = () => {
            logAbandoned();
            void loggerRef.current?.flush({ keepalive: true });
        };
        window.addEventListener("pagehide", onPageHide);

        void verifyAllowance();

        return () => {
            cancelled = true;
            window.removeEventListener("pagehide", onPageHide);
            logAbandoned();
            clearTimeout(closeTimer);
            verification?.dispose();
        };
    }, [
        allowanceId,
        backgroundColor,
        displayName,
        environment,
        errorColor,
        fontColor,
        hasAgenticAppearance,
        hasOpenRedirect,
        orderIntentId,
        pendingProvider,
        primaryColor,
        publicApiKey,
        secondaryColor,
        successColor,
    ]);

    return null;
}
