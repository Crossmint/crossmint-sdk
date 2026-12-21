---
"@crossmint/client-sdk-react-native-ui": minor
"@crossmint/wallets-sdk": patch
---

React Native: new `deviceSigner` option on `CrossmintWalletProvider` to protect device signer keys with Face ID / Touch ID on iOS and strong biometrics on Android, as on web. `{ biometricPolicy: "always" }` asks on every signature; `{ biometricPolicy: "session", biometricExpirationTime }` asks once per that many seconds, a whole number from 1 to 300. The policy covers P-256 and ML-DSA keys. The default stays `"none"`, and each key keeps the policy it was created with. Biometric failures reject with `DEVICE_SIGNER_BIOMETRIC_CANCELLED`, `_FAILED`, `_UNAVAILABLE`, `_NOT_ENROLLED` or `_KEY_INVALIDATED` codes. Needs a development build and Android 11 or later; Expo Go's software keys throw for any policy other than `"none"`. Apps that use Face ID must set `NSFaceIDUsageDescription`. `@crossmint/wallets-sdk` now exports `InvalidWalletConfigError`.
