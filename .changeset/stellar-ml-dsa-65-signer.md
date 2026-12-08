---
"@crossmint/wallets-sdk": minor
---

New Stellar signer type `ml-dsa-65`, for a client that holds an ML-DSA-65 key (proof of concept for the Stellar kill switch). The config is `{ type: "ml-dsa-65", publicKey, onSign }`. `publicKey` is the standard padded base64 of the 1,952-byte public key. `onSign` gets the base64 approval payload and returns the base64 signature of its bytes, signed with an empty context. The signer can be a delegated signer or a recovery method of a Stellar wallet: pass it to `createWallet`, `getWallet`, `addSigner`, `addRecoveryMethod`, `useSigner` or `useRecoveryMethod`. Its locator is `ml-dsa-65:<hex sha256 of the public key>`, and `wallet.signers()` lists it with its public key.

`createMlDsa65Signer({ publicKey, secretKey })` builds the config from a local key with `@noble/post-quantum` 0.7.1. The library loads on the first signature, not when the SDK loads.

The SDK refuses the signer before any request, with an error whose `code` is `wallet:signer-invalid`, when the chain is not Stellar or when the public key is not the standard padded base64 of 1,952 bytes (base64url is refused, as the API refuses it). A wallet with several ML-DSA-65 recovery methods matches each one by its public key. An ML-DSA-65 signer cannot be a quorum member and does not sign messages.
