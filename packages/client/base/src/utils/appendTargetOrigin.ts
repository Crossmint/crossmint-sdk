/**
 * Tells the iframe which origin to post to, so its events reach only this page. `window.origin` rather than
 * `location.origin`: a page sandboxed without `allow-same-origin` has an opaque origin, and only `window.origin`
 * reports it as `"null"`. React Native has no page origin and talks over the WebView bridge, so nothing is added there.
 */
export function appendTargetOrigin(queryParams: URLSearchParams): void {
    const origin = typeof window !== "undefined" ? window.origin : undefined;
    if (origin != null && origin !== "null") {
        queryParams.set("targetOrigin", origin);
    }
}
