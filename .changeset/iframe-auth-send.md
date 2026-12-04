---
"@crossmint/client-sdk-base": minor
"@crossmint/client-sdk-react-ui": patch
"@crossmint/client-sdk-react-native-ui": patch
---

Payment method management, CVC recollection and embedded checkout no longer put `jwt` or `clientSecret` in their iframe URLs, where CDN and proxy logs could store them. The iframe asks for them over `postMessage` (`auth:set`). `appendObjectToQueryParams` now throws on those keys.
