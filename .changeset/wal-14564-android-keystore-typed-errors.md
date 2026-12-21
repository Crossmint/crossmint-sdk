---
"@crossmint/common-sdk-base": minor
"@crossmint/wallets-sdk": minor
"@crossmint/client-sdk-react-native-ui": minor
---

Handle unusable Android Keystore device-signer keys without restart (WAL-14564).

Classify Android Keystore signing failures in the React Native bridge into typed errors distinguishing transient HAL wedges, user-authentication-required, and confirmed permanently unusable keys. Transient and auth failures never delete the key; apps can call `wallet.recoverAfterDeviceKeyUnusable()` only after `DeviceKeyUnusableError`. Companion to Crossmint/crossmint-kotlin-sdk#294.
