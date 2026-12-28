---
"@crossmint/wallets-sdk": minor
---

New entry point `@crossmint/wallets-sdk/tempo` with `createTempoAccount({ secret, projectId, environment })`. It derives a secp256k1 key from a secret in the server signer format with HKDF label `tempo-account-v1` and returns a `viem/tempo` root account. The address differs from every wallet signer the same secret could derive. The key can't be rotated or recovered, so the account should hold only a small balance and use a secret that is not a signer on any wallet. It throws in a browser, and for a malformed secret, project or environment.

The main entry point is unchanged.
