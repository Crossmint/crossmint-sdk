import { z } from "zod";

import type { EventMap } from "../EventEmitter";

/**
 * Credentials an iframe needs, sent over `postMessage` instead of the iframe URL: a URL reaches proxy and CDN logs,
 * browser history and the `Referer` header.
 */
export const iframeAuthSchema = z.object({
    jwt: z.string().min(1).optional(),
    clientSecret: z.string().min(1).optional(),
});
export type IframeAuth = z.infer<typeof iframeAuthSchema>;

/** Spread into an iframe's event contract, the same way `HANDSHAKE_EVENTS` is. */
export const IFRAME_AUTH_EVENTS = {
    fromParent: {
        "auth:set": iframeAuthSchema,
    },
    fromChild: {
        // The iframe has no usable credentials: none arrived yet, or the API rejected them.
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
 * Sends the current credentials to a connected iframe, and again whenever it asks for them. `getAuth` is read on
 * every send, so a refreshed token goes out without reloading the iframe. Call it after the handshake; it returns
 * the cleanup. When the credentials change, call `channel.send("auth:set", ...)` too, or the iframe keeps the old ones
 * until it next asks.
 */
export function provideIframeAuth(channel: IframeAuthChannel, getAuth: () => IframeAuth): () => void {
    const sendAuth = () => {
        const { jwt, clientSecret } = getAuth();
        // An empty string means "no credential"; sending it would fail validation and leave the iframe waiting.
        channel.send("auth:set", { jwt: jwt || undefined, clientSecret: clientSecret || undefined });
    };
    const listenerId = channel.on("auth:required", sendAuth);
    sendAuth();
    return () => channel.off(listenerId);
}
