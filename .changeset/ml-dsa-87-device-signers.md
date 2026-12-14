---
"@crossmint/wallets-sdk": minor
"@crossmint/client-sdk-react-native-ui": minor
---

Device signer key storages can now create ML-DSA-87 and ML-DSA-65 keys, two post-quantum signature algorithms. ML-DSA-87 is the preferred one, and wallets still ask the storage for P-256 keys only.

`DeviceSignerKeyStorage.generateKey` takes an optional `algorithms` list, and the new `signature()` method gives a raw signature.

On React Native, the native device signer key storage supports these calls. Expo Go keeps P-256 keys.
