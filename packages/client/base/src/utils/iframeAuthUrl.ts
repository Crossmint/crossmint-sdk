import { IFRAME_AUTH_URL_FLAG } from "@crossmint/client-sdk-window";

import { appendObjectToQueryParams } from "./appendObjectToQueryParams";

/**
 * How an iframe gets its `jwt` and `clientSecret`. By default they go in the iframe URL. With `auth: "message"` they
 * stay out of the URL, and the caller sends them with `provideIframeAuth` from `@crossmint/client-sdk-window`.
 */
export type IframeAuthUrlOptions = {
    auth?: typeof IFRAME_AUTH_URL_FLAG.value;
};

/**
 * Appends the props to an iframe URL. In message mode it leaves out the credentials and adds `IFRAME_AUTH_URL_FLAG`,
 * but only when a credential exists: with the flag, the iframe waits for an `auth:set` that a guest never sends.
 */
export function appendIframePropsToQueryParams<T extends { jwt?: string; clientSecret?: string }>(
    queryParams: URLSearchParams,
    props: T,
    options: IframeAuthUrlOptions = {}
): void {
    if (options.auth !== IFRAME_AUTH_URL_FLAG.value) {
        appendObjectToQueryParams(queryParams, props);
        return;
    }
    const { jwt, clientSecret, ...urlProps } = props;
    appendObjectToQueryParams(queryParams, urlProps);
    if (jwt || clientSecret) {
        queryParams.set(IFRAME_AUTH_URL_FLAG.name, IFRAME_AUTH_URL_FLAG.value);
    }
}
