# @crossmint/common-sdk-base

## 0.14.0

### Minor Changes

- 2c57e32: Android device signers now throw `DeviceKeystoreUnavailableError` when the Android Keystore refuses to sign with a key that it still holds, instead of a generic native error. The key is kept: a restart usually fixes this, so ask the user to restart the device. The error's `details` carry the Keystore's error code and retry advice for diagnosis.

## 0.13.8

### Patch Changes

- cc6549c: Remove the deprecated Chiliz chain (`chiliz`) from the SDK.

  The chain name is removed from `EVMBlockchain` and from the `BLOCKCHAIN_TO_COPY_NAME` and `BLOCKCHAIN_TO_CHAIN_ID` maps
  in `@crossmint/common-sdk-base`. `chiliz` and `chiliz-spicy-testnet` are gone from the wallets OpenAPI spec in
  `@crossmint/wallets-sdk`.

  Migration: use a supported chain. Code that passes `chiliz` no longer compiles. At runtime, common display-name and
  chain-ID lookups return `undefined`.

## 0.13.7

### Patch Changes

- e0655ed: Remove the deprecated Mantle chain (`mantle`, `mantle-sepolia`) from the SDK.

  The chain names are removed from `EVMBlockchain`, `EVMBlockchainTestnet` and from the
  `BLOCKCHAIN_TO_COPY_NAME` and `BLOCKCHAIN_TO_CHAIN_ID` maps in `@crossmint/common-sdk-base`.
  `@crossmint/wallets-sdk` no longer lists Mantle as a smart-wallet chain, and it is gone from the wallets OpenAPI spec.

  Migration: use a supported chain. Code that passes `mantle` or `mantle-sepolia` no longer compiles. At runtime,
  wallet-chain validation throws an `InvalidChainError`, and common display-name and chain-ID lookups return `undefined`.

## 0.13.6

### Patch Changes

- 2ed80e2: Remove the deprecated Scroll, Story and Space chains (`scroll`, `scroll-sepolia`, `story`, `story-testnet`, `space`, `space-testnet`) from the SDK.

  The chain names are removed from `EVMBlockchain`, `EVMBlockchainTestnet` and from the
  `BLOCKCHAIN_TO_COPY_NAME` and `BLOCKCHAIN_TO_CHAIN_ID` maps in `@crossmint/common-sdk-base`.
  `@crossmint/wallets-sdk` and `@crossmint/client-sdk-smart-wallet` no longer list them as smart-wallet chains,
  and they are gone from the wallets OpenAPI spec and the hosted checkout order types.

  Migration: use a supported chain. Code that passes one of these names no longer compiles. At runtime,
  wallet-chain validation throws an `InvalidChainError`, and common display-name and chain-ID lookups return `undefined`.

  Embedded checkout: when the checkout connects the buyer's wallet itself and still offers a crypto payment on one of these chains, the payment now fails with `Chain <chain> is not supported` instead of asking the wallet to switch to an undefined network. With a custom `payer`, the chain still goes to `payer.handleChainSwitch` unchanged.

## 0.13.5

### Patch Changes

- b0c2af7: `CrossmintAgentCardAuthorization`, `OrderIntentVerification` and `CrossmintCvcRecollection` now send SDK logs to Crossmint for each step of the card authorization (start, order intent created, rail selected, verification started, succeeded, failed or abandoned, authorized). The logs carry ids and error types only, never card data, JWTs or keys. In the browser, SDK logs still waiting to be sent are now sent when the page is closed.

## 0.13.4

### Patch Changes

- a089de2: Keep signing keys and session credentials out of application logs. `wallet.signer` no longer exposes key material or the session JWT and API key to `console.log`, `util.inspect` or `JSON.stringify`: Solana and Stellar server signers and email and phone signers now hold them in private class fields. The SDK logger now also redacts compound key names (such as `serverSecret`, `privateKeyHex`, `seed`, `mnemonic` and `keyBytes`), replaces values nested deeper than its redaction limit with `[TRUNCATED]`, and redacts log calls made before the logger is initialized.

