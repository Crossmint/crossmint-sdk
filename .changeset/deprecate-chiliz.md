---
"@crossmint/common-sdk-base": patch
"@crossmint/wallets-sdk": patch
---

Remove the deprecated Chiliz chain (`chiliz`) from the SDK.

The chain name is removed from `EVMBlockchain` and from the `BLOCKCHAIN_TO_COPY_NAME` and `BLOCKCHAIN_TO_CHAIN_ID` maps
in `@crossmint/common-sdk-base`. `chiliz` and `chiliz-spicy-testnet` are gone from the wallets OpenAPI spec in
`@crossmint/wallets-sdk`.

Migration: use a supported chain. Code that passes `chiliz` no longer compiles. At runtime, common display-name and
chain-ID lookups return `undefined`.
