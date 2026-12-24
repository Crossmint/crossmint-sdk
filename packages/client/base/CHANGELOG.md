# @crossmint/client-sdk-base

## 5.5.0

### Minor Changes

- 0f38958: Payment method management, CVC recollection and embedded checkout can keep `jwt` and `clientSecret` out of their iframe URLs, where CDN and proxy logs could store them.

  - `client-sdk-base`: the three services' `iframe.getUrl(props, options)` take `{ auth: "message" }`. With it, the URL has no `jwt` and no `clientSecret`, and it has `auth=message` when a credential exists. Embedded checkout also takes `authRevision`. Without the option, `getUrl` returns the same URL as before, so direct callers are not affected. To move off URL credentials, pass the option and call `provideIframeAuth(client, () => ({ jwt, clientSecret }))` from `@crossmint/client-sdk-window` once the client is created.
  - `client-sdk-react-ui`: behavior change: `CrossmintPaymentMethodManagement`, `CrossmintCvcRecollection` and `CrossmintEmbeddedCheckout` use message auth. They send the credentials over `postMessage` (`auth:set`) and reload the iframe when the credentials change. A guest checkout, with no credential, loads as before.
  - `client-sdk-react-ui`: when a component sends credentials and the iframe does not ask for them (`auth:required`) within 10 seconds of `load`, or 15 seconds when no `load` was seen, the component logs the error once. It does not call `onError`: a page that asked before the component listened still gets the credentials, so the form can work. Embedded checkout watches each new document, also when a prop other than the credentials changes the URL.

### Patch Changes

- Updated dependencies [6d138b1]
  - @crossmint/client-sdk-window@1.3.0

## 5.4.3

### Patch Changes

- Updated dependencies [2c57e32]
  - @crossmint/common-sdk-base@0.14.0

## 5.4.2

### Patch Changes

- Updated dependencies [cc6549c]
  - @crossmint/common-sdk-base@0.13.8

## 5.4.1

### Patch Changes

- 8abf100: Upgrade zod from 3.22.4 to 4.6.7 (GHSA-mrhx-c7xc-m3w5).
- Updated dependencies [e0655ed]
- Updated dependencies [8abf100]
  - @crossmint/common-sdk-base@0.13.7
  - @crossmint/client-sdk-window@1.2.1

## 5.4.0

### Minor Changes

- 38e5121: Payment method management: `ref.submit({ billingDetails: { address } })` saves a new card with a billing address collected by the host, for forms mounted with `fields.billingDetails.address: false`. The buyer can change the address without reloading the iframe until the card is saved. An address that does not match `PaymentMethodSubmitBillingAddress` resolves `invalid` / `invalid_billing_address` instead of timing out.

### Patch Changes

- 2ed80e2: Remove the deprecated Scroll, Story and Space chains (`scroll`, `scroll-sepolia`, `story`, `story-testnet`, `space`, `space-testnet`) from the SDK.

  The chain names are removed from `EVMBlockchain`, `EVMBlockchainTestnet` and from the
  `BLOCKCHAIN_TO_COPY_NAME` and `BLOCKCHAIN_TO_CHAIN_ID` maps in `@crossmint/common-sdk-base`.
  `@crossmint/wallets-sdk` and `@crossmint/client-sdk-smart-wallet` no longer list them as smart-wallet chains,
  and they are gone from the wallets OpenAPI spec and the hosted checkout order types.

  Migration: use a supported chain. Code that passes one of these names no longer compiles. At runtime,
  wallet-chain validation throws an `InvalidChainError`, and common display-name and chain-ID lookups return `undefined`.

  Embedded checkout: when the checkout connects the buyer's wallet itself and still offers a crypto payment on one of these chains, the payment now fails with `Chain <chain> is not supported` instead of asking the wallet to switch to an undefined network. With a custom `payer`, the chain still goes to `payer.handleChainSwitch` unchanged.

- Updated dependencies [2ed80e2]
  - @crossmint/common-sdk-base@0.13.6

## 5.3.1

### Patch Changes

- 61b5f6b: CrossmintPaymentMethodManagement: the billing address suggestions open below the address field in their own iframe, over the page, instead of being squeezed inside the form.

## 5.3.0

### Minor Changes

- 01bd7e4: `CrossmintAgentCardAuthorization` and `OrderIntentVerification` take an optional `openRedirect(uri)` prop. When it is set, the Mastercard verification page opens through the host instead of `window.open`. Use it when the component runs in a mobile WebView: open `uri` in `ASWebAuthenticationSession` (iOS) or Chrome Custom Tabs (Android), so Mastercard recognizes the device and verifies the existing passkey instead of asking for a new one. Do not close that browser from `onAuthorized` or `onVerificationComplete`: they can fire while Mastercard still offers to save a passkey. `openRedirect` can return a promise that resolves when the browser closes, including a dismissal (for example `openAuthSessionAsync` in `expo-web-browser`, not `openBrowserAsync`, which resolves when the tab opens on Android), and rejects only when the browser cannot open; if the order intent is not verified 10 seconds later, the component reports the error at once instead of after 5 minutes, and the buyer can try again. `@basis-theory/web-agentic` is now 1.4.1.

