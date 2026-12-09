import { z } from "zod";

import type { EventMap } from "../EventEmitter";

/**
 * Credentials an iframe needs, sent over `postMessage` instead of the iframe URL: a URL reaches proxy and CDN logs,
 * browser history and the `Referer` header. An `auth:set` carries at least one credential; `{}` is invalid.
 */
export const iframeAuthSchema = z
    .object({
        jwt: z.string().min(1).optional(),
        clientSecret: z.string().min(1).optional(),
    })
    .refine((auth) => auth.jwt != null || auth.clientSecret != null, {
        message: "auth:set needs a jwt or a clientSecret",
    });
export type IframeAuth = z.infer<typeof iframeAuthSchema>;

/**
 * The URL parameter that tells the iframe to get its credentials from `auth:set` instead of its URL. Add it only when
 * a credential will be sent: without it the iframe reads `jwt` and `clientSecret` from the URL and ignores `auth:set`.
 */
export const IFRAME_AUTH_URL_FLAG = { name: "auth", value: "message" } as const;

/** Spread into an iframe's event contract, the same way `HANDSHAKE_EVENTS` is. */
export const IFRAME_AUTH_EVENTS = {
    fromParent: {
        "auth:set": iframeAuthSchema,
    },
    fromChild: {
        // The iframe has no credentials yet.
        "auth:required": z.object({}),
    },
} as const satisfies { fromParent: EventMap; fromChild: EventMap };

export type IframeAuthParentEvents = typeof IFRAME_AUTH_EVENTS.fromParent;
export type IframeAuthChildEvents = typeof IFRAME_AUTH_EVENTS.fromChild;

export interface IframeAuthChannel {
    send(event: "auth:set", data: IframeAuth): void;
    on(event: "auth:required", callback: (data: Record<string, never>) => void): string;
    off(id: string): void;
}

/**
 * Sends the current credentials to an iframe loaded with `IFRAME_AUTH_URL_FLAG`, at once and again whenever it sends
 * `auth:required`. It sends nothing while both credentials are empty. Returns the cleanup.
 *
 * The SDK components reload the iframe when the credentials change, so the new document asks for them again.
 */
export function provideIframeAuth(channel: IframeAuthChannel, getAuth: () => IframeAuth): () => void {
    const sendAuth = () => {
        const { jwt, clientSecret } = getAuth();
        // An empty string means "no credential". `send` only logs a payload that fails validation, so return first.
        if (!jwt && !clientSecret) {
            return;
        }
        channel.send("auth:set", { jwt: jwt || undefined, clientSecret: clientSecret || undefined });
    };
    const listenerId = channel.on("auth:required", sendAuth);
    sendAuth();
    return () => channel.off(listenerId);
}