## 0.13.3

### Patch Changes

- 225e9e9: Mask emails and phone numbers in SDK logs, for example `email:a***@example.com` and `phone:+1***4567`.

## 0.13.2

### Patch Changes

- d3b62df: OAuth login in the React Native SDK now uses PKCE. The SDK sends a code challenge when the login starts and the matching verifier when it redeems the one-time secret.

## 0.13.1

### Patch Changes

- 77b8398: Remove the deprecated Sei chains (`sei-pacific-1` and `sei-atlantic-2-testnet`) from the chain types, the smart wallet chain lists, the wallets OpenAPI spec and the hosted checkout order types. The SEI token (`CryptoCurrency.SEI`) stays.
- d170b2d: Stop leaking server signer secrets through wallet signer-config mismatch errors. `compareSignerConfigs` no longer compares or echoes `secret` fields (or runtime callbacks), and its error message names only the mismatching field. A server recovery signer is matched by the address its secret derives to: on an existing wallet, a secret that derives to none of the wallet's server recovery signers is now rejected instead of passing a type-only match. The SDK logger now also scrubs known secret shapes (server signer master secrets, JWTs, Crossmint API keys) from error messages, stack traces and log messages before they reach the log sinks.

## 0.13.0

### Minor Changes

- 3b7b27b: Stop installing viem and @solana/web3.js with `@crossmint/common-sdk-base`. viem was unused, and @solana/web3.js was only needed for the `VersionedTransaction` type in the external wallet signer configs. This removes the vulnerable Solana dependency tree (stream-json, uuid) from packages that only need the shared base, such as the server and auth SDKs.

  The external wallet signer config types (`ExternalWalletSignerConfig`, `SolanaExternalWalletSignerConfig`, `EvmExternalWalletSignerConfig`, `StellarExternalWalletSignerConfig`) now live in `@crossmint/wallets-sdk`, which already exported them. Import them from `@crossmint/wallets-sdk` instead of `@crossmint/common-sdk-base`.

### Patch Changes

- 0ee57ff: Verify API key signatures with `@noble/ed25519` instead of `tweetnacl`. This cuts about 20 KB (minified) from every app that validates an API key, such as the protected input and payment method management components. `@noble/ed25519` is inlined into the build so the CommonJS output still works on older Node versions.

## 0.12.5

### Patch Changes

- 773ce20: Update the React checkout wallet connectors and chain dependencies to reduce vulnerable transitive dependencies in consumer installations. Upgrade Dynamic to the version 4 LTS security update, Sui within version 1, and viem within version 2 without changing the SDK's public API.

## 0.12.4

### Patch Changes

- 523fa26: Remove the Abstract chain (`abstract`, `abstract-testnet`) from the SDK.

  The Abstract network shuts down on December 15, 2026, and Crossmint no longer supports it.

  The chain names are removed from `EVMBlockchain`, `EVMBlockchainTestnet` and from the
  `BLOCKCHAIN_TO_COPY_NAME` and `BLOCKCHAIN_TO_CHAIN_ID` maps in `@crossmint/common-sdk-base`.
  `@crossmint/wallets-sdk` no longer lists them as smart-wallet chains, so `Chain`,
  `EVMSmartWalletChain` and `validateChainForEnvironment` reject them.

  Migration: use a supported chain, and move assets off Abstract before December 15, 2026.
  Code that passes one of these names no longer compiles. At runtime, wallet-chain validation
  throws an `InvalidChainError`, and common display-name and chain-ID lookups return `undefined`.

## 0.12.3

### Patch Changes

- bc9f0b4: ConsoleSink now emits a single self-contained string with the serialized context instead of passing the context object as a second console argument, so text-based console consumers (Playwright, Sentry breadcrumbs, log shippers) no longer see `JSHandle@object`.

## 0.12.2

