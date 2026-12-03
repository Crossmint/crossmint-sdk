/**
 * Tells the iframe which origin to post to, so its events reach only this page. React Native has no page origin
 * and talks over the WebView bridge instead, so nothing is added there.
 */
export function appendTargetOrigin(queryParams: URLSearchParams): void {
    const origin = typeof window !== "undefined" ? window.location?.origin : undefined;
    if (origin != null && origin !== "null") {
        queryParams.set("targetOrigin", origin);
    }
}
