---
"@crossmint/common-sdk-base": patch
"@crossmint/wallets-sdk": patch
---

Remove the deprecated Mantle chain (`mantle`, `mantle-sepolia`) from the SDK.

The chain names are removed from `EVMBlockchain`, `EVMBlockchainTestnet` and from the
`BLOCKCHAIN_TO_COPY_NAME` and `BLOCKCHAIN_TO_CHAIN_ID` maps in `@crossmint/common-sdk-base`.
`@crossmint/wallets-sdk` no longer lists Mantle as a smart-wallet chain, and it is gone from the wallets OpenAPI spec.

Migration: use a supported chain. Code that passes `mantle` or `mantle-sepolia` no longer compiles. At runtime,
wallet-chain validation throws an `InvalidChainError`, and common display-name and chain-ID lookups return `undefined`.
