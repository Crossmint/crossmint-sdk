---
"@crossmint/client-sdk-window": minor
---

Adds `IFRAME_AUTH_EVENTS` (`auth:set`, `auth:required`) and `provideIframeAuth`, so an iframe can get its `jwt` and `clientSecret` over `postMessage` instead of its URL.
