import type { IframeAuthChannel } from "@crossmint/client-sdk-window";
import type { SdkLogger } from "@crossmint/common-sdk-base";

// The hosted page sends `auth:required` as soon as its channel exists, which is shortly after `load`.
export const AUTH_REQUIRED_AFTER_LOAD_MS = 10_000;
// SSR hydration can miss the first `load`, so the wait also starts when the client is created.
export const AUTH_REQUIRED_AFTER_CREATE_MS = 15_000;

export type AuthRequiredWatch = {
    /** Call at each iframe `load`: the wait starts again from it. */
    restartAfterLoad: () => void;
    stop: () => void;
};

/**
 * Reports an iframe loaded with `auth=message` that never sends `auth:required`. Usually such an iframe never gets its
 * credentials: the hosted page may not support message auth, or it did not load. It reports once, then stops; the
 * first `auth:required` stops it too.
 *
 * It is a diagnostic only. An ask sent before this listener existed is missed, while the page still gets its
 * credentials from the send `provideIframeAuth` makes at once, so the report can fire for a page that works.
 */
export function watchAuthRequired({
    client,
    component,
    logger,
}: {
    client: Pick<IframeAuthChannel, "on" | "off">;
    /** Names the component in the log and the console message, for example `paymentMethodManagement`. */
    component: string;
    logger: Pick<SdkLogger, "error"> | null;
}): AuthRequiredWatch {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let listenerId: string | undefined;
    const stop = () => {
        clearTimeout(timer);
        timer = undefined;
        if (listenerId != null) {
            client.off(listenerId);
            listenerId = undefined;
        }
    };
    const wait = (ms: number) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            stop();
            logger?.error("react.iframeAuth.notRequested", { component, waitedMs: ms });
            console.error(
                `[Crossmint] The ${component} iframe did not ask for its credentials (auth:required) within ${ms / 1000} seconds. The hosted page may not support message auth (auth=message).`
            );
        }, ms);
    };
    listenerId = client.on("auth:required", stop);
    wait(AUTH_REQUIRED_AFTER_CREATE_MS);
    return {
        restartAfterLoad: () => {
            if (listenerId != null) {
                wait(AUTH_REQUIRED_AFTER_LOAD_MS);
            }
        },
        stop,
    };
}