## 5.2.2

### Patch Changes

- Updated dependencies [b0c2af7]
  - @crossmint/common-sdk-base@0.13.5

## 5.2.1

### Patch Changes

- Updated dependencies [a089de2]
  - @crossmint/common-sdk-base@0.13.4

## 5.2.0

### Minor Changes

- 8141911: `CrossmintPaymentMethodManagement` takes a `locale` prop, like the checkout, offramp and identity verification components. `Locale` adds `fr-CA` (Canadian French), so every component that takes a `locale` accepts it.

### Patch Changes

- c63b063: `CrossmintCheckoutProvider` now accepts order updates only from the checkout window that the SDK opened, and ignores updates with a bad shape. The hosted checkout service's `createWindow` now returns the window it opens.

## 5.1.0

### Minor Changes

- 95d83ab: payment-method-management: behaviour change: the add-card form of `CrossmintPaymentMethodManagement` collects a billing address by default.

  - `fields.billingDetails.address` now defaults to `true`. Issuers approve more cards that carry a billing address.
  - A host that passes no `fields` (or `fields` without `billingDetails.address`) now shows the address form, and `onChange` reports `complete: false` until the buyer fills it in.
  - Pass `fields: { billingDetails: { address: false } }` to keep the previous behaviour and save cards without a billing address.
  - `defaultValues.billingDetails.address` now applies without `fields`, because the form collects an address by default.

## 5.0.0

### Major Changes

- a55b5e4: BREAKING: `CrossmintPaymentMethodManagement` no longer renders a built-in submit button. The `hideSubmitButton` prop is removed — the component always asks the host to submit via `ref.submit()`, which must be wired to your own button. The iframe no longer draws the message of an `invalid` or `failed` submit: show the `message` that `ref.submit()` returns. Field errors stay in the iframe.

  `CrossmintPaymentMethodManagement` adds `onReady` and `onChange({ mode, empty, complete })`, like Stripe's `ready` and `change` events, so your button can stay disabled until a submit can succeed. `invalid`, `failed` and `unavailable` submit results now carry a `code` (for example `incomplete_card`, `save_failed`, `timeout`); a code the component does not know becomes `unknown`. The code lists are exported as `PAYMENT_METHOD_SUBMIT_INVALID_CODES`, `PAYMENT_METHOD_SUBMIT_FAILED_CODES` and `PAYMENT_METHOD_SUBMIT_UNAVAILABLE_CODES`.

## 4.8.0

### Minor Changes

- cd18fde: payment-method-management: add `defaultValues.billingDetails.address`, the starting values of the add-card billing address.

  - `defaultValues?: { billingDetails?: { address?: { country?, line1?, line2?, city?, stateOrRegion?, postalCode? } } }` — same `billingDetails` shape as `fields`, with the field names of `card.billing.address`. The buyer can edit every value. `null` or an empty string means no default for that field. The form uses them only when `fields.billingDetails.address` collects an address.
  - The iframe validates each value: it ignores an invalid value with a console warning and keeps the others. `country` must be an uppercase ISO 3166-1 alpha-2 code; without it, the form starts in the US. `stateOrRegion` must be an exact ISO 3166-2 subdivision code of that country, without the country prefix: `"FL"`, not `"US-FL"` or `"Florida"`.
  - Like Stripe.js, the SDK throws when `defaultValues`, `billingDetails` or `address` is not an object (an array, a string), or when an address field is not a string or `null`. `null` at any level means no default. Class instances pass. The SDK logs a warning for an unknown key and drops the key, so only known keys reach the iframe URL.
  - The values travel in the iframe URL. A change after mount reloads the iframe, so pass stable values.

### Patch Changes

- Updated dependencies [225e9e9]
  - @crossmint/common-sdk-base@0.13.3

## 4.7.2

### Patch Changes

- Updated dependencies [d3b62df]
  - @crossmint/common-sdk-base@0.13.2

## 4.7.1

### Patch Changes

- 77b8398: Remove the deprecated Sei chains (`sei-pacific-1` and `sei-atlantic-2-testnet`) from the chain types, the smart wallet chain lists, the wallets OpenAPI spec and the hosted checkout order types. The SEI token (`CryptoCurrency.SEI`) stays.
- 9b0c0cc: Document `CrossmintEmbeddedOfframp`, its props, statuses, error reasons and payer, so the offramp React and React Native SDK references can be generated from source.
- Updated dependencies [77b8398]
- Updated dependencies [d170b2d]
  - @crossmint/common-sdk-base@0.13.1

