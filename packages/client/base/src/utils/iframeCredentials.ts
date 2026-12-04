import type { IframeAuth } from "@crossmint/client-sdk-window";

export { provideIframeAuth } from "@crossmint/client-sdk-window";

/** Props that are credentials. They go to the iframe over `postMessage` (`auth:set`), never in its URL. */
const IFRAME_CREDENTIAL_KEYS = ["jwt", "clientSecret"] as const;
type IframeCredentialKey = (typeof IFRAME_CREDENTIAL_KEYS)[number];

export function isIframeCredentialKey(key: string): key is IframeCredentialKey {
    return (IFRAME_CREDENTIAL_KEYS as readonly string[]).includes(key);
}

/** The props without their credentials, for the iframe URL. */
export function withoutIframeCredentials<T extends object>(props: T): Omit<T, IframeCredentialKey> {
    const rest = { ...props } as Record<string, unknown>;
    for (const key of IFRAME_CREDENTIAL_KEYS) {
        delete rest[key];
    }
    return rest as Omit<T, IframeCredentialKey>;
}

/** The credentials of the props, for `provideIframeAuth`. */
export function getIframeAuth(props: Partial<Record<IframeCredentialKey, string>>): IframeAuth {
    return { jwt: props.jwt, clientSecret: props.clientSecret };
}

/** Tells the iframe to wait for `auth:set` instead of reading credentials from its URL. */
export function appendAuthViaMessage(queryParams: URLSearchParams): void {
    queryParams.set("auth", "message");
}

// A URL reaches CDN and proxy logs, browser history and the Referer header.
export function assertNoIframeCredentials(queryParams: URLSearchParams): void {
    for (const key of IFRAME_CREDENTIAL_KEYS) {
        if (queryParams.get(key)) {
            throw new Error(`[Crossmint] "${key}" must not go in an iframe URL; send it with auth:set.`);
        }
    }
}
