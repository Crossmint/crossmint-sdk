---
"@crossmint/common-sdk-base": minor
"@crossmint/wallets-sdk": minor
"@crossmint/client-sdk-react-native-ui": minor
---

Android device signers now throw `DeviceKeystoreUnavailableError` when the Android Keystore refuses to sign with a key that it still holds, instead of a generic native error. The key is kept: a restart usually fixes this, so ask the user to restart the device. The error's `details` carry the Keystore's error code and retry advice for diagnosis.
