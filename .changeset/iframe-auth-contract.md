---
"@crossmint/client-sdk-window": minor
---

Adds the iframe credential contract, so an iframe can get its `jwt` and `clientSecret` over `postMessage` instead of its URL:

- `IFRAME_AUTH_URL_FLAG` (`auth=message`): the URL parameter that tells the iframe to wait for `auth:set`. Add it only when a credential will be sent.
- `IFRAME_AUTH_EVENTS`: `auth:set` from the host carries a `jwt`, a `clientSecret` or both; `{}` is invalid. `auth:required` from the iframe means it has no credentials yet.
- `provideIframeAuth`: sends `auth:set` at once and on each `auth:required`. It sends nothing when both credentials are empty.