### Patch Changes

- 07b7a8c: Remove the deprecated chains from the SDK.

  These chains are no longer supported. The SDK no longer accepts them:

  - Mode (`mode`, `mode-sepolia`)
  - Plume (`plume`, `plume-testnet`)
  - World Chain (`world-chain`, `world-chain-sepolia`)
  - Astar zkEVM (`astar-zkevm`)
  - zKatana (`zkatana`) and zKyoto (`zkyoto`)
  - The Goerli testnets (`ethereum-goerli`, `base-goerli`, `optimism-goerli`, `zora-goerli`)
  - Polygon Mumbai (`polygon-mumbai`)

  The chain names are removed from `EVMBlockchain`, `EVMBlockchainTestnet` and from the
  `BLOCKCHAIN_TO_COPY_NAME` and `BLOCKCHAIN_TO_CHAIN_ID` maps in `@crossmint/common-sdk-base`.
  `@crossmint/wallets-sdk` no longer lists them as smart-wallet chains, so `Chain`,
  `EVMSmartWalletChain` and `validateChainForEnvironment` reject them.

  Migration: use a supported chain. Code that passes one of these names no longer compiles.
  Runtime behavior depends on the package: wallet-chain validation throws an `InvalidChainError`,
  NFT detail URL generation throws a generic `Error`, and common display-name and chain-ID
  lookups return `undefined`.

## 0.12.1

### Patch Changes

- 6f5e26e: Sign Solana approvals from `pendingApproval.message` instead of rebuilding the payload with `VersionedTransaction.deserialize(...).message.serialize()`, which throws `Reached end of buffer unexpectedly` on a version-1 transaction. The bytes signed are unchanged for version 0.

  Solana delegated signers accept a new optional `onSignBytes` callback, base58 payload in and base58 signature out. Version-1 approvals route to it, because `@solana/web3.js` cannot serialize a version-1 message for `onSign`. Version 0 and legacy still use `onSign`.

  Choosing the approval payload moves from `wallet.ts` to `ChainAdapter.signApproval`.

## 0.12.0

### Minor Changes

- 0db7d3f: Add Arc, Avalanche, Avalanche Fuji, Celo, Celo Sepolia, Robinhood Chain and Robinhood Chain Testnet as supported smart wallet chains, matching the chains supported by the Wallets REST API.

## 0.11.0

### Minor Changes

- 9604fec: Surface authentication failures (e.g. expired JWTs) from `wallet.approve` and transaction/signature polling instead of masking them behind generic `wallet:no-transaction` / `wallet:no-signature` errors. When the API responds with an auth error code, the SDK now throws a typed `JWTExpiredError` (carrying `expiredAt`), `JWTInvalidError`, `JWTDecryptionError`, `JWTIdentifierError`, or `NotAuthorizedError`.

  The canonical auth error classes now live in `@crossmint/common-sdk-base` and are re-exported from `@crossmint/client-sdk-base` and `@crossmint/wallets-sdk`, so `instanceof` checks work across packages. `client-sdk-base`'s `APIErrorService` also now maps the correct backend identifier code (`ERROR_JWT_IDENTIFIER_ERROR`) and handles `ERROR_JWT_AUDIENCE_MISMATCH`.

### Patch Changes

