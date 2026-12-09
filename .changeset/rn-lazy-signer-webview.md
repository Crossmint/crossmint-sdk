---
"@crossmint/client-sdk-rn-window": patch
"@crossmint/client-sdk-react-native-ui": patch
---

React Native: an email or phone signer on a wallet loaded without the signer WebView now starts the WebView when it is first used, instead of failing with a TypeError from the browser-only signer iframe.
