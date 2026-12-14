---
"@crossmint/client-sdk-base": minor
"@crossmint/client-sdk-react-ui": minor
---

Payment method management, CVC recollection and embedded checkout can keep `jwt` and `clientSecret` out of their iframe URLs, where CDN and proxy logs could store them.

- `client-sdk-base`: the three services' `iframe.getUrl(props, options)` take `{ auth: "message" }`. With it, the URL has no `jwt` and no `clientSecret`, and it has `auth=message` when a credential exists. Embedded checkout also takes `authRevision`. Without the option, `getUrl` returns the same URL as before, so direct callers are not affected. To move off URL credentials, pass the option and call `provideIframeAuth(client, () => ({ jwt, clientSecret }))` from `@crossmint/client-sdk-window` once the client is created.
- `client-sdk-react-ui`: behavior change: `CrossmintPaymentMethodManagement`, `CrossmintCvcRecollection` and `CrossmintEmbeddedCheckout` use message auth. They send the credentials over `postMessage` (`auth:set`) and reload the iframe when the credentials change. A guest checkout, with no credential, loads as before.
- `client-sdk-react-ui`: when a component sends credentials and the iframe does not ask for them (`auth:required`) within 10 seconds of `load`, or 15 seconds when no `load` was seen, the component logs the error once. `CrossmintCvcRecollection` also calls `onError` with reason `widget-unavailable` and `retriable: false`: the page shows no form, so the buyer has nothing to resubmit. Embedded checkout watches each new document, also when a prop other than the credentials changes the URL.
