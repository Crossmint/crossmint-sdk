---
"@crossmint/client-sdk-rn-window": patch
---

`WebViewParent` now reads its `targetOrigin` option. When it is set, each message the app injects into the WebView is delivered only if the page's `window.location.origin` equals that origin when the script runs. A page on another origin, for example after a redirect inside the WebView, receives nothing and no error is thrown. The constructor throws if `targetOrigin` is not an `http` or `https` origin in the form `window.location.origin` reports (lower case, no path, no default port).

Without `targetOrigin`, the injected script is unchanged.