## 4.7.0

### Minor Changes

- 7c5ece0: Add CrossmintEmbeddedOfframp: an embedded stablecoin to fiat offramp driven by a server-minted offramp session, with createCrossmintWalletSigner for Crossmint wallets.
  Set `fill` to make it fill its container's height instead of sizing to the content.
- 712a06a: payment-method-management: add `fields.billingDetails.address` and surface `card.billing` on the emitted card method.

  - `fields?: { billingDetails?: { address?: boolean | { line2?: PaymentMethodBillingAddressLine2 } } }` — optional fields of the add-card form, in Stripe's `billingDetails` shape so new fields need no new prop. `address: true` requires a valid billing address before the card saves, for built-in and `ref.submit()` submissions alike. An object collects it too and configures address line 2: `"optional"` (default, same as `true`), `"required"`, or `"hidden"`. Applies to cards only.
  - `CrossmintCardPaymentMethod.card.billing` — optional billing details (`name`, `address`, `phone`) the card was saved with, surfaced on `onPaymentMethodSelected` and `submit()` results via the new `CrossmintPaymentMethodBillingDetails` / `CrossmintPaymentMethodBillingAddress` types.

  Requires the matching iframe release (Paella-Labs/crossbit-main#33078; the `line2` object form also needs Paella-Labs/crossbit-main#33171): the flag is a no-op until it is deployed.

### Patch Changes

- 754047d: Remove dependencies the packages do not import: `exponential-backoff` and `uuid` from `@crossmint/client-sdk-base`, `zod` from `@crossmint/client-signers-cryptography`, and `bs58`, `lodash.clonedeep`, `lodash.isequal` and `zod` from `@crossmint/client-sdk-react-native-ui`.
- ac38a8a: Remove dependencies the packages do not import: `lodash.isequal` and `@types/lodash.isequal` from `@crossmint/client-sdk-react-ui`, and `@types/uuid` from `@crossmint/client-sdk-base`.

## 4.6.1

### Patch Changes

- 9705007: Document the JWT sources supported by payment-method management. Crossmint Auth JWTs are not supported.

## 4.6.0

### Minor Changes

- 0be2c42: `CrossmintCvcRecollection` can be submitted from your own button.

  - New `ref`: `ref.current.submit()` resolves with `CvcRecollectionSubmitResult`: `complete` (the new CVC was stored; `onComplete` also fired), `invalid` (the component shows the field error), `failed` (retryable, with a message), `refused` (terminal, with the same `reason`/`message` `onError` reported) or `unavailable` (the component is not ready or did not answer). It never rejects. A call while one is in flight returns the same promise; after `complete`, submitting again returns `complete` without updating the vault twice.
  - New `hideSubmitButton` prop (default `false`): the component renders no Confirm button. Nothing changes for hosts that do not pass it; `onComplete` and `onError` keep firing, including for submits started by `submit()`.
  - `@crossmint/client-sdk-react-ui` now exports `CrossmintCvcRecollectionRef` and `CvcRecollectionSubmitResult`.

  Pending submits resolve as `superseded` when the card, iframe configuration, or connection changes, or the component unmounts. The connection and handshake start on mount — so `submit()` also works if the iframe `load` event was missed (SSR/hydration) — and each later iframe reload establishes a fresh handshake before submitting. An iframe result with an unrecognized status resolves as `failed` instead of hanging until the timeout. Superseding a submit does not cancel an update already started on the server; after a timeout the update may still have completed, `onComplete` fires if it did, and submitting again returns the outcome.

  Requires the updated `/sdk/unstable/cvc-recollection` iframe (crossbit-main); against an older frame `submit()` resolves `unavailable` after the timeout.

## 4.5.0

### Minor Changes

- 8441595: `CrossmintPaymentMethodManagement` can be submitted from your own button.

  - New `ref`: `ref.current.submit()` resolves with `PaymentMethodSubmitResult`: `selected` or `saved` with the payment method, `invalid` (the component shows the field error), `failed` (retryable, with a message) or `unavailable` (the component is not ready or did not answer). It never rejects. A call while one is in flight returns the same promise.
  - New `hideSubmitButton` prop (default `false`): the component renders no Save/Continue button. Nothing changes for hosts that do not pass it; `onPaymentMethodSelected` keeps firing on every save or selection, including those started by `submit()`.
  - `@crossmint/client-sdk-react-ui` now exports `CrossmintPaymentMethodManagementProps`, `CrossmintPaymentMethodManagementRef`, `CrossmintPaymentMethod` and `PaymentMethodSubmitResult`.

  Pending submits resolve as `superseded` when the buyer, iframe configuration, or connection changes, or the component unmounts. The connection and handshake start on mount — so `submit()` also works if the iframe `load` event was missed (SSR/hydration) — and each later iframe reload establishes a fresh handshake before submitting. An iframe result with an unrecognized status resolves as `failed` instead of hanging until the timeout. Superseding a submit does not cancel a save already started on the server; after a timeout the save may still have completed, `onPaymentMethodSelected` fires if it did, and submitting again returns the same method.

### Patch Changes

- Updated dependencies [0ee57ff]
- Updated dependencies [3b7b27b]
  - @crossmint/common-sdk-base@0.13.0

## 4.4.0

### Minor Changes

- 2ed2e02: `Currency` and the `Order` type now include `mxn` and `xcd`, which card payments accept.

  You can set one of them as `payment.fiat.defaultCurrency` on embedded or hosted checkout without a type cast, and orders priced in them type-check. A currency must be enabled for your project before orders can use it.

### Patch Changes

- Updated dependencies [773ce20]
  - @crossmint/common-sdk-base@0.12.5

## 4.3.0

### Minor Changes

- 4ab8408: `CrossmintIdentityVerification` supports the Crossmint verification flow and takes an `appearance` prop.

  - `IdentityVerificationCredentials` now also has the session shape `{ verificationId, clientSecret, deviceSessionKey? }`, which an order carries when it uses the Crossmint verification flow. Pass the credentials through as they come. TypeScript code that reads `credentials.inquiryId` must first check for `"provider" in credentials`.
  - New `appearance` prop: embedded checkout's appearance object. The flow reads light or dark from `variables.colors.backgroundPrimary`.
  - Keep the component mounted until `onComplete` or `onCancel`. The order leaves `requires-kyc`, and `useIdentityVerificationCredentials` returns undefined, before the flow shows its result. Handle `onCancel`: the Done button on blocked screens sends it.
  - `@crossmint/client-sdk-react-ui` now exports `CrossmintIdentityVerificationProps`, `IdentityVerificationAppearance`, `IdentityVerificationCredentials`, `IdentityVerificationStatus` and `IdentityVerificationError`.

### Patch Changes

- Updated dependencies [523fa26]
  - @crossmint/common-sdk-base@0.12.4

## 4.2.0

### Minor Changes

- e7905a8: Add individual protected buyer fields with typed field descriptors and per-field
  `ref.collect()` results. The application supplies its buyer JWT and owns labels,
  errors and submission; the existing CrossmintProvider supplies the client API key.

  Replace the password-only `merchantUrl`/`onCreated` interface with `field` and
  `jwt` props plus `collected`, `invalid`, `unavailable` and `superseded` outcomes.
  Protected fields support single-line text, number and integer. Authentication
  travels through the iframe channel rather than its URL; `disabled` and `invalid`
  update through that channel. Add AbortSignal cancellation to window actions so
  pending collection waits settle on authentication changes, reload or unmount.

### Patch Changes

- Updated dependencies [bc9f0b4]
- Updated dependencies [e7905a8]
  - @crossmint/common-sdk-base@0.12.3
  - @crossmint/client-sdk-window@1.2.0

## 4.1.0

### Minor Changes

- 003bee1: Add `createOrderIntentsApi`, which wraps the buyer-JWT order-intent registration and order-intent routes under `/api/unstable` and validates their responses with zod, plus the `CrossmintAgentCardAuthorizationProps`, `AgentCardAuthorizationResult` and `AgentCardAuthorizationError` types that `CrossmintAgentCardAuthorization` will use. `OrderIntent` gains an optional `merchant`.
- bb9ccf4: Add `selectCardRail` (the deterministic card rail policy behind `CrossmintAgentCardAuthorization`: `agentic-token`/`vic` with a `card` credential format, then `agentic-token`/`agentpay`, then `encrypted-card`, skipping rails in error), `findCardRail`, `toAgentCardRail`, `needsOrderIntentRegistration`, and `toAgentCardPaymentMethodSummary`, which reduces a selected card to id, brand and last4 and strips `card.source`.
- 3cecef1: Add the `CrossmintProtectedInputProps` type, the `protected-input:created` / `protected-input:error` / `ui:height.changed` event schemas, the `ProtectedInputCreated` and `ProtectedInputError` types, and `createProtectedInputService`, which builds the URL of the hosted `/sdk/unstable/protected-input` page and opens the iframe channel to it. These back the `CrossmintProtectedInput` React component.

### Patch Changes

- 2bdb870: Export `CrossmintCvcRecollectionProps`, `CvcRecollectionError` and `PaymentMethodManagementAppearance` from `@crossmint/client-sdk-react-ui`, and document when to render `CrossmintCvcRecollection` (rail `pending_cvc_recollection` or mint-time 409 `ORDER_INTENT_CVC_RECOLLECTION_REQUIRED`), the `retriable` contract of its errors, and that its appearance `fontSizeUnit`/`spacingUnit` are multiplier units unlike `VerificationAppearance`.
- 74249cc: Add `verification-refused` to `CvcRecollectionError.reason`: the hosted CVC recollection form reports it (retriable) when Crossmint refuses to confirm the vault write instead of the generic `unknown`.
- b357d97: Remove the remaining deprecated chains from the wallets OpenAPI spec and the checkout order types.

  PR #2074 removed the deprecated chains from the hand-written chain definitions. It did not touch
  `packages/wallets/src/openapi.json` or the checkout `Order` types, so the chain names still reached
  consumers through the generated API client. This completes that work.

  Chains removed: Astar zkEVM, Boss, Coti, Hedera, Lightlink, Mode, Plume, Rari, Soneium, U2U, Viction,
  World Chain, Xai, Zenchain, zKatana, zKyoto, Polygon Mumbai and the Goerli testnets.

  Zora (`zora`, `zora-sepolia`) is unchanged.

  `@crossmint/wallets-sdk` no longer accepts these chains in any request or response type.
  `@crossmint/client-sdk-base` no longer lists them in the order payment-method and chain unions.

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

- Updated dependencies [07b7a8c]
  - @crossmint/common-sdk-base@0.12.2

## 4.0.0

### Major Changes

- ddd0089: Add `CrossmintCvcRecollection`. Render it when an order intent's `encrypted-card` rail reports `status: "pending_cvc_recollection"`; it loads the hosted CVC recollection page and calls `onComplete` once the vault holds a fresh CVC. `OrderIntentEncryptedCardRail.status` is no longer the literal `"active"`: it is now `"active" | "pending_cvc_recollection" | "error"`, so code that narrowed on `"active"` alone must handle the new states.

### Patch Changes

- Updated dependencies [6f5e26e]
  - @crossmint/common-sdk-base@0.12.1

## 3.0.1

### Patch Changes

- Updated dependencies [0db7d3f]
  - @crossmint/common-sdk-base@0.12.0

## 3.0.0

### Major Changes

- ac0d6ad: `OrderIntentRail` is now a union of `agentic-token`, `encrypted-card`, and `spt` rails, matching the order-intent API. Narrow on `rail` before reading `provider`; `OrderIntentVerification` keeps verifying the pending `agentic-token` rail.

## 2.9.0

### Minor Changes

- 65841c5: Update order intent types and verify Basis Theory allowances through `OrderIntentVerification`.

## 2.8.0

### Minor Changes

- cfa9710: Added `identityVerificationHandling` to embedded checkout on web. Setting it to `"external"` stops checkout from rendering the identity verification step, so a merchant can render `CrossmintIdentityVerification` in their own layout using `getIdentityVerificationCredentials(order)`.

  Requires a Crossmint deployment that understands the flag. Against an older one it is ignored, and checkout renders the verification step alongside the merchant's, both against the same inquiry.

- a8b6b60: `identityVerificationHandling` is now accepted by React Native embedded checkout, not web only. Setting it to `"external"` stops checkout from rendering the identity verification step, so you can render `CrossmintIdentityVerification` in your own screen using `getIdentityVerificationCredentials(order)`.

### Patch Changes

- Updated dependencies [7d99607]
- Updated dependencies [cfa9710]
  - @crossmint/client-sdk-window@1.1.1

## 2.7.0

### Minor Changes

- 74f6176: Added `CrossmintIdentityVerification`, a standalone component that renders a Crossmint-hosted identity verification step from an order's `payment.preparation.kyc` credentials.

## 2.6.0

### Minor Changes

- 4028c8b: Added `GlobalMessage` display rule to `EmbeddedCheckoutV3AppearanceRules`.

## 2.5.1

### Patch Changes

- 9604fec: Surface authentication failures (e.g. expired JWTs) from `wallet.approve` and transaction/signature polling instead of masking them behind generic `wallet:no-transaction` / `wallet:no-signature` errors. When the API responds with an auth error code, the SDK now throws a typed `JWTExpiredError` (carrying `expiredAt`), `JWTInvalidError`, `JWTDecryptionError`, `JWTIdentifierError`, or `NotAuthorizedError`.

  The canonical auth error classes now live in `@crossmint/common-sdk-base` and are re-exported from `@crossmint/client-sdk-base` and `@crossmint/wallets-sdk`, so `instanceof` checks work across packages. `client-sdk-base`'s `APIErrorService` also now maps the correct backend identifier code (`ERROR_JWT_IDENTIFIER_ERROR`) and handles `ERROR_JWT_AUDIENCE_MISMATCH`.

- Updated dependencies [e3f04e6]
- Updated dependencies [9604fec]
  - @crossmint/common-sdk-base@0.11.0

## 2.5.0

### Minor Changes

- 02b275e: payment-method-management: add `allowedModes` and `allowedPaymentMethodTypes` props and a `bank-account-us` return variant.

  - `allowedModes?: Array<"new" | "existing">` (default `["new"]`) — which sections render: `"new"` shows the "add new" form, `"existing"` shows the saved-methods list.
  - `allowedPaymentMethodTypes?: ("card" | "bank-account-us")[]` (default `["card"]`).
  - `CrossmintPaymentMethod` is now a discriminated union on `type`. The new `bank-account-us` variant carries only a safe display summary (`paymentMethodId` + `bankAccount: { accountSuffix, bankName, accountType }`); no token id or raw account number.

  Type-breaking for consumers of `onPaymentMethodSelected`: a payment method must now be narrowed on `type` before reading variant-specific fields (e.g. `pm.card` is only valid after `pm.type === "card"`). Existing card-only integrations that already narrow, or that do not read variant fields, are unaffected.

### Patch Changes

- Updated dependencies [2dbcdee]
  - @crossmint/client-sdk-window@1.1.0

## 2.4.2

### Patch Changes

- Updated dependencies [8589cc6]
  - @crossmint/common-sdk-base@0.10.2

## 2.4.1

### Patch Changes

- 4be967b: fix: upgrade uuid from 9.0.1 to 11.1.1 to resolve medium severity vulnerability (GHSA-w5hq-g745-h8pq)

## 2.4.0

### Minor Changes

- 37d0cce: Expose `rules` in `PaymentMethodManagementAppearance` so consumers can override `PrimaryButton`, `Input`, and other element-level styles. The iframe runtime already accepts and merges `rules` correctly; this change removes the public type narrowing that was preventing TypeScript consumers from reaching the lever.

## 2.3.5

### Patch Changes

- Updated dependencies [dd7bc0c]
  - @crossmint/common-sdk-base@0.10.1

## 2.3.4

### Patch Changes

- Updated dependencies [1398b65]
  - @crossmint/client-sdk-window@1.0.10

## 2.3.3

### Patch Changes

- 66afdd1: tweak verification theme colors

## 2.3.2

### Patch Changes

- c5de4b9: verifications: theming

## 2.3.1

### Patch Changes

- 79d0e8f: Change BasisTheory environment type from "sandbox" to "test" to use mock providers instead of real Visa SDK in non-production environments

## 2.3.0

### Minor Changes

- 11f2089: change enrollment + order intent verification interfaces

## 2.2.0

### Minor Changes

- 76099c7: chore: bump client sdk base

## 2.1.0

### Minor Changes

- 2a63ea6: chore: bump to fix versions

## 2.0.3

### Patch Changes

- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
  - @crossmint/common-sdk-base@0.10.0

## 2.0.3-beta.1

### Patch Changes

- Updated dependencies [4e5bc75]
  - @crossmint/common-sdk-base@0.10.0-beta.1

## 2.0.3-beta.0

### Patch Changes

- Updated dependencies [9b9f9db]
  - @crossmint/common-sdk-base@0.10.0-beta.0

## 2.1.0

### Minor Changes

- 402001f: Add orderId + clientSecret support to hosted checkout for pre-created orders

## 2.0.2

### Patch Changes

- Updated dependencies [ec44b25]
  - @crossmint/common-sdk-base@0.9.20

## 2.0.1

### Patch Changes

- Updated dependencies [803e351]
  - @crossmint/common-sdk-base@0.9.19

## 2.0.0

### Major Changes

- 25e989f: vic: verification migration

### Patch Changes

- Updated dependencies [f5bcec1]
  - @crossmint/common-sdk-base@0.9.18

## 1.7.14

### Patch Changes

- Updated dependencies [a356f13]
- Updated dependencies [27194e5]
- Updated dependencies [4dc0dbf]
  - @crossmint/client-sdk-window@1.0.9
  - @crossmint/common-sdk-base@0.9.17

## 1.7.13

### Patch Changes

- Updated dependencies [4eb0dc6]
  - @crossmint/common-sdk-base@0.9.16

## 1.7.12

### Patch Changes

- Updated dependencies [944f239]
  - @crossmint/common-sdk-base@0.9.15

## 1.7.11

### Patch Changes

- Updated dependencies [e8e63c0]
  - @crossmint/common-sdk-base@0.9.14

## 1.7.10

### Patch Changes

- 74009b1: Update @datadog/browser-logs from 4.42.2 to 6.24.1 and update sampleRate to sessionSampleRate for v6 compatibility
- Updated dependencies [cdcec95]
  - @crossmint/client-sdk-window@1.0.8

## 1.7.9

### Patch Changes

- Updated dependencies [a4dee5e]
  - @crossmint/common-sdk-base@0.9.13

## 1.7.8

### Patch Changes

- Updated dependencies [b6e4d15]
  - @crossmint/common-sdk-base@0.9.12

## 1.7.7

### Patch Changes

- Updated dependencies [be241bd]
  - @crossmint/common-sdk-base@0.9.11

## 1.7.6

### Patch Changes

- 25ad566: Updates dependencies
- Updated dependencies [e973bc2]
- Updated dependencies [25ad566]
  - @crossmint/common-sdk-base@0.9.10
  - @crossmint/client-sdk-window@1.0.7

## 1.7.5

### Patch Changes

- 978420c: Updates React to patched version
- Updated dependencies [978420c]
  - @crossmint/client-sdk-window@1.0.6
  - @crossmint/common-sdk-base@0.9.9

## 1.7.4

### Patch Changes

- dcbfab4: bump for payment method management
- Updated dependencies [dcbfab4]
  - @crossmint/common-sdk-base@0.9.8

## 1.7.3

### Patch Changes

- 2cae54d: PaymentMethodManagement: alpha

## 1.7.2

### Patch Changes

- 84d2bfd: Adding order creation failed event
- Updated dependencies [fb1cfdb]
  - @crossmint/common-sdk-base@0.9.7

## 1.7.1

### Patch Changes

- Updated dependencies [1080158]
  - @crossmint/common-sdk-base@0.9.6

## 1.7.0

### Minor Changes

- 105513c: Adding clientSecret attribute to CrossmintEmbeddedCheckoutV3ExistingOrderProps

## 1.6.4

### Patch Changes

- Updated dependencies [1034e0f]
  - @crossmint/client-sdk-window@1.0.5

## 1.6.3

### Patch Changes

- Updated dependencies [b9fd4ed]
  - @crossmint/client-sdk-window@1.0.4

## 1.6.2

### Patch Changes

- Updated dependencies [04c5808]
  - @crossmint/common-sdk-base@0.9.5

## 1.6.1

### Patch Changes

- Updated dependencies [2be90b6]
  - @crossmint/common-sdk-base@0.9.4

## 1.6.0

### Minor Changes

- 40917df: v2 checkout: deprecate

## 1.5.18

### Patch Changes

- Updated dependencies [6960177]
  - @crossmint/common-sdk-base@0.9.3

## 1.5.17

### Patch Changes

- 52791f9: patch bumped @solana/web3.js
- Updated dependencies [52791f9]
  - @crossmint/common-sdk-base@0.9.2

## 1.5.16

### Patch Changes

- Updated dependencies [74a6281]
  - @crossmint/common-sdk-base@0.9.1

## 1.5.15

### Patch Changes

- Updated dependencies [bb25455]
- Updated dependencies [bb25455]
  - @crossmint/common-sdk-base@0.9.0

## 1.5.14

### Patch Changes

- Updated dependencies [2ad2a06]
  - @crossmint/client-sdk-window@1.0.3

## 1.5.13

### Patch Changes

- Updated dependencies [4ea912c]
  - @crossmint/common-sdk-base@0.8.5

## 1.5.12

### Patch Changes

- Updated dependencies [deff029]
- Updated dependencies [220e9c9]
  - @crossmint/client-sdk-window@1.0.2

## 1.5.11

### Patch Changes

- Updated dependencies [99171e9]
- Updated dependencies [689e639]
- Updated dependencies [b573834]
  - @crossmint/client-sdk-window@1.0.1

## 1.5.10

### Patch Changes

- Updated dependencies [fa8da3f]
  - @crossmint/common-sdk-base@0.8.4

## 1.5.9

### Patch Changes

- 174d730: checkout: order metadata
- Updated dependencies [174d730]
  - @crossmint/common-sdk-base@0.8.3

## 1.5.8

### Patch Changes

- Updated dependencies [dabb284]
  - @crossmint/common-sdk-base@0.8.2

## 1.5.7

### Patch Changes

- Updated dependencies [38abd83]
  - @crossmint/common-sdk-base@0.8.1

## 1.5.6

### Patch Changes

- Updated dependencies [9481d6c]
  - @crossmint/common-sdk-base@0.8.0

## 1.5.5

### Patch Changes

- Updated dependencies [d924fda]
  - @crossmint/common-sdk-base@0.7.2

## 1.5.4

### Patch Changes

- Updated dependencies [34d723f]
  - @crossmint/common-sdk-base@0.7.1

## 1.5.3

### Patch Changes

- Updated dependencies [f46d3d7]
  - @crossmint/common-sdk-base@0.7.0

## 1.5.2

### Patch Changes

- Updated dependencies [d081ac9]
  - @crossmint/common-sdk-base@0.6.0

## 1.5.1

### Patch Changes

- Updated dependencies [8e4d900]
  - @crossmint/common-sdk-base@0.5.1

## 1.5.0

### Minor Changes

- e597884: Remove support for Cardano

### Patch Changes

- Updated dependencies [e597884]
  - @crossmint/common-sdk-base@0.5.0

## 1.4.21

### Patch Changes

- Updated dependencies [edc4198]
  - @crossmint/common-sdk-base@0.4.2

## 1.4.20

### Patch Changes

- Updated dependencies [150a68a]
  - @crossmint/common-sdk-base@0.4.1

## 1.4.19

### Patch Changes

- e24643c: Add appearance rules to hosted v3

## 1.4.18

### Patch Changes

- Updated dependencies [5acfc2f]
  - @crossmint/client-sdk-window@1.0.0

## 1.4.17

### Patch Changes

- Updated dependencies [89deaad]
  - @crossmint/common-sdk-base@0.4.0

## 1.4.16

### Patch Changes

- b9bf059: Fix CrossmintErrors not exported

## 1.4.15

### Patch Changes

- Updated dependencies [952630a]
  - @crossmint/common-sdk-base@0.3.4

## 1.4.14

### Patch Changes

- Updated dependencies [4702bda]
  - @crossmint/common-sdk-base@0.3.3

## 1.4.13

### Patch Changes

- 3f9d7bc: embed: crypto default switch + pirate currency

## 1.4.12

### Patch Changes

- 063ae65: Upgrade dynamic to v4

## 1.4.11

### Patch Changes

- Updated dependencies [3712dd5]
  - @crossmint/client-sdk-window@0.2.3

## 1.4.10

### Patch Changes

- c83894c: checkout: product locator types

## 1.4.9

### Patch Changes

- 5cf34dd: Fixing Embedded Line items interface

## 1.4.8

### Patch Changes

- Updated dependencies [940add8]
  - @crossmint/common-sdk-base@0.3.2

## 1.4.7

### Patch Changes

- 5b05a67: Adding new param executionParameters in embedded v3

## 1.4.6

### Patch Changes

- 9c244a3: order: update type

## 1.4.5

### Patch Changes

- 345cdc3: Supporting same tab display in hosted checkout

## 1.4.4

### Patch Changes

- 75f80cf: revert: pnpm catalog
- Updated dependencies [75f80cf]
  - @crossmint/client-sdk-window@0.2.2

## 1.4.3

### Patch Changes

- b9041e2: Added support for passing in a payer in Embedded V3 when using pay with crypto.

## 1.4.2

### Patch Changes

- 32e9c60: hosted: fix typo

## 1.4.1

### Patch Changes

- e267c9f: chore: remove source maps
- Updated dependencies [e267c9f]
  - @crossmint/client-sdk-window@0.2.1
  - @crossmint/common-sdk-base@0.3.1

## 1.4.0

### Minor Changes

- 548c4d9: feat: hosted v3 alpha

### Patch Changes

- Updated dependencies [548c4d9]
  - @crossmint/client-sdk-window@0.2.0

## 1.3.4

### Patch Changes

- d072a64: embed: allow existing order init

## 1.3.3

### Patch Changes

- 6ab0ac1: embed v3: prop for hiding destination and receipt email

## 1.3.2

### Patch Changes

- e30569f: embed: fix ts recipient discrimnator
- ea8ce4d: embed: add Order type
- Updated dependencies [8f738d0]
  - @crossmint/common-sdk-base@0.3.0

## 1.3.1

### Patch Changes

- 2c7561c: embed: add payment.receiptEmail

## 1.3.0

### Minor Changes

- 88a801d: feat: embed v3 initial alpha release

### Patch Changes

- Updated dependencies [63ea1dc]
- Updated dependencies [88a801d]
  - @crossmint/client-sdk-window@0.1.0

## 1.2.8

### Patch Changes

- Updated dependencies [584cd20]
  - @crossmint/common-sdk-base@0.2.0

## 1.2.7

### Patch Changes

- 08177a6: Strip transferToken function

## 1.2.6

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

- Updated dependencies [30f42da]
- Updated dependencies [456daec]
  - @crossmint/common-sdk-base@0.1.4

## 1.2.5

### Patch Changes

- Updated dependencies [3865983]
  - @crossmint/common-sdk-base@0.1.3

## 1.2.4

### Patch Changes

- f8f0c66: Add wallet error codes

## 1.2.3

### Patch Changes

- Updated dependencies [8f56ddf]
  - @crossmint/common-sdk-base@0.1.2

## 1.2.2

### Patch Changes

- 12b5eac: internal improvements
- Updated dependencies [12b5eac]
  - @crossmint/common-sdk-base@0.1.1

## 1.2.1

### Patch Changes

- Updated dependencies [a9b57fa]
  - @crossmint/common-sdk-base@0.1.0

## 1.2.0

### Minor Changes

- c5f8027: Bump @solana/web3.js

## 1.1.14

### Patch Changes

- 655f990: bump
