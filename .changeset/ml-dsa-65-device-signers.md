---
"@crossmint/wallets-sdk": minor
"@crossmint/client-sdk-react-native-ui": minor
---

Device signer key storages can now create ML-DSA-65 keys, a post-quantum signature algorithm. Wallets still ask the storage for P-256 keys only.

`DeviceSignerKeyStorage.generateKey` takes an optional `algorithms` list, and the new `signature()` and `publicKeys()` methods give a raw signature and the keys on the device.

On React Native, the native device signer key storage supports these calls. Expo Go keeps P-256 keys.