- e3f04e6: Expose structured error details for failed wallet loads/creations so integrators can distinguish a permanent geo-block from a transient network failure.

  `ApiClient.makeRequest` now throws a typed `ApiClientError` (carrying HTTP `status` and body) for any non-`ok` response whose body is not JSON — e.g. a Cloudflare 403 geo-block returning HTML — instead of letting callers hit an opaque `SyntaxError` from `.json()`. JSON 4xx responses are still passed through unchanged.

  The wallet context now exposes an `error` field alongside `status`:

  ```ts
  error: { code: "region-blocked" | "network" | "unknown"; status?: number; message: string } | null
  ```

  A 403 whose body carries the Cloudflare country/region-ban signature (error 1009) maps to `region-blocked` (permanent, don't retry); fetch rejects/timeouts, 5xx, and 429 map to `network` (transient, retryable); everything else (including other 403s) is `unknown`. `getOrCreateWallet`'s auto-retry loop is gated on `region-blocked` so it no longer hammers a permanently region-blocked endpoint.

## 0.10.2

### Patch Changes

- 8589cc6: Add server signer sensitive fields (derivedKeyBytes, secretKey, keypair) to the SENSITIVE_KEYS redaction set so they are masked in log output.

## 0.10.1

### Patch Changes

- dd7bc0c: Increase redactValue threshold from 8 to 20 chars to prevent near-full exposure of short sensitive values

## 0.10.0

### Minor Changes

- 02ac7bc: Remove deprecated customAuth (experimental_customAuth, experimental_setCustomAuth, CustomAuth type) from the SDK. All authentication now uses the setJwt/crossmint.jwt pattern instead.

### Patch Changes

- 02ac7bc: Add client-side validation for recipient addresses in wallet.send(). Invalid addresses now throw an `InvalidAddressError` immediately instead of making a round-trip to the server.

## 0.10.0-beta.1

### Patch Changes

- 4e5bc75: Add client-side validation for recipient addresses in wallet.send(). Invalid addresses now throw an `InvalidAddressError` immediately instead of making a round-trip to the server.

## 0.10.0-beta.0

### Minor Changes

- 9b9f9db: Remove deprecated customAuth (experimental_customAuth, experimental_setCustomAuth, CustomAuth type) from the SDK. All authentication now uses the setJwt/crossmint.jwt pattern instead.

## 0.9.20

### Patch Changes

- ec44b25: Fix handshake timeout race condition on low-end Android devices by triggering handshake on frame-ready signal instead of onLoadEnd. Add dead WebView recovery with handshake state reset. Throw structured ApiClientError on 5xx responses instead of crashing on HTML error pages.

## 0.9.19

### Patch Changes

- 803e351: Add Tempo mainnet chain support

## 0.9.18

### Patch Changes

- f5bcec1: update tempo testnet details

## 0.9.17

### Patch Changes

- 27194e5: Add "silent" option to consoleLogLevel to suppress all console output while maintaining Datadog logging
- 4dc0dbf: Add JSDoc comments to CrossmintConfig type

## 0.9.16

### Patch Changes

- 4eb0dc6: Add configurable consoleLogLevel prop to CrossmintProvider for filtering console output while maintaining full Datadog logging

## 0.9.15

### Patch Changes

- 944f239: Add logging to WithLoggerContext decorator: logs parameters before function call, result on success, and error before throwing

## 0.9.14

### Patch Changes

- e8e63c0: Use datadog logger through http request instead of specific platform library

## 0.9.13

### Patch Changes

- a4dee5e: change tempo currency

## 0.9.12

### Patch Changes

- b6e4d15: Support tempo testnet

## 0.9.11

### Patch Changes

- be241bd: Supporting arc testnet

## 0.9.10

### Patch Changes

- e973bc2: Added SDK Datadog Logger
- 25ad566: Updates dependencies

## 0.9.9

### Patch Changes

- 978420c: Updates React to patched version

## 0.9.8

### Patch Changes

- dcbfab4: bump for payment method management

## 0.9.7

### Patch Changes

- fb1cfdb: Adds Plume to supported chains

## 0.9.6

### Patch Changes

- 1080158: Add @solana/web3.js as peer dependency to resolve VersionedTransaction type mismatches. Users with different @solana/web3.js versions will now use the exact SDK version (1.98.1) to ensure type compatibility.

## 0.9.5

### Patch Changes

- 04c5808: Removing apex and boss

## 0.9.4

### Patch Changes

- 2be90b6: Adds Flow chain

## 0.9.3

### Patch Changes

- 6960177: Adding more payment error codes

## 0.9.2

### Patch Changes

- 52791f9: patch bumped @solana/web3.js

## 0.9.1

### Patch Changes

- 74a6281: Stellar SDK support

## 0.9.0

### Minor Changes

- bb25455: Add support for new blockchain chains including Abstract, ApeChain, Mantle, Scroll, Sei, Curtis, and World Chain variants

### Patch Changes

- bb25455: Adds more chains

## 0.8.5

### Patch Changes

- 4ea912c: SMS signer

## 0.8.4

### Patch Changes

- fa8da3f: fix: world-chain string

## 0.8.3

### Patch Changes

- 174d730: checkout: order metadata

## 0.8.2

### Patch Changes

- dabb284: Fix createOnLogin wallet types based on chain

## 0.8.1

### Patch Changes

- 38abd83: Fixed issue with jwt not being set correctly

## 0.8.0

### Minor Changes

- 9481d6c: Add shared types and utilities to support consolidated wallet providers

## 0.7.2

### Patch Changes

- d924fda: Support new extension-id header to run in Browser Extensions

## 0.7.1

### Patch Changes

- 34d723f: Renames to experimental_customAuth as we're still figuring it out

## 0.7.0

### Minor Changes

- f46d3d7: Adds user to crossmint instance with jwt and email

## 0.6.0

### Minor Changes

- d081ac9: Added utility functions for address validation: `isValidEvmAddress`, `isValidSolanaAddress`, and `isValidAddress`

## 0.5.1

### Patch Changes

- 8e4d900: Add support for world-chain

## 0.5.0

### Minor Changes

- e597884: Remove support for Cardano

## 0.4.2

### Patch Changes

- edc4198: api client: sdk meta headers

## 0.4.1

### Patch Changes

- 150a68a: Adds Shape

## 0.4.0

### Minor Changes

- 89deaad: Support app id header in crossmint requests

## 0.3.4

### Patch Changes

- 952630a: Adding boss

## 0.3.3

### Patch Changes

- 4702bda: - Add Mode and Mode Sepolia chains
  - Add Crossmint SDK errors

## 0.3.2

### Patch Changes

- 940add8: Adding chiliz

## 0.3.1

### Patch Changes

- e267c9f: chore: remove source maps

## 0.3.0

### Minor Changes

- 8f738d0: Removes refreshToken from Crossmint

## 0.2.0

### Minor Changes

- 584cd20: Adds queueTask util to run tasks at a specific time

## 0.1.4

### Patch Changes

- 30f42da: @crossmint/client-sdk-auth-core:

  - Removed CrossmintAuthProvider and all React-related functionality

  @crossmint/client-sdk-react-ui:

  - Added CrossmintAuthProvider

  @crossmint/common-sdk-base:

  - Added helper function for API key validation
  - Added helper function for getting base URL

  @crossmint/client-sdk-base:

  - Removed helper function for API key validation
  - Removed helper function for getting base URL

- 456daec: ## @crossmint/common-sdk-base

  - added helper fn for api key validation and getting base url

  ## @crossmint/client-sdk-base

  - removed helper fn for api key validation and getting base url

  ## @crossmint/client-sdk-vanilla-ui

  - bumped LIB_VERSION from 1.1.13 to 1.1.15

## 0.1.3

### Patch Changes

- 3865983: Add `appearance` prop to improve UI customization:

  - `@crossmint/common-sdk-base`: Added two fields to `UIConfigColors`: inputBackground and buttonBackground
  - `@crossmint/client-sdk-auth-core`: Implement `appearance` prop functionality
  - `@crossmint/client-sdk-react-ui`: Integrate `appearance` prop for UI components

  This change allows for better customization of the UI across all packages that depend on these modules.

## 0.1.2

### Patch Changes

- 8f56ddf: Make getEnvironmentForKey public

## 0.1.1

### Patch Changes

- 12b5eac: internal improvements

## 0.1.0

### Minor Changes

- a9b57fa: Release with added API client classes
