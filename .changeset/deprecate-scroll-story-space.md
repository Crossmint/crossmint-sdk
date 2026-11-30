---
"@crossmint/common-sdk-base": patch
"@crossmint/wallets-sdk": patch
"@crossmint/client-sdk-base": patch
"@crossmint/client-sdk-smart-wallet": patch
"@crossmint/client-sdk-react-ui": patch
---

Remove the deprecated Scroll, Story and Space chains (`scroll`, `scroll-sepolia`, `story`, `story-testnet`, `space`, `space-testnet`) from the SDK.

The chain names are removed from `EVMBlockchain`, `EVMBlockchainTestnet` and from the
`BLOCKCHAIN_TO_COPY_NAME` and `BLOCKCHAIN_TO_CHAIN_ID` maps in `@crossmint/common-sdk-base`.
`@crossmint/wallets-sdk` and `@crossmint/client-sdk-smart-wallet` no longer list them as smart-wallet chains,
and they are gone from the wallets OpenAPI spec and the hosted checkout order types.

Migration: use a supported chain. Code that passes one of these names no longer compiles. At runtime,
wallet-chain validation throws an `InvalidChainError`, and common display-name and chain-ID lookups return `undefined`.

Embedded checkout: when the checkout connects the buyer's wallet itself and still offers a crypto payment on one of these chains, the payment now fails with `Chain <chain> is not supported` instead of asking the wallet to switch to an undefined network. With a custom `payer`, the chain still goes to `payer.handleChainSwitch` unchanged.
