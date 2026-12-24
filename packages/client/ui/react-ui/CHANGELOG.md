# @crossmint/client-sdk-react-ui

## 5.8.0

### Minor Changes

- 0f38958: Payment method management, CVC recollection and embedded checkout can keep `jwt` and `clientSecret` out of their iframe URLs, where CDN and proxy logs could store them.

  - `client-sdk-base`: the three services' `iframe.getUrl(props, options)` take `{ auth: "message" }`. With it, the URL has no `jwt` and no `clientSecret`, and it has `auth=message` when a credential exists. Embedded checkout also takes `authRevision`. Without the option, `getUrl` returns the same URL as before, so direct callers are not affected. To move off URL credentials, pass the option and call `provideIframeAuth(client, () => ({ jwt, clientSecret }))` from `@crossmint/client-sdk-window` once the client is created.
  - `client-sdk-react-ui`: behavior change: `CrossmintPaymentMethodManagement`, `CrossmintCvcRecollection` and `CrossmintEmbeddedCheckout` use message auth. They send the credentials over `postMessage` (`auth:set`) and reload the iframe when the credentials change. A guest checkout, with no credential, loads as before.
  - `client-sdk-react-ui`: when a component sends credentials and the iframe does not ask for them (`auth:required`) within 10 seconds of `load`, or 15 seconds when no `load` was seen, the component logs the error once. It does not call `onError`: a page that asked before the component listened still gets the credentials, so the form can work. Embedded checkout watches each new document, also when a prop other than the credentials changes the URL.

### Patch Changes

- 0f38958: `CrossmintEmbeddedCheckout` removes its `ui:height.changed` listener on unmount. It passed the event name to `off`, which takes the listener id, so the listener stayed.
- Updated dependencies [6d138b1]
- Updated dependencies [0f38958]
  - @crossmint/client-sdk-window@1.3.0
  - @crossmint/client-sdk-base@5.5.0
  - @crossmint/client-sdk-react-base@2.6.11
  - @crossmint/wallets-sdk@1.28.1
  - @crossmint/common-sdk-auth@1.1.46

## 5.7.2

### Patch Changes

- Updated dependencies [2c57e32]
  - @crossmint/common-sdk-base@0.14.0
  - @crossmint/wallets-sdk@1.28.0
  - @crossmint/client-sdk-base@5.4.3
  - @crossmint/client-sdk-react-base@2.6.10
  - @crossmint/common-sdk-auth@1.1.45

## 5.7.1

### Patch Changes

- Updated dependencies [be1bf7e]
  - @crossmint/wallets-sdk@1.27.1
  - @crossmint/client-sdk-react-base@2.6.9

## 5.7.0

### Minor Changes

- 516a7ad: Export `TransactionConfirmationTimeoutError` with `transactionId` so callers can catch it via `instanceof` and keep polling the pending transaction instead of submitting a duplicate retry.

### Patch Changes

- Updated dependencies [f989825]
- Updated dependencies [2f854a7]
- Updated dependencies [b26cd2a]
- Updated dependencies [516a7ad]
  - @crossmint/wallets-sdk@1.27.0
  - @crossmint/client-sdk-react-base@2.6.8

## 5.6.2

### Patch Changes

- Updated dependencies [cc6549c]
- Updated dependencies [732cecb]
  - @crossmint/common-sdk-base@0.13.8
  - @crossmint/wallets-sdk@1.26.0
  - @crossmint/client-sdk-base@5.4.2
  - @crossmint/client-sdk-react-base@2.6.7
  - @crossmint/common-sdk-auth@1.1.44

## 5.6.1

### Patch Changes

- 8abf100: Upgrade zod from 3.22.4 to 4.6.7 (GHSA-mrhx-c7xc-m3w5).
- Updated dependencies [e0655ed]
- Updated dependencies [482db5a]
- Updated dependencies [8abf100]
  - @crossmint/common-sdk-base@0.13.7
  - @crossmint/wallets-sdk@1.25.3
  - @crossmint/client-sdk-base@5.4.1
  - @crossmint/client-sdk-window@1.2.1
  - @crossmint/client-signers@0.3.2
  - @crossmint/client-sdk-react-base@2.6.6
  - @crossmint/common-sdk-auth@1.1.43

## 5.6.0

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
- Updated dependencies [38e5121]
  - @crossmint/common-sdk-base@0.13.6
  - @crossmint/wallets-sdk@1.25.2
  - @crossmint/client-sdk-base@5.4.0
  - @crossmint/client-sdk-react-base@2.6.5
  - @crossmint/common-sdk-auth@1.1.42

## 5.5.1

### Patch Changes

- 61b5f6b: CrossmintPaymentMethodManagement: the billing address suggestions open below the address field in their own iframe, over the page, instead of being squeezed inside the form.
- Updated dependencies [61b5f6b]
  - @crossmint/client-sdk-base@5.3.1
  - @crossmint/client-sdk-react-base@2.6.4
  - @crossmint/common-sdk-auth@1.1.41
  - @crossmint/wallets-sdk@1.25.1

## 5.5.0

### Minor Changes

- 01bd7e4: `CrossmintAgentCardAuthorization` and `OrderIntentVerification` take an optional `openRedirect(uri)` prop. When it is set, the Mastercard verification page opens through the host instead of `window.open`. Use it when the component runs in a mobile WebView: open `uri` in `ASWebAuthenticationSession` (iOS) or Chrome Custom Tabs (Android), so Mastercard recognizes the device and verifies the existing passkey instead of asking for a new one. Do not close that browser from `onAuthorized` or `onVerificationComplete`: they can fire while Mastercard still offers to save a passkey. `openRedirect` can return a promise that resolves when the browser closes, including a dismissal (for example `openAuthSessionAsync` in `expo-web-browser`, not `openBrowserAsync`, which resolves when the tab opens on Android), and rejects only when the browser cannot open; if the order intent is not verified 10 seconds later, the component reports the error at once instead of after 5 minutes, and the buyer can try again. `@basis-theory/web-agentic` is now 1.4.1.

### Patch Changes

- c48cac6: The OAuth login popup accepts its sign-in result only from the Crossmint origin of the configured environment (or `overrideBaseUrl`). Before, it also accepted a result from any other page that was loaded into the popup.
- Updated dependencies [01bd7e4]
- Updated dependencies [bc9a07f]
- Updated dependencies [bc9a07f]
- Updated dependencies [46adb45]
- Updated dependencies [3ec685e]
  - @crossmint/client-sdk-base@5.3.0
  - @crossmint/wallets-sdk@1.25.0
  - @crossmint/client-sdk-react-base@2.6.3
  - @crossmint/common-sdk-auth@1.1.40

## 5.4.0

### Minor Changes

- 9c34c88: `CrossmintPaymentMethodManagement` shows pulsing placeholders of the iframe's first screen, in its appearance, while it loads, instead of rendering nothing until the iframe draws: the card form's fields, or with `allowedModes` including `"existing"`, the choice between a saved method and a new one. Within a browser tab, a mount with the same configuration opens on the screen and height the last one opened on. A loaded iframe that has not reported ready after 8 seconds is shown as it is. When bank accounts come first and saved methods are not allowed, it shows no placeholder.

### Patch Changes

- Updated dependencies [86ede5c]
  - @crossmint/wallets-sdk@1.24.1
  - @crossmint/client-sdk-react-base@2.6.2

## 5.3.1

### Patch Changes

- b0c2af7: `CrossmintAgentCardAuthorization`, `OrderIntentVerification` and `CrossmintCvcRecollection` now send SDK logs to Crossmint for each step of the card authorization (start, order intent created, rail selected, verification started, succeeded, failed or abandoned, authorized). The logs carry ids and error types only, never card data, JWTs or keys. In the browser, SDK logs still waiting to be sent are now sent when the page is closed.
- Updated dependencies [b0c2af7]
- Updated dependencies [2132d18]
- Updated dependencies [8f12147]
- Updated dependencies [e83b497]
- Updated dependencies [2a2be6a]
- Updated dependencies [807df98]
- Updated dependencies [e618b86]
- Updated dependencies [657836f]
- Updated dependencies [7ffe513]
- Updated dependencies [324a663]
- Updated dependencies [ce91fdd]
  - @crossmint/common-sdk-base@0.13.5
  - @crossmint/wallets-sdk@1.24.0
  - @crossmint/client-sdk-base@5.2.2
  - @crossmint/client-sdk-react-base@2.6.1
  - @crossmint/common-sdk-auth@1.1.39

## 5.3.0

### Minor Changes

- 9e650de: Let apps turn on the device signer biometric policy on web. `IframeDeviceSignerKeyStorage` takes a second argument, `{ biometricPolicy, biometricExpirationTime }`, and every device key it creates (at wallet creation and at device recovery) gets that policy. `setBiometricOptions` changes the policy for keys created later. `CrossmintWalletProvider` in `@crossmint/client-sdk-react-ui` takes the same options in a new `deviceSigner` prop, for example `deviceSigner={{ biometricPolicy: "always" }}`. Before each fingerprint, face or screen lock check, the React provider shows the passkey prompt so that the browser gets a user click. The policy is fixed when a key is created; existing keys keep their policy. `BiometricPolicy` and `DeviceSignerBiometricOptions` are now exported.

### Patch Changes

- Updated dependencies [4aff9cf]
- Updated dependencies [9e650de]
- Updated dependencies [4b49e71]
- Updated dependencies [a089de2]
  - @crossmint/wallets-sdk@1.23.0
  - @crossmint/client-sdk-react-base@2.6.0
  - @crossmint/common-sdk-base@0.13.4
  - @crossmint/client-sdk-base@5.2.1
  - @crossmint/common-sdk-auth@1.1.38

## 5.2.0

### Minor Changes

- 8141911: `CrossmintPaymentMethodManagement` takes a `locale` prop, like the checkout, offramp and identity verification components. `Locale` adds `fr-CA` (Canadian French), so every component that takes a `locale` accepts it.

### Patch Changes

- c63b063: `CrossmintCheckoutProvider` now accepts order updates only from the checkout window that the SDK opened, and ignores updates with a bad shape. The hosted checkout service's `createWindow` now returns the window it opens.
- Updated dependencies [c63b063]
- Updated dependencies [8141911]
  - @crossmint/client-sdk-base@5.2.0
  - @crossmint/client-sdk-react-base@2.5.8
  - @crossmint/common-sdk-auth@1.1.37
  - @crossmint/wallets-sdk@1.22.4

## 5.1.0

### Minor Changes

- 95d83ab: payment-method-management: behaviour change: the add-card form of `CrossmintPaymentMethodManagement` collects a billing address by default.

  - `fields.billingDetails.address` now defaults to `true`. Issuers approve more cards that carry a billing address.
  - A host that passes no `fields` (or `fields` without `billingDetails.address`) now shows the address form, and `onChange` reports `complete: false` until the buyer fills it in.
  - Pass `fields: { billingDetails: { address: false } }` to keep the previous behaviour and save cards without a billing address.
  - `defaultValues.billingDetails.address` now applies without `fields`, because the form collects an address by default.

### Patch Changes

- Updated dependencies [95d83ab]
  - @crossmint/client-sdk-base@5.1.0
  - @crossmint/client-sdk-react-base@2.5.7
  - @crossmint/common-sdk-auth@1.1.36
  - @crossmint/wallets-sdk@1.22.3

## 5.0.1

### Patch Changes

- Updated dependencies [04ec76f]
- Updated dependencies [e6ad150]
- Updated dependencies [a2181ff]
- Updated dependencies [36903ca]
  - @crossmint/wallets-sdk@1.22.2
  - @crossmint/common-sdk-auth@1.1.35
  - @crossmint/client-sdk-react-base@2.5.6

## 5.0.0

### Major Changes

- a55b5e4: BREAKING: `CrossmintPaymentMethodManagement` no longer renders a built-in submit button. The `hideSubmitButton` prop is removed — the component always asks the host to submit via `ref.submit()`, which must be wired to your own button. The iframe no longer draws the message of an `invalid` or `failed` submit: show the `message` that `ref.submit()` returns. Field errors stay in the iframe.

  `CrossmintPaymentMethodManagement` adds `onReady` and `onChange({ mode, empty, complete })`, like Stripe's `ready` and `change` events, so your button can stay disabled until a submit can succeed. `invalid`, `failed` and `unavailable` submit results now carry a `code` (for example `incomplete_card`, `save_failed`, `timeout`); a code the component does not know becomes `unknown`. The code lists are exported as `PAYMENT_METHOD_SUBMIT_INVALID_CODES`, `PAYMENT_METHOD_SUBMIT_FAILED_CODES` and `PAYMENT_METHOD_SUBMIT_UNAVAILABLE_CODES`.

### Patch Changes

- 45514f6: Readmes now default to Crossmint Auth in staging, and their staging examples fund wallets with `stagingFund` and send USDXM. The bring-your-own-auth links point at the current docs page.
- Updated dependencies [45514f6]
- Updated dependencies [a55b5e4]
- Updated dependencies [0c053ed]
  - @crossmint/wallets-sdk@1.22.1
  - @crossmint/client-sdk-base@5.0.0
  - @crossmint/common-sdk-auth@1.1.34
  - @crossmint/client-sdk-react-base@2.5.5

## 4.13.4

### Patch Changes

- Updated dependencies [225e9e9]
- Updated dependencies [cd18fde]
- Updated dependencies [63b6933]
- Updated dependencies [e981bab]
  - @crossmint/common-sdk-base@0.13.3
  - @crossmint/client-sdk-base@4.8.0
  - @crossmint/wallets-sdk@1.22.0
  - @crossmint/client-sdk-react-base@2.5.4
  - @crossmint/common-sdk-auth@1.1.33

## 4.13.3

### Patch Changes

- Updated dependencies [d3b62df]
  - @crossmint/common-sdk-auth@1.1.32
  - @crossmint/common-sdk-base@0.13.2
  - @crossmint/client-sdk-react-base@2.5.3
  - @crossmint/wallets-sdk@1.21.2
  - @crossmint/client-sdk-base@4.7.2

## 4.13.2

### Patch Changes

- 9b0c0cc: Document `CrossmintEmbeddedOfframp`, its props, statuses, error reasons and payer, so the offramp React and React Native SDK references can be generated from source.
- Updated dependencies [77b8398]
- Updated dependencies [9b0c0cc]
- Updated dependencies [d170b2d]
- Updated dependencies [6471943]
- Updated dependencies [3de9265]
  - @crossmint/common-sdk-base@0.13.1
  - @crossmint/wallets-sdk@1.21.1
  - @crossmint/client-sdk-base@4.7.1
  - @crossmint/client-sdk-react-base@2.5.2
  - @crossmint/common-sdk-auth@1.1.31

## 4.13.1

### Patch Changes

- Updated dependencies [507f354]
  - @crossmint/wallets-sdk@1.21.0
  - @crossmint/client-sdk-react-base@2.5.1

## 4.13.0

### Minor Changes

- 7c5ece0: Add CrossmintEmbeddedOfframp: an embedded stablecoin to fiat offramp driven by a server-minted offramp session, with createCrossmintWalletSigner for Crossmint wallets.
  Set `fill` to make it fill its container's height instead of sizing to the content.

### Patch Changes

- ac38a8a: Remove dependencies the packages do not import: `lodash.isequal` and `@types/lodash.isequal` from `@crossmint/client-sdk-react-ui`, and `@types/uuid` from `@crossmint/client-sdk-base`.
- Updated dependencies [7c5ece0]
- Updated dependencies [712a06a]
- Updated dependencies [754047d]
- Updated dependencies [ac38a8a]
- Updated dependencies [2ffaa93]
- Updated dependencies [c138095]
  - @crossmint/client-sdk-base@4.7.0
  - @crossmint/client-sdk-react-base@2.5.0
  - @crossmint/wallets-sdk@1.20.7
  - @crossmint/common-sdk-auth@1.1.30

## 4.12.1

### Patch Changes

- 9705007: Document the JWT sources supported by payment-method management. Crossmint Auth JWTs are not supported.
- Updated dependencies [9705007]
- Updated dependencies [46666e3]
  - @crossmint/client-sdk-base@4.6.1
  - @crossmint/wallets-sdk@1.20.6
  - @crossmint/client-sdk-react-base@2.4.6
  - @crossmint/common-sdk-auth@1.1.29

## 4.12.0

### Minor Changes

- 0be2c42: `CrossmintCvcRecollection` can be submitted from your own button.

  - New `ref`: `ref.current.submit()` resolves with `CvcRecollectionSubmitResult`: `complete` (the new CVC was stored; `onComplete` also fired), `invalid` (the component shows the field error), `failed` (retryable, with a message), `refused` (terminal, with the same `reason`/`message` `onError` reported) or `unavailable` (the component is not ready or did not answer). It never rejects. A call while one is in flight returns the same promise; after `complete`, submitting again returns `complete` without updating the vault twice.
  - New `hideSubmitButton` prop (default `false`): the component renders no Confirm button. Nothing changes for hosts that do not pass it; `onComplete` and `onError` keep firing, including for submits started by `submit()`.
  - `@crossmint/client-sdk-react-ui` now exports `CrossmintCvcRecollectionRef` and `CvcRecollectionSubmitResult`.

  Pending submits resolve as `superseded` when the card, iframe configuration, or connection changes, or the component unmounts. The connection and handshake start on mount — so `submit()` also works if the iframe `load` event was missed (SSR/hydration) — and each later iframe reload establishes a fresh handshake before submitting. An iframe result with an unrecognized status resolves as `failed` instead of hanging until the timeout. Superseding a submit does not cancel an update already started on the server; after a timeout the update may still have completed, `onComplete` fires if it did, and submitting again returns the outcome.

  Requires the updated `/sdk/unstable/cvc-recollection` iframe (crossbit-main); against an older frame `submit()` resolves `unavailable` after the timeout.

### Patch Changes

- Updated dependencies [0be2c42]
- Updated dependencies [7401d02]
- Updated dependencies [25e5591]
  - @crossmint/client-sdk-base@4.6.0
  - @crossmint/wallets-sdk@1.20.5
  - @crossmint/client-sdk-react-base@2.4.5
  - @crossmint/common-sdk-auth@1.1.28

## 4.11.0

### Minor Changes

- 8441595: `CrossmintPaymentMethodManagement` can be submitted from your own button.

  - New `ref`: `ref.current.submit()` resolves with `PaymentMethodSubmitResult`: `selected` or `saved` with the payment method, `invalid` (the component shows the field error), `failed` (retryable, with a message) or `unavailable` (the component is not ready or did not answer). It never rejects. A call while one is in flight returns the same promise.
  - New `hideSubmitButton` prop (default `false`): the component renders no Save/Continue button. Nothing changes for hosts that do not pass it; `onPaymentMethodSelected` keeps firing on every save or selection, including those started by `submit()`.
  - `@crossmint/client-sdk-react-ui` now exports `CrossmintPaymentMethodManagementProps`, `CrossmintPaymentMethodManagementRef`, `CrossmintPaymentMethod` and `PaymentMethodSubmitResult`.

  Pending submits resolve as `superseded` when the buyer, iframe configuration, or connection changes, or the component unmounts. The connection and handshake start on mount — so `submit()` also works if the iframe `load` event was missed (SSR/hydration) — and each later iframe reload establishes a fresh handshake before submitting. An iframe result with an unrecognized status resolves as `failed` instead of hanging until the timeout. Superseding a submit does not cancel a save already started on the server; after a timeout the save may still have completed, `onPaymentMethodSelected` fires if it did, and submitting again returns the same method.

### Patch Changes

- Updated dependencies [0ee57ff]
- Updated dependencies [0ee57ff]
- Updated dependencies [8441595]
- Updated dependencies [3b7b27b]
  - @crossmint/common-sdk-base@0.13.0
  - @crossmint/wallets-sdk@1.20.4
  - @crossmint/client-sdk-base@4.5.0
  - @crossmint/client-sdk-react-base@2.4.4
  - @crossmint/common-sdk-auth@1.1.27

## 4.10.2

### Patch Changes

- Updated dependencies [6dc366a]
  - @crossmint/common-sdk-auth@1.1.26
  - @crossmint/client-sdk-react-base@2.4.3
  - @crossmint/wallets-sdk@1.20.3

## 4.10.1

### Patch Changes

- 773ce20: Update the React checkout wallet connectors and chain dependencies to reduce vulnerable transitive dependencies in consumer installations. Upgrade Dynamic to the version 4 LTS security update, Sui within version 1, and viem within version 2 without changing the SDK's public API.
- 773ce20: Remove unused dependencies on ethers transactions and react-jss, reducing installed packages and removing an unnecessary legacy ethers dependency tree. Remove the redundant direct auth dependency; authentication remains available through the existing React base dependency.
- Updated dependencies [773ce20]
- Updated dependencies [2ed2e02]
  - @crossmint/common-sdk-base@0.12.5
  - @crossmint/wallets-sdk@1.20.2
  - @crossmint/client-sdk-base@4.4.0
  - @crossmint/client-sdk-react-base@2.4.2
  - @crossmint/common-sdk-auth@1.1.25

## 4.10.0

### Minor Changes

- 4ab8408: `CrossmintIdentityVerification` supports the Crossmint verification flow and takes an `appearance` prop.

  - `IdentityVerificationCredentials` now also has the session shape `{ verificationId, clientSecret, deviceSessionKey? }`, which an order carries when it uses the Crossmint verification flow. Pass the credentials through as they come. TypeScript code that reads `credentials.inquiryId` must first check for `"provider" in credentials`.
  - New `appearance` prop: embedded checkout's appearance object. The flow reads light or dark from `variables.colors.backgroundPrimary`.
  - Keep the component mounted until `onComplete` or `onCancel`. The order leaves `requires-kyc`, and `useIdentityVerificationCredentials` returns undefined, before the flow shows its result. Handle `onCancel`: the Done button on blocked screens sends it.
  - `@crossmint/client-sdk-react-ui` now exports `CrossmintIdentityVerificationProps`, `IdentityVerificationAppearance`, `IdentityVerificationCredentials`, `IdentityVerificationStatus` and `IdentityVerificationError`.

### Patch Changes

- Updated dependencies [4ab8408]
- Updated dependencies [be45d5d]
- Updated dependencies [924a0b6]
- Updated dependencies [523fa26]
  - @crossmint/client-sdk-base@4.3.0
  - @crossmint/client-sdk-react-base@2.4.1
  - @crossmint/wallets-sdk@1.20.1
  - @crossmint/common-sdk-base@0.12.4
  - @crossmint/client-sdk-auth@1.3.26
  - @crossmint/common-sdk-auth@1.1.24

## 4.9.1

### Patch Changes

- Updated dependencies [dc31134]
- Updated dependencies [2aaeabe]
  - @crossmint/client-sdk-react-base@2.4.0
  - @crossmint/wallets-sdk@1.20.0

## 4.9.0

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
- Updated dependencies [d68d665]
- Updated dependencies [f17f8bc]
  - @crossmint/common-sdk-base@0.12.3
  - @crossmint/client-sdk-base@4.2.0
  - @crossmint/client-sdk-window@1.2.0
  - @crossmint/wallets-sdk@1.19.0
  - @crossmint/client-sdk-auth@1.3.25
  - @crossmint/client-sdk-react-base@2.3.2
  - @crossmint/common-sdk-auth@1.1.23

## 4.8.0

### Minor Changes

- 8dc3dd7: Add `CrossmintAgentCardAuthorization`. It composes `CrossmintPaymentMethodManagement` (cards only), order-intent registration, order-intent creation and `OrderIntentVerification` into one component that calls `onAuthorized` with the `orderIntentId` to hand to Universal Checkout. The rail is chosen by a fixed policy (`agentic-token`/`vic` with a card credential format, then `agentic-token`/`agentpay`, then `encrypted-card`); `onError` reports a closed set of codes. Card numbers, CVCs and vault token ids never reach the callbacks.
- dbc0985: Add `CrossmintProtectedInput`. It embeds the hosted protected-input page so a buyer can type the password of their account on a merchant site, and calls `onCreated` with an opaque `protectedInputId` to hand to Universal Checkout. The password and the vault token id never reach the developer's JavaScript. It takes the buyer's `jwt` as a prop, like `CrossmintPaymentMethodManagement`.

### Patch Changes

- bdcc891: Add `CrossmintProtectedInput` to the generated agents/react SDK reference
- 3187098: Document `OrderIntentVerification` props and when to render it, so the agents React SDK reference can be generated from source.
- 2bdb870: Export `CrossmintCvcRecollectionProps`, `CvcRecollectionError` and `PaymentMethodManagementAppearance` from `@crossmint/client-sdk-react-ui`, and document when to render `CrossmintCvcRecollection` (rail `pending_cvc_recollection` or mint-time 409 `ORDER_INTENT_CVC_RECOLLECTION_REQUIRED`), the `retriable` contract of its errors, and that its appearance `fontSizeUnit`/`spacingUnit` are multiplier units unlike `VerificationAppearance`.
- 74249cc: Add `verification-refused` to `CvcRecollectionError.reason`: the hosted CVC recollection form reports it (retriable) when Crossmint refuses to confirm the vault write instead of the generic `unknown`.
- Updated dependencies [003bee1]
- Updated dependencies [bb9ccf4]
- Updated dependencies [2bdb870]
- Updated dependencies [74249cc]
- Updated dependencies [b357d97]
- Updated dependencies [07b7a8c]
- Updated dependencies [0ec6bcd]
- Updated dependencies [3cecef1]
- Updated dependencies [d23239c]
- Updated dependencies [751a879]
  - @crossmint/client-sdk-base@4.1.0
  - @crossmint/wallets-sdk@1.18.0
  - @crossmint/common-sdk-base@0.12.2
  - @crossmint/client-signers@0.3.1
  - @crossmint/client-sdk-auth@1.3.24
  - @crossmint/client-sdk-react-base@2.3.1
  - @crossmint/common-sdk-auth@1.1.22

## 4.7.0

### Minor Changes

- ddd0089: Add `CrossmintCvcRecollection`. Render it when an order intent's `encrypted-card` rail reports `status: "pending_cvc_recollection"`; it loads the hosted CVC recollection page and calls `onComplete` once the vault holds a fresh CVC. `OrderIntentEncryptedCardRail.status` is no longer the literal `"active"`: it is now `"active" | "pending_cvc_recollection" | "error"`, so code that narrowed on `"active"` alone must handle the new states.

### Patch Changes

- Updated dependencies [ddd0089]
- Updated dependencies [c949fb2]
- Updated dependencies [1c54809]
- Updated dependencies [ca1b5f1]
- Updated dependencies [6f5e26e]
  - @crossmint/client-sdk-base@4.0.0
  - @crossmint/wallets-sdk@1.17.0
  - @crossmint/client-sdk-react-base@2.3.0
  - @crossmint/common-sdk-base@0.12.1
  - @crossmint/client-sdk-auth@1.3.23
  - @crossmint/common-sdk-auth@1.1.21

## 4.6.2

### Patch Changes

- Updated dependencies [0db7d3f]
  - @crossmint/common-sdk-base@0.12.0
  - @crossmint/wallets-sdk@1.16.0
  - @crossmint/client-sdk-auth@1.3.22
  - @crossmint/client-sdk-base@3.0.1
  - @crossmint/client-sdk-react-base@2.2.8
  - @crossmint/common-sdk-auth@1.1.20

## 4.6.1

### Patch Changes

- ac0d6ad: `OrderIntentRail` is now a union of `agentic-token`, `encrypted-card`, and `spt` rails, matching the order-intent API. Narrow on `rail` before reading `provider`; `OrderIntentVerification` keeps verifying the pending `agentic-token` rail.
- Updated dependencies [72d0001]
- Updated dependencies [010d904]
- Updated dependencies [93d34b1]
- Updated dependencies [ac0d6ad]
- Updated dependencies [30f14cd]
- Updated dependencies [4424fd8]
- Updated dependencies [ded1d68]
- Updated dependencies [3b4d5eb]
- Updated dependencies [27a65f2]
  - @crossmint/wallets-sdk@1.15.0
  - @crossmint/client-sdk-base@3.0.0
  - @crossmint/client-sdk-react-base@2.2.7
  - @crossmint/client-sdk-auth@1.3.21
  - @crossmint/common-sdk-auth@1.1.19

## 4.6.0

### Minor Changes

- 65841c5: Update order intent types and verify Basis Theory allowances through `OrderIntentVerification`.

### Patch Changes

- 970fe2b: Document that `createOnLogin.recovery` accepts a list of up to 10 recovery signers on Solana and Stellar.
- 90507b0: Remove the Wallets SDK V1 version banner from generated SDK reference docs
- Updated dependencies [0fb459c]
- Updated dependencies [0003592]
- Updated dependencies [d459c4a]
- Updated dependencies [0003592]
- Updated dependencies [90507b0]
- Updated dependencies [65841c5]
  - @crossmint/wallets-sdk@1.14.0
  - @crossmint/client-sdk-react-base@2.2.6
  - @crossmint/client-sdk-base@2.9.0
  - @crossmint/client-sdk-auth@1.3.20
  - @crossmint/common-sdk-auth@1.1.18

## 4.5.1

### Patch Changes

- Updated dependencies [4db65cd]
- Updated dependencies [85bc2d9]
  - @crossmint/wallets-sdk@1.13.0
  - @crossmint/client-sdk-react-base@2.2.5

## 4.5.0

### Minor Changes

- cfa9710: Added `identityVerificationHandling` to embedded checkout on web. Setting it to `"external"` stops checkout from rendering the identity verification step, so a merchant can render `CrossmintIdentityVerification` in their own layout using `getIdentityVerificationCredentials(order)`.

  Requires a Crossmint deployment that understands the flag. Against an older one it is ignored, and checkout renders the verification step alongside the merchant's, both against the same inquiry.

- a8b6b60: Added a `useIdentityVerificationCredentials` hook, so a merchant taking the identity verification step over with `identityVerificationHandling="external"` reads the credentials in one line instead of plumbing the order through `getIdentityVerificationCredentials`. The plain function stays exported for orders that do not come from checkout context.

### Patch Changes

- cfa9710: `WindowTransport` now matches `event.source` against the peer window instead of trusting the origin alone.

  Each client subscribes to the global `message` event and accepted anything arriving from a matching origin. With one Crossmint iframe per page, no other frame could send from that origin, so the gap stayed invisible. Put two on a page and each client receives the other's events.

  Embedded checkout with `identityVerificationHandling="external"` puts two on the page. The verification iframe sends `ui:height.changed` at 660, the checkout iframe takes that height after collapsing to 0, and the merchant gets 660px of empty space above their widget. Reverse the order and checkout's 0 reaches the verification iframe and hides the Persona form.

  A message whose sending window has closed carries a null source. The transport drops it.

  OAuth login moves its listeners onto the popup it opens. They used to sit on a `ChildWindow` built over `window.opener || window.parent`, which on a merchant's top-level page resolves to that page's own window, so the peer never matched the popup the callback arrives from. That client only ever listened, never sent, so the mismatch was invisible until the peer became part of the receive path. Attaching to the popup also unsubscribes correctly between attempts, where the previous `off(eventName)` calls passed an event name to an API that takes a listener id and silently did nothing.

- Updated dependencies [cfa9710]
- Updated dependencies [7d99607]
- Updated dependencies [3528a4e]
- Updated dependencies [a8b6b60]
- Updated dependencies [de7771e]
- Updated dependencies [cfa9710]
  - @crossmint/client-sdk-base@2.8.0
  - @crossmint/client-sdk-window@1.1.1
  - @crossmint/wallets-sdk@1.12.1
  - @crossmint/client-sdk-react-base@2.2.4
  - @crossmint/client-sdk-auth@1.3.19
  - @crossmint/common-sdk-auth@1.1.17

## 4.4.0

### Minor Changes

- 74f6176: Added `CrossmintIdentityVerification`, a standalone component that renders a Crossmint-hosted identity verification step from an order's `payment.preparation.kyc` credentials.

### Patch Changes

- a0e8c70: `CrossmintIdentityVerification` now grants its iframe `allow="camera"` rather than `allow="microphone; camera"`. Persona's document and selfie capture needs the camera, and no verification template records audio.
- Updated dependencies [74f6176]
- Updated dependencies [08b4f7b]
  - @crossmint/client-sdk-base@2.7.0
  - @crossmint/client-signers@0.3.0
  - @crossmint/wallets-sdk@1.12.0
  - @crossmint/client-sdk-auth@1.3.18
  - @crossmint/client-sdk-react-base@2.2.3
  - @crossmint/common-sdk-auth@1.1.16

## 4.3.4

### Patch Changes

- Updated dependencies [4028c8b]
- Updated dependencies [0fe195e]
- Updated dependencies [305a238]
  - @crossmint/client-sdk-base@2.6.0
  - @crossmint/wallets-sdk@1.11.0
  - @crossmint/client-sdk-auth@1.3.17
  - @crossmint/client-sdk-react-base@2.2.2
  - @crossmint/common-sdk-auth@1.1.15

## 4.3.3

### Patch Changes

- Updated dependencies [df216a8]
  - @crossmint/wallets-sdk@1.10.0
  - @crossmint/client-sdk-react-base@2.2.1

## 4.3.2

### Patch Changes

- Updated dependencies [e3f04e6]
- Updated dependencies [9604fec]
- Updated dependencies [558be6e]
- Updated dependencies [558be6e]
- Updated dependencies [3468b87]
  - @crossmint/common-sdk-base@0.11.0
  - @crossmint/client-sdk-react-base@2.2.0
  - @crossmint/wallets-sdk@1.9.0
  - @crossmint/client-sdk-base@2.5.1
  - @crossmint/client-sdk-auth@1.3.16
  - @crossmint/common-sdk-auth@1.1.14

## 4.3.1

### Patch Changes

- a92a335: Add JSDoc descriptions to auth provider, hook, and prop types for SDK reference docs
- Updated dependencies [2f788d0]
- Updated dependencies [a92a335]
- Updated dependencies [a92a335]
  - @crossmint/wallets-sdk@1.8.0
  - @crossmint/client-sdk-react-base@2.1.1

## 4.3.0

### Minor Changes

- 2dbcdee: On iOS the non-custodial signer stops relying on the signer webview's storage, which isn't reliable across launches and could drop the signer and break signing. The frame now uses non-persistent storage with in-memory key storage, and reloads to re-onboard with a fresh OTP before each signature. Android keeps its existing persistent behavior.

  It also recovers the OTP flow when the frame reloads mid-onboarding: the signer detects the reload, requests a fresh code, and keeps the prompt open so the user can enter the new one.

### Patch Changes

- Updated dependencies [02b275e]
- Updated dependencies [2dbcdee]
  - @crossmint/client-sdk-base@2.5.0
  - @crossmint/wallets-sdk@1.7.0
  - @crossmint/client-sdk-react-base@2.1.0
  - @crossmint/client-sdk-window@1.1.0
  - @crossmint/client-sdk-auth@1.3.15
  - @crossmint/common-sdk-auth@1.1.13

## 4.2.13

### Patch Changes

- Updated dependencies [890d49a]
  - @crossmint/wallets-sdk@1.6.2
  - @crossmint/client-sdk-react-base@2.0.31

## 4.2.12

### Patch Changes

- 696adbe: Add checkout product to SDK reference docs generation pipeline
- Updated dependencies [fe8f948]
- Updated dependencies [8ef5fd5]
- Updated dependencies [4be9685]
- Updated dependencies [204c221]
- Updated dependencies [bdb9f85]
- Updated dependencies [21bf2da]
- Updated dependencies [8149b8a]
- Updated dependencies [6af8cef]
- Updated dependencies [fe8f948]
- Updated dependencies [4b6e985]
- Updated dependencies [9b93386]
- Updated dependencies [400549a]
- Updated dependencies [cfe1f33]
- Updated dependencies [fe8f948]
- Updated dependencies [84fafa0]
- Updated dependencies [2a8f396]
- Updated dependencies [b484ab4]
  - @crossmint/wallets-sdk@1.6.1
  - @crossmint/client-sdk-react-base@2.0.30

## 4.2.11

### Patch Changes

- 49046e9: feat: block device signer on browsers without third-party storage partitioning

  - `IframeDeviceSignerKeyStorage` now throws `UnsupportedBrowserError` in its constructor when the browser lacks third-party storage partitioning (Chrome < 115, Firefox < 103, or unknown browsers)
  - `CrossmintWalletProvider` catches the error gracefully, logs it, and falls back to non-device signers
  - Exports `UnsupportedBrowserError` for consumers to handle programmatically

- Updated dependencies [49046e9]
- Updated dependencies [789ed03]
- Updated dependencies [d224bb0]
- Updated dependencies [8589cc6]
- Updated dependencies [f20c85b]
  - @crossmint/wallets-sdk@1.6.0
  - @crossmint/client-signers@0.2.1
  - @crossmint/common-sdk-base@0.10.2
  - @crossmint/client-sdk-react-base@2.0.29
  - @crossmint/client-sdk-auth@1.3.14
  - @crossmint/client-sdk-base@2.4.2
  - @crossmint/common-sdk-auth@1.1.12

## 4.2.10

### Patch Changes

- Updated dependencies [b9f006e]
- Updated dependencies [2b8bee9]
- Updated dependencies [cd7e5f6]
  - @crossmint/wallets-sdk@1.5.2
  - @crossmint/client-sdk-react-base@2.0.28

## 4.2.9

### Patch Changes

- Updated dependencies [8bb6235]
  - @crossmint/wallets-sdk@1.5.1
  - @crossmint/client-sdk-react-base@2.0.27

## 4.2.8

### Patch Changes

- Updated dependencies [a4576bb]
- Updated dependencies [4be967b]
  - @crossmint/wallets-sdk@1.5.0
  - @crossmint/client-sdk-base@2.4.1
  - @crossmint/client-sdk-react-base@2.0.26
  - @crossmint/client-sdk-auth@1.3.13
  - @crossmint/common-sdk-auth@1.1.11

## 4.2.7

### Patch Changes

- Updated dependencies [c91d01f]
  - @crossmint/wallets-sdk@1.4.1
  - @crossmint/client-sdk-react-base@2.0.25

## 4.2.6

### Patch Changes

- Updated dependencies [c9652c2]
  - @crossmint/wallets-sdk@1.4.0
  - @crossmint/client-sdk-react-base@2.0.24

## 4.2.5

### Patch Changes

- Updated dependencies [4190d12]
  - @crossmint/wallets-sdk@1.3.0
  - @crossmint/client-sdk-react-base@2.0.23

## 4.2.4

### Patch Changes

- Updated dependencies [37d0cce]
- Updated dependencies [53ff96c]
  - @crossmint/client-sdk-base@2.4.0
  - @crossmint/wallets-sdk@1.2.0
  - @crossmint/client-sdk-auth@1.3.12
  - @crossmint/client-sdk-react-base@2.0.22
  - @crossmint/common-sdk-auth@1.1.10

## 4.2.3

### Patch Changes

- Updated dependencies [dd7bc0c]
- Updated dependencies [7b19253]
  - @crossmint/common-sdk-base@0.10.1
  - @crossmint/wallets-sdk@1.1.2
  - @crossmint/client-sdk-auth@1.3.11
  - @crossmint/client-sdk-base@2.3.5
  - @crossmint/client-sdk-react-base@2.0.21
  - @crossmint/common-sdk-auth@1.1.9

## 4.2.2

### Patch Changes

- Updated dependencies [bf428e7]
- Updated dependencies [ca9e4b4]
  - @crossmint/wallets-sdk@1.1.1
  - @crossmint/client-sdk-react-base@2.0.20

## 4.2.1

### Patch Changes

- 118cad3: Bump `@basis-theory/react-agentic` from `1.8.0` to `2.0.0`. The new release fixes the Mastercard verification flow (cards no longer fail at verification), auto-closes verification popups, removes the "Basis Theory AI SDK" label and the $100 pre-charge, and surfaces clearer errors for cards that do not support passkeys.
- 6992883: Auto-derive React/RN SDK reference docs from JSDoc; removes ~390 LOC of hand-maintained MANUAL_RETURNS blocks.
- Updated dependencies [6992883]
  - @crossmint/client-sdk-react-base@2.0.19

## 4.2.0

### Minor Changes

- 709cbd4: Add key export event reporting: new `onExport` callback prop on `ExportPrivateKeyButton` (React and React Native), `event:key-exported` outbound event schema, and listener wiring in NCS signer.

### Patch Changes

- Updated dependencies [709cbd4]
  - @crossmint/wallets-sdk@1.1.0
  - @crossmint/client-signers@0.2.0
  - @crossmint/client-sdk-react-base@2.0.18

## 4.1.6

### Patch Changes

- 1398b65: Fix race when loading crossmint OAuth frame
- Updated dependencies [1398b65]
- Updated dependencies [41547a3]
- Updated dependencies [858470a]
  - @crossmint/client-sdk-window@1.0.10
  - @crossmint/wallets-sdk@1.0.15
  - @crossmint/client-sdk-base@2.3.4
  - @crossmint/client-sdk-react-base@2.0.17
  - @crossmint/client-sdk-auth@1.3.10
  - @crossmint/common-sdk-auth@1.1.8

## 4.1.5

### Patch Changes

- Updated dependencies [f2254b8]
  - @crossmint/wallets-sdk@1.0.14
  - @crossmint/client-sdk-react-base@2.0.16

## 4.1.4

### Patch Changes

- 66afdd1: tweak verification theme colors
- Updated dependencies [66afdd1]
  - @crossmint/client-sdk-base@2.3.3
  - @crossmint/client-sdk-auth@1.3.9
  - @crossmint/client-sdk-react-base@2.0.15
  - @crossmint/common-sdk-auth@1.1.7
  - @crossmint/wallets-sdk@1.0.13

## 4.1.3

### Patch Changes

- c5de4b9: verifications: theming
- Updated dependencies [28a7957]
- Updated dependencies [c5de4b9]
  - @crossmint/wallets-sdk@1.0.12
  - @crossmint/client-sdk-base@2.3.2
  - @crossmint/client-sdk-react-base@2.0.14
  - @crossmint/client-sdk-auth@1.3.8
  - @crossmint/common-sdk-auth@1.1.6

## 4.1.2

### Patch Changes

- Updated dependencies [79d0e8f]
  - @crossmint/client-sdk-base@2.3.1
  - @crossmint/client-sdk-auth@1.3.7
  - @crossmint/client-sdk-react-base@2.0.13
  - @crossmint/common-sdk-auth@1.1.5
  - @crossmint/wallets-sdk@1.0.11

## 4.1.1

### Patch Changes

- Updated dependencies [e03e7b1]
- Updated dependencies [560fbf0]
- Updated dependencies [0792f9e]
  - @crossmint/wallets-sdk@1.0.10
  - @crossmint/client-sdk-react-base@2.0.12

## 4.1.0

### Minor Changes

- 11f2089: change enrollment + order intent verification interfaces

### Patch Changes

- Updated dependencies [11f2089]
- Updated dependencies [60f31bd]
- Updated dependencies [b9225cf]
  - @crossmint/client-sdk-base@2.3.0
  - @crossmint/wallets-sdk@1.0.9
  - @crossmint/client-sdk-auth@1.3.6
  - @crossmint/client-sdk-react-base@2.0.11
  - @crossmint/common-sdk-auth@1.1.4

## 4.0.12

### Patch Changes

- Updated dependencies [0535c3a]
- Updated dependencies [612d768]
  - @crossmint/client-sdk-auth@1.3.5
  - @crossmint/wallets-sdk@1.0.8
  - @crossmint/client-sdk-react-base@2.0.10

## 4.0.11

### Patch Changes

- Updated dependencies [3a91c39]
  - @crossmint/client-sdk-auth@1.3.4
  - @crossmint/client-sdk-react-base@2.0.9

## 4.0.10

### Patch Changes

- Updated dependencies [448d797]
  - @crossmint/client-sdk-react-base@2.0.8

## 4.0.9

### Patch Changes

- @crossmint/wallets-sdk@1.0.7
- @crossmint/client-sdk-react-base@2.0.7

## 4.0.8

### Patch Changes

- fc14bbf: Include README.md in published npm packages

  The `files` field in package.json was missing `README.md`, which prevented READMEs from appearing on npm package pages.

- Updated dependencies [8743da2]
- Updated dependencies [fc14bbf]
- Updated dependencies [cf42378]
  - @crossmint/wallets-sdk@1.0.6
  - @crossmint/client-sdk-auth@1.3.3
  - @crossmint/common-sdk-auth@1.1.3
  - @crossmint/client-sdk-react-base@2.0.6

## 4.0.7

### Patch Changes

- Updated dependencies [36169eb]
- Updated dependencies [ab768c6]
  - @crossmint/wallets-sdk@1.0.5
  - @crossmint/client-sdk-react-base@2.0.5

## 4.0.6

### Patch Changes

- a2f667b: bt: bump sdk version

## 4.0.5

### Patch Changes

- Updated dependencies [76099c7]
  - @crossmint/client-sdk-base@2.2.0
  - @crossmint/client-sdk-auth@1.3.2
  - @crossmint/client-sdk-react-base@2.0.4
  - @crossmint/common-sdk-auth@1.1.2
  - @crossmint/wallets-sdk@1.0.4

## 4.0.4

### Patch Changes

- Updated dependencies [2a63ea6]
  - @crossmint/client-sdk-base@2.1.0
  - @crossmint/client-sdk-auth@1.3.1
  - @crossmint/client-sdk-react-base@2.0.3
  - @crossmint/common-sdk-auth@1.1.1
  - @crossmint/wallets-sdk@1.0.3

## 4.0.3

### Patch Changes

- 8b41289: bt: bump sdk version

## 4.0.2

### Patch Changes

- c025889: bt: update sdk version
- Updated dependencies [e2dbee9]
  - @crossmint/wallets-sdk@1.0.2
  - @crossmint/client-sdk-react-base@2.0.2

## 4.0.1

### Patch Changes

- Updated dependencies [b701730]
  - @crossmint/wallets-sdk@1.0.1
  - @crossmint/client-sdk-react-base@2.0.1

## 4.0.0

### Major Changes

- 02ac7bc: Add support for Delegated Signers.
- 02ac7bc: Remove Dynamic crypto wallet authentication from Crossmint Auth.

  This is a breaking change that removes the ability to authenticate with crypto wallets via Dynamic (dynamic-xyz) in the React UI SDK. The following are removed:

  - `web3`, `web3:evm-only`, and `web3:solana-only` login methods
  - `experimental_externalWalletSigner` from the auth context
  - All `@dynamic-labs/*` dependencies from the auth flow

- 02ac7bc: Remove experimental\_ prefixes from wallets SDK public API

  BREAKING CHANGE: All experimental\_ prefixed APIs have been graduated to stable with new names:

  - `experimental_prepareOnly` -> `prepareOnly`
  - `experimental_callbacks` -> `_callbacks`
  - `experimental_loginWithOAuth` -> `loginWithOAuth`
  - `experimental_getNfts` -> `getNfts` / `nfts`
  - `experimental_activity` -> `getTransfers` / `transfers`
  - `experimental_signer` -> `signer`
  - `experimental_approval` -> `approval`
  - `experimental_transaction` -> `transaction`
  - `experimental_transactions` -> `transactions`

- 02ac7bc: BREAKING CHANGE: Remove owner parameter from client-side getOrCreateWallet calls

  The `owner` field can no longer be specified in client-side `getOrCreateWallet` calls. Owner is now determined from JWT authentication.

  Migration: Remove the `owner` parameter from any client-side wallet creation calls. The owner is automatically determined from the authenticated user's JWT token.

- 02ac7bc: Remove `useAuth` hook alias in favor of `useCrossmintAuth`

  BREAKING CHANGE: The `useAuth` export has been removed from all packages. Use `useCrossmintAuth` instead, which provides the same functionality.

  - `useAuth()` -> `useCrossmintAuth()`

### Minor Changes

- 02ac7bc: Browser Device Key support with Iframe Key Storage
- 02ac7bc: Remove biometric policy from device signers. Only "none" policies are now created, which is the default for the iframe.
- 02ac7bc: Remove deprecated customAuth (experimental_customAuth, experimental_setCustomAuth, CustomAuth type) from the SDK. All authentication now uses the setJwt/crossmint.jwt pattern instead.
- 02ac7bc: Remove Farcaster authentication. All Farcaster-related types, components, methods, and dependencies have been removed. The `signInWithFarcaster` method, `FarcasterSignIn` component, `FarcasterProvider`, `FarcasterMetadata` type, and `"farcaster"` login method are no longer available.
- 02ac7bc: Rename DelegatedSigner to Signer and AdminSignerConfig to RecoverySignerConfig.

  The exported type `DelegatedSigner` has been renamed to `Signer`. `DelegatedSignerInput` → `SignerInput`, `AdminSignerConfig` → `RecoverySignerConfig`. The internal `Signer` interface (signing mechanism adapter) has been renamed to `SignerAdapter` and is now publicly exported for consumers using `additionalSigners`.

- 02ac7bc: feat: unify OTP signer API with useWalletOtpSigner hook and showOtpSignerPrompt prop

  - Replace `headlessSigningFlow` with `showOtpSignerPrompt` (defaults to `true`) for consistent opt-in/opt-out of built-in OTP UI across both react-ui and react-native
  - Rename `emailSignerState` to `otpSignerState` in the wallet context to reflect support for both email and phone OTP signers
  - Rename `sendEmailWithOtp` to `sendOtp` across the SDK to unify email and phone OTP signer APIs
  - Add new `useWalletOtpSigner` hook in react-base, exported from both react-ui and react-native-ui
  - Deprecate `useWalletEmailSigner` in react-native in favor of `useWalletOtpSigner`

### Patch Changes

- 02ac7bc: Split getOrCreateWallet into separate getWallet and createWallet methods, both working client and server side. Make signer optional for read-only wallets. Add device signer resolution logic in getWallet. Add createDeviceSigner helper function. Support device signers with pre-existing locators.
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
  - @crossmint/wallets-sdk@1.0.0
  - @crossmint/client-sdk-react-base@2.0.0
  - @crossmint/common-sdk-base@0.10.0
  - @crossmint/client-sdk-auth@1.3.0
  - @crossmint/common-sdk-auth@1.1.0
  - @crossmint/client-sdk-base@2.0.3

## 4.0.0-beta.6

### Patch Changes

- Updated dependencies [003e632]
- Updated dependencies [f5517fc]
- Updated dependencies [e38e91b]
- Updated dependencies [bac3bd4]
  - @crossmint/wallets-sdk@1.0.0-beta.6
  - @crossmint/client-sdk-react-base@2.0.0-beta.6

## 4.0.0-beta.5

### Minor Changes

- 258779d: Rename DelegatedSigner to Signer and AdminSignerConfig to RecoverySignerConfig.

  The exported type `DelegatedSigner` has been renamed to `Signer`. `DelegatedSignerInput` → `SignerInput`, `AdminSignerConfig` → `RecoverySignerConfig`. The internal `Signer` interface (signing mechanism adapter) has been renamed to `SignerAdapter` and is now publicly exported for consumers using `additionalSigners`.

### Patch Changes

- Updated dependencies [2d92c5a]
- Updated dependencies [512015a]
- Updated dependencies [258779d]
- Updated dependencies [855a34c]
- Updated dependencies [05f3feb]
  - @crossmint/wallets-sdk@1.0.0-beta.5
  - @crossmint/client-sdk-react-base@2.0.0-beta.5

## 4.0.0-beta.4

### Patch Changes

- Updated dependencies [72a6c13]
- Updated dependencies [7f45e33]
  - @crossmint/wallets-sdk@1.0.0-beta.4
  - @crossmint/client-sdk-react-base@2.0.0-beta.4

## 4.0.0-beta.3

### Patch Changes

- Updated dependencies [4e5bc75]
- Updated dependencies [d5c0df7]
- Updated dependencies [d66aacc]
- Updated dependencies [116111d]
- Updated dependencies [5ae2806]
- Updated dependencies [6eb5217]
- Updated dependencies [d0c8820]
- Updated dependencies [6038b09]
- Updated dependencies [09e9ce2]
  - @crossmint/wallets-sdk@1.0.0-beta.3
  - @crossmint/common-sdk-base@0.10.0-beta.1
  - @crossmint/client-sdk-react-base@2.0.0-beta.3
  - @crossmint/client-sdk-auth@1.3.0-beta.1
  - @crossmint/client-sdk-base@2.0.3-beta.1
  - @crossmint/common-sdk-auth@1.1.0-beta.1

## 4.0.0-beta.2

### Patch Changes

- Updated dependencies [d09537e]
- Updated dependencies [534e27d]
  - @crossmint/wallets-sdk@1.0.0-beta.2
  - @crossmint/client-sdk-react-base@2.0.0-beta.2

## 4.0.0-beta.1

### Patch Changes

- Updated dependencies [e60df98]
  - @crossmint/wallets-sdk@1.0.0-beta.1
  - @crossmint/client-sdk-react-base@2.0.0-beta.1

## 4.0.0-beta.0

### Major Changes

- 67920a5: Add support for Delegated Signers.
- db51635: Remove Dynamic crypto wallet authentication from Crossmint Auth.

  This is a breaking change that removes the ability to authenticate with crypto wallets via Dynamic (dynamic-xyz) in the React UI SDK. The following are removed:

  - `web3`, `web3:evm-only`, and `web3:solana-only` login methods
  - `experimental_externalWalletSigner` from the auth context
  - All `@dynamic-labs/*` dependencies from the auth flow

- 820c2ec: Remove experimental\_ prefixes from wallets SDK public API

  BREAKING CHANGE: All experimental\_ prefixed APIs have been graduated to stable with new names:

  - `experimental_prepareOnly` -> `prepareOnly`
  - `experimental_callbacks` -> `_callbacks`
  - `experimental_loginWithOAuth` -> `loginWithOAuth`
  - `experimental_getNfts` -> `getNfts` / `nfts`
  - `experimental_activity` -> `getTransfers` / `transfers`
  - `experimental_signer` -> `signer`
  - `experimental_approval` -> `approval`
  - `experimental_transaction` -> `transaction`
  - `experimental_transactions` -> `transactions`

- ede1aac: BREAKING CHANGE: Remove owner parameter from client-side getOrCreateWallet calls

  The `owner` field can no longer be specified in client-side `getOrCreateWallet` calls. Owner is now determined from JWT authentication.

  Migration: Remove the `owner` parameter from any client-side wallet creation calls. The owner is automatically determined from the authenticated user's JWT token.

- 34a052b: Remove `useAuth` hook alias in favor of `useCrossmintAuth`

  BREAKING CHANGE: The `useAuth` export has been removed from all packages. Use `useCrossmintAuth` instead, which provides the same functionality.

  - `useAuth()` -> `useCrossmintAuth()`

### Minor Changes

- eb975c9: Browser Device Key support with Iframe Key Storage
- d29b7d3: Remove biometric policy from device signers. Only "none" policies are now created, which is the default for the iframe.
- 9b9f9db: Remove deprecated customAuth (experimental_customAuth, experimental_setCustomAuth, CustomAuth type) from the SDK. All authentication now uses the setJwt/crossmint.jwt pattern instead.
- bf792d2: Remove Farcaster authentication. All Farcaster-related types, components, methods, and dependencies have been removed. The `signInWithFarcaster` method, `FarcasterSignIn` component, `FarcasterProvider`, `FarcasterMetadata` type, and `"farcaster"` login method are no longer available.
- 74a05a1: feat: unify OTP signer API with useWalletOtpSigner hook

  - Rename `sendEmailWithOtp` to `sendOtp` across the SDK to unify email and phone OTP signer APIs
  - Add new `useWalletOtpSigner` hook in react-base, exported from both react-ui and react-native-ui
  - Deprecate `useWalletEmailSigner` in react-native in favor of `useWalletOtpSigner`

### Patch Changes

- 5e1e86e: Split getOrCreateWallet into separate getWallet and createWallet methods, both working client and server side. Make signer optional for read-only wallets. Add device signer resolution logic in getWallet. Add createDeviceSigner helper function. Support device signers with pre-existing locators.
- a6fadd0: bt: fix double verify
- Updated dependencies [5b77229]
- Updated dependencies [8c079bd]
- Updated dependencies [c51a407]
- Updated dependencies [522b486]
- Updated dependencies [eb975c9]
- Updated dependencies [11ab4f6]
- Updated dependencies [67920a5]
- Updated dependencies [d29b7d3]
- Updated dependencies [9b9f9db]
- Updated dependencies [db51635]
- Updated dependencies [820c2ec]
- Updated dependencies [bf792d2]
- Updated dependencies [ede1aac]
- Updated dependencies [34a052b]
- Updated dependencies [5e1e86e]
- Updated dependencies [d5283ab]
- Updated dependencies [2445716]
- Updated dependencies [74a05a1]
- Updated dependencies [6e3fa39]
  - @crossmint/wallets-sdk@1.0.0-beta.0
  - @crossmint/client-sdk-react-base@2.0.0-beta.0
  - @crossmint/common-sdk-base@0.10.0-beta.0
  - @crossmint/client-sdk-auth@1.3.0-beta.0
  - @crossmint/common-sdk-auth@1.1.0-beta.0
  - @crossmint/client-sdk-base@2.0.3-beta.0

## 3.1.0

### Minor Changes

- 402001f: Add orderId + clientSecret support to hosted checkout for pre-created orders

### Patch Changes

- 92c894a: bt: change package
- 464292b: bt: upgrade again
- Updated dependencies [402001f]
- Updated dependencies [e912d18]
  - @crossmint/client-sdk-base@2.1.0
  - @crossmint/wallets-sdk@0.21.0
  - @crossmint/client-sdk-auth@1.2.51
  - @crossmint/client-sdk-react-base@1.0.7
  - @crossmint/common-sdk-auth@1.0.73

## 3.0.3

### Patch Changes

- a6fadd0: bt: fix double verify
- Updated dependencies [11ab4f6]
  - @crossmint/client-sdk-react-base@1.0.6

## 3.0.2

### Patch Changes

- d5ce427: Deprecate Farcaster authentication. All Farcaster-related types, components, and methods are now marked as `@deprecated` and will emit console warnings when used. Farcaster login will be removed in a future release.
- Updated dependencies [d5ce427]
- Updated dependencies [ec44b25]
  - @crossmint/client-sdk-auth@1.2.50
  - @crossmint/common-sdk-auth@1.0.72
  - @crossmint/client-sdk-react-base@1.0.5
  - @crossmint/common-sdk-base@0.9.20
  - @crossmint/wallets-sdk@0.20.2
  - @crossmint/client-sdk-base@2.0.2

## 3.0.1

### Patch Changes

- f97cd12: bt ai: upgrade version
- Updated dependencies [803e351]
  - @crossmint/common-sdk-base@0.9.19
  - @crossmint/wallets-sdk@0.20.1
  - @crossmint/client-sdk-auth@1.2.49
  - @crossmint/client-sdk-base@2.0.1
  - @crossmint/client-sdk-react-base@1.0.4
  - @crossmint/common-sdk-auth@1.0.71

## 3.0.0

### Major Changes

- 25e989f: vic: verification migration

### Patch Changes

- Updated dependencies [454a9cc]
- Updated dependencies [25e989f]
- Updated dependencies [f5bcec1]
- Updated dependencies [f969a28]
  - @crossmint/wallets-sdk@0.20.0
  - @crossmint/client-sdk-base@2.0.0
  - @crossmint/common-sdk-base@0.9.18
  - @crossmint/client-sdk-react-base@1.0.3
  - @crossmint/client-sdk-auth@1.2.48
  - @crossmint/common-sdk-auth@1.0.70

## 2.6.18

### Patch Changes

- 8193771: Lazy-load DynamicWalletProvider and FarcasterProvider to reduce initial bundle size for consumers not using web3 or Farcaster auth
- cca42de: Export ExportPrivateKeyButtonProps interface and add JSDoc so props appear in generated reference docs

## 2.6.17

### Patch Changes

- 4dc0dbf: Add TypeDoc reference docs generation pipeline and JSDoc to provider interfaces
- d31b60a: Fix race condition in logout flow that could expose user wallet data between sessions (WAL-8054)

  - Make logout() return a Promise so apps can await completion
  - Clear JWT and user state synchronously before async logout operation to prevent race conditions
  - Maintains backward compatibility for existing code that doesn't await logout

- 27194e5: Add "silent" option to consoleLogLevel to suppress all console output while maintaining Datadog logging
- Updated dependencies [4dc0dbf]
- Updated dependencies [4dc0dbf]
- Updated dependencies [41ad396]
- Updated dependencies [d31b60a]
- Updated dependencies [a356f13]
- Updated dependencies [27194e5]
- Updated dependencies [ce13788]
- Updated dependencies [4dc0dbf]
  - @crossmint/client-sdk-react-base@1.0.2
  - @crossmint/wallets-sdk@0.19.0
  - @crossmint/client-sdk-window@1.0.9
  - @crossmint/common-sdk-base@0.9.17
  - @crossmint/client-sdk-base@1.7.14
  - @crossmint/client-sdk-auth@1.2.47
  - @crossmint/common-sdk-auth@1.0.69

## 2.6.16

### Patch Changes

- 4eb0dc6: Add configurable consoleLogLevel prop to CrossmintProvider for filtering console output while maintaining full Datadog logging
- Updated dependencies [4eb0dc6]
  - @crossmint/client-sdk-react-base@1.0.1
  - @crossmint/common-sdk-base@0.9.16
  - @crossmint/client-sdk-auth@1.2.46
  - @crossmint/client-sdk-base@1.7.13
  - @crossmint/common-sdk-auth@1.0.68
  - @crossmint/wallets-sdk@0.18.15

## 2.6.15

### Patch Changes

- 38b9087: Fix issue where email signer was not found when creating wallet without createOnLogin

  client-sdk-react-base entry point should be now `CrossmintWalletBaseProvider` instead of `CrossmintWalletUIBaseProvider`

- Updated dependencies [38b9087]
- Updated dependencies [38b9087]
  - @crossmint/client-sdk-react-base@1.0.0
  - @crossmint/wallets-sdk@0.18.14

## 2.6.14

### Patch Changes

- Updated dependencies [dbb338a]
- Updated dependencies [c0e68b2]
- Updated dependencies [944f239]
  - @crossmint/wallets-sdk@0.18.13
  - @crossmint/common-sdk-base@0.9.15
  - @crossmint/client-sdk-react-base@0.7.15
  - @crossmint/client-sdk-auth@1.2.45
  - @crossmint/client-sdk-base@1.7.12
  - @crossmint/common-sdk-auth@1.0.67

## 2.6.13

### Patch Changes

- Updated dependencies [e8e63c0]
  - @crossmint/client-sdk-react-base@0.7.14
  - @crossmint/common-sdk-base@0.9.14
  - @crossmint/wallets-sdk@0.18.12
  - @crossmint/client-sdk-auth@1.2.44
  - @crossmint/client-sdk-base@1.7.11
  - @crossmint/common-sdk-auth@1.0.66

## 2.6.12

### Patch Changes

- Updated dependencies [cdcec95]
- Updated dependencies [74009b1]
  - @crossmint/client-sdk-window@1.0.8
  - @crossmint/client-sdk-base@1.7.10
  - @crossmint/client-sdk-react-base@0.7.13
  - @crossmint/wallets-sdk@0.18.11
  - @crossmint/client-sdk-auth@1.2.43
  - @crossmint/common-sdk-auth@1.0.65

## 2.6.11

### Patch Changes

- Updated dependencies [19f61d9]
  - @crossmint/client-sdk-react-base@0.7.12

## 2.6.10

### Patch Changes

- Updated dependencies [a4dee5e]
  - @crossmint/common-sdk-base@0.9.13
  - @crossmint/wallets-sdk@0.18.10
  - @crossmint/client-sdk-auth@1.2.42
  - @crossmint/client-sdk-base@1.7.9
  - @crossmint/client-sdk-react-base@0.7.11
  - @crossmint/common-sdk-auth@1.0.64

## 2.6.9

### Patch Changes

- Updated dependencies [b6e4d15]
  - @crossmint/common-sdk-base@0.9.12
  - @crossmint/wallets-sdk@0.18.9
  - @crossmint/client-sdk-auth@1.2.41
  - @crossmint/client-sdk-base@1.7.8
  - @crossmint/client-sdk-react-base@0.7.10
  - @crossmint/common-sdk-auth@1.0.63

## 2.6.8

### Patch Changes

- Updated dependencies [affbfc7]
- Updated dependencies [be241bd]
  - @crossmint/wallets-sdk@0.18.8
  - @crossmint/common-sdk-base@0.9.11
  - @crossmint/client-sdk-react-base@0.7.9
  - @crossmint/client-sdk-auth@1.2.40
  - @crossmint/client-sdk-base@1.7.7
  - @crossmint/common-sdk-auth@1.0.62

## 2.6.7

### Patch Changes

- Updated dependencies [a5f64e2]
  - @crossmint/wallets-sdk@0.18.7
  - @crossmint/client-sdk-react-base@0.7.8

## 2.6.6

### Patch Changes

- e973bc2: Added SDK Datadog Logger
- 25ad566: Updates dependencies
- Updated dependencies [e973bc2]
- Updated dependencies [25ad566]
  - @crossmint/client-sdk-react-base@0.7.7
  - @crossmint/common-sdk-base@0.9.10
  - @crossmint/wallets-sdk@0.18.6
  - @crossmint/client-signers@0.1.2
  - @crossmint/client-sdk-window@1.0.7
  - @crossmint/client-sdk-auth@1.2.39
  - @crossmint/client-sdk-base@1.7.6
  - @crossmint/common-sdk-auth@1.0.61

## 2.6.5

### Patch Changes

- 978420c: Updates React to patched version
- Updated dependencies [978420c]
- Updated dependencies [de77241]
  - @crossmint/client-sdk-auth@1.2.38
  - @crossmint/client-sdk-base@1.7.5
  - @crossmint/client-sdk-react-base@0.7.6
  - @crossmint/client-signers@0.1.1
  - @crossmint/client-sdk-window@1.0.6
  - @crossmint/common-sdk-auth@1.0.60
  - @crossmint/common-sdk-base@0.9.9
  - @crossmint/wallets-sdk@0.18.5

## 2.6.4

### Patch Changes

- Updated dependencies [da7fbb1]
- Updated dependencies [9ece4b2]
  - @crossmint/wallets-sdk@0.18.4
  - @crossmint/client-sdk-react-base@0.7.5

## 2.6.3

### Patch Changes

- dcbfab4: bump for payment method management
- Updated dependencies [8315976]
- Updated dependencies [dcbfab4]
  - @crossmint/wallets-sdk@0.18.3
  - @crossmint/client-sdk-base@1.7.4
  - @crossmint/common-sdk-base@0.9.8
  - @crossmint/client-sdk-react-base@0.7.4
  - @crossmint/client-sdk-auth@1.2.37
  - @crossmint/common-sdk-auth@1.0.59

## 2.6.2

### Patch Changes

- cc7ffd4: Updated CrossmintWalletProvider to consume shared state management from base provider, improving consistency across React implementations.
- Updated dependencies [9386174]
- Updated dependencies [cc7ffd4]
- Updated dependencies [25fbcf1]
  - @crossmint/client-signers@0.1.0
  - @crossmint/client-sdk-react-base@0.7.3
  - @crossmint/wallets-sdk@0.18.2

## 2.6.1

### Patch Changes

- Updated dependencies [2cae54d]
  - @crossmint/client-sdk-base@1.7.3
  - @crossmint/client-sdk-auth@1.2.36
  - @crossmint/client-sdk-react-base@0.7.2
  - @crossmint/common-sdk-auth@1.0.58
  - @crossmint/wallets-sdk@0.18.1

## 2.6.0

### Minor Changes

- 8fc9ed9: Adds ExportPrivateKey component to get the email or phone signer private key

### Patch Changes

- 7a1f5ca: Fix Submit button display for Firefox in Login and Verify OTP
- Updated dependencies [8fc9ed9]
- Updated dependencies [28e6fd3]
  - @crossmint/wallets-sdk@0.18.0
  - @crossmint/client-sdk-react-base@0.7.1

## 2.5.11

### Patch Changes

- Updated dependencies [4ab93e0]
  - @crossmint/client-sdk-react-base@0.7.0
  - @crossmint/wallets-sdk@0.17.0

## 2.5.10

### Patch Changes

- Updated dependencies [fb1cfdb]
- Updated dependencies [84d2bfd]
  - @crossmint/common-sdk-base@0.9.7
  - @crossmint/wallets-sdk@0.16.2
  - @crossmint/client-sdk-base@1.7.2
  - @crossmint/client-sdk-auth@1.2.35
  - @crossmint/client-sdk-react-base@0.6.9
  - @crossmint/common-sdk-auth@1.0.57

## 2.5.9

### Patch Changes

- a2c15a8: Fixed OTP verification error propagation
- Updated dependencies [a2c15a8]
  - @crossmint/wallets-sdk@0.16.1
  - @crossmint/client-sdk-react-base@0.6.8

## 2.5.8

### Patch Changes

- 5d4ecf6: Do not mutate config for createOnLogin prop
- Updated dependencies [5d4ecf6]
  - @crossmint/client-sdk-react-base@0.6.7

## 2.5.7

### Patch Changes

- Updated dependencies [615b84b]
- Updated dependencies [d09fa2c]
  - @crossmint/wallets-sdk@0.16.0
  - @crossmint/client-sdk-react-base@0.6.6

## 2.5.6

### Patch Changes

- 1080158: Add @solana/web3.js as peer dependency to resolve VersionedTransaction type mismatches. Users with different @solana/web3.js versions will now use the exact SDK version (1.98.1) to ensure type compatibility.
- Updated dependencies [78711c2]
- Updated dependencies [1080158]
- Updated dependencies [758d224]
  - @crossmint/client-sdk-react-base@0.6.5
  - @crossmint/wallets-sdk@0.15.1
  - @crossmint/common-sdk-base@0.9.6
  - @crossmint/client-sdk-auth@1.2.34
  - @crossmint/client-sdk-base@1.7.1
  - @crossmint/common-sdk-auth@1.0.56

## 2.5.5

### Patch Changes

- 621a4a9: Fix: Modal OTP not showing under certain signer setups

## 2.5.4

### Patch Changes

- Updated dependencies [105513c]
  - @crossmint/client-sdk-base@1.7.0
  - @crossmint/client-sdk-auth@1.2.33
  - @crossmint/client-sdk-react-base@0.6.4
  - @crossmint/common-sdk-auth@1.0.55

## 2.5.3

### Patch Changes

- Updated dependencies [9812c0c]
  - @crossmint/wallets-sdk@0.15.0
  - @crossmint/client-sdk-react-base@0.6.3

## 2.5.2

### Patch Changes

- Updated dependencies [8179d74]
  - @crossmint/client-sdk-react-base@0.6.2

## 2.5.1

### Patch Changes

- Updated dependencies [635b217]
  - @crossmint/wallets-sdk@0.14.3
  - @crossmint/client-sdk-react-base@0.6.1

## 2.5.0

### Minor Changes

- fe31db3: Consolidated auth logic into CrossmintAuthBaseProvider and refactored platform packages to extend it.

### Patch Changes

- Updated dependencies [fe31db3]
- Updated dependencies [fe31db3]
- Updated dependencies [1034e0f]
  - @crossmint/client-sdk-react-base@0.6.0
  - @crossmint/client-sdk-auth@1.2.32
  - @crossmint/client-sdk-window@1.0.5
  - @crossmint/wallets-sdk@0.14.2
  - @crossmint/client-sdk-base@1.6.4
  - @crossmint/common-sdk-auth@1.0.54

## 2.4.14

### Patch Changes

- Updated dependencies [b9fd4ed]
  - @crossmint/client-sdk-window@1.0.4
  - @crossmint/client-sdk-base@1.6.3
  - @crossmint/client-sdk-react-base@0.5.39
  - @crossmint/wallets-sdk@0.14.1
  - @crossmint/client-sdk-auth@1.2.31
  - @crossmint/common-sdk-auth@1.0.53

## 2.4.13

### Patch Changes

- Updated dependencies [c18048b]
  - @crossmint/wallets-sdk@0.14.0
  - @crossmint/client-sdk-react-base@0.5.38

## 2.4.12

### Patch Changes

- Updated dependencies [0b915b2]
  - @crossmint/client-sdk-react-base@0.5.37
  - @crossmint/wallets-sdk@0.13.1

## 2.4.11

### Patch Changes

- Updated dependencies [9a4fa46]
- Updated dependencies [544c9bd]
  - @crossmint/wallets-sdk@0.13.0
  - @crossmint/client-sdk-react-base@0.5.36

## 2.4.10

### Patch Changes

- 04c5808: Removing apex and boss
- Updated dependencies [04c5808]
  - @crossmint/common-sdk-base@0.9.5
  - @crossmint/client-sdk-auth@1.2.30
  - @crossmint/client-sdk-base@1.6.2
  - @crossmint/client-sdk-react-base@0.5.35
  - @crossmint/common-sdk-auth@1.0.52
  - @crossmint/wallets-sdk@0.12.5

## 2.4.9

### Patch Changes

- Updated dependencies [08c2d57]
- Updated dependencies [08c2d57]
- Updated dependencies [08c2d57]
  - @crossmint/wallets-sdk@0.12.4
  - @crossmint/client-sdk-react-base@0.5.34

## 2.4.8

### Patch Changes

- Updated dependencies [7338667]
- Updated dependencies [ecce8c1]
  - @crossmint/client-signers@0.0.20
  - @crossmint/wallets-sdk@0.12.3
  - @crossmint/client-sdk-react-base@0.5.33

## 2.4.7

### Patch Changes

- Updated dependencies [bae4c29]
  - @crossmint/client-sdk-react-base@0.5.32

## 2.4.6

### Patch Changes

- Updated dependencies [d1fa5c0]
  - @crossmint/client-signers@0.0.19
  - @crossmint/client-sdk-react-base@0.5.31
  - @crossmint/wallets-sdk@0.12.2

## 2.4.5

### Patch Changes

- Updated dependencies [f179ab8]
  - @crossmint/wallets-sdk@0.12.1
  - @crossmint/client-sdk-react-base@0.5.30

## 2.4.4

### Patch Changes

- Updated dependencies [96d002e]
  - @crossmint/wallets-sdk@0.12.0
  - @crossmint/client-sdk-react-base@0.5.29

## 2.4.3

### Patch Changes

- Updated dependencies [2be90b6]
- Updated dependencies [3da3b1c]
  - @crossmint/common-sdk-base@0.9.4
  - @crossmint/wallets-sdk@0.11.9
  - @crossmint/client-sdk-auth@1.2.29
  - @crossmint/client-sdk-base@1.6.1
  - @crossmint/client-sdk-react-base@0.5.28
  - @crossmint/common-sdk-auth@1.0.51

## 2.4.2

### Patch Changes

- Updated dependencies [6546b1b]
  - @crossmint/client-sdk-react-base@0.5.27
  - @crossmint/wallets-sdk@0.11.8

## 2.4.1

### Patch Changes

- 84e66df: Bumped dynamic version
- Updated dependencies [9a1bc3b]
  - @crossmint/wallets-sdk@0.11.7
  - @crossmint/client-sdk-react-base@0.5.26

## 2.4.0

### Minor Changes

- 40917df: v2 checkout: deprecate

### Patch Changes

- Updated dependencies [40917df]
  - @crossmint/client-sdk-base@1.6.0
  - @crossmint/client-sdk-auth@1.2.28
  - @crossmint/client-sdk-react-base@0.5.25
  - @crossmint/common-sdk-auth@1.0.50

## 2.3.4

### Patch Changes

- Updated dependencies [bd70d30]
  - @crossmint/wallets-sdk@0.11.6
  - @crossmint/client-sdk-react-base@0.5.24

## 2.3.3

### Patch Changes

- 57e4202: Improved email/phone signer input UI
- 4728def: Exported Signature type
- Updated dependencies [4728def]
  - @crossmint/wallets-sdk@0.11.5
  - @crossmint/client-sdk-react-base@0.5.23

## 2.3.2

### Patch Changes

- Updated dependencies [6960177]
  - @crossmint/common-sdk-base@0.9.3
  - @crossmint/client-sdk-auth@1.2.27
  - @crossmint/client-sdk-base@1.5.18
  - @crossmint/client-sdk-react-base@0.5.22
  - @crossmint/common-sdk-auth@1.0.49
  - @crossmint/wallets-sdk@0.11.4

## 2.3.1

### Patch Changes

- 6559e0c: Makes sure needsAuth is up to date
- 48a6d9f: Improved dialog a11y
- 52791f9: Update dependencies to resolve peer dep warnings
- Updated dependencies [6559e0c]
- Updated dependencies [52791f9]
  - @crossmint/wallets-sdk@0.11.3
  - @crossmint/client-sdk-base@1.5.17
  - @crossmint/common-sdk-base@0.9.2
  - @crossmint/client-sdk-react-base@0.5.21
  - @crossmint/client-sdk-auth@1.2.26
  - @crossmint/common-sdk-auth@1.0.48

## 2.3.0

### Minor Changes

- 6eb4438: Replace tailwind styles with emotion

## 2.2.20

### Patch Changes

- 74a6281: Stellar SDK support
- Updated dependencies [74a6281]
  - @crossmint/client-sdk-react-base@0.5.20
  - @crossmint/common-sdk-base@0.9.1
  - @crossmint/wallets-sdk@0.11.2
  - @crossmint/client-sdk-auth@1.2.25
  - @crossmint/client-sdk-base@1.5.16
  - @crossmint/common-sdk-auth@1.0.47

## 2.2.19

### Patch Changes

- Updated dependencies [2ee5dd6]
  - @crossmint/wallets-sdk@0.11.1
  - @crossmint/client-sdk-react-base@0.5.19

## 2.2.18

### Patch Changes

- 5495e50: Fix phone number source
- be2c5bf: Fixed style with non custodial signer ui
- 946912e: Update our twind implementation to use library mode
- Updated dependencies [bb25455]
- Updated dependencies [bb25455]
  - @crossmint/common-sdk-base@0.9.0
  - @crossmint/wallets-sdk@0.11.0
  - @crossmint/client-sdk-auth@1.2.24
  - @crossmint/client-sdk-base@1.5.15
  - @crossmint/client-sdk-react-base@0.5.18
  - @crossmint/common-sdk-auth@1.0.46

## 2.2.17

### Patch Changes

- 7a12798: Exposes an experimental way to login with oauth
- Updated dependencies [da46b20]
- Updated dependencies [2ad2a06]
  - @crossmint/wallets-sdk@0.10.17
  - @crossmint/client-sdk-window@1.0.3
  - @crossmint/client-sdk-react-base@0.5.17
  - @crossmint/client-sdk-base@1.5.14
  - @crossmint/client-sdk-auth@1.2.23
  - @crossmint/common-sdk-auth@1.0.45

## 2.2.16

### Patch Changes

- Updated dependencies [5b2b5bf]
- Updated dependencies [c13d001]
  - @crossmint/wallets-sdk@0.10.16
  - @crossmint/client-sdk-react-base@0.5.16

## 2.2.15

### Patch Changes

- 35f60d1: 9 digits OTP
- 4ea912c: SMS signer
- Updated dependencies [4ea912c]
- Updated dependencies [4ea912c]
  - @crossmint/client-sdk-react-base@0.5.15
  - @crossmint/common-sdk-base@0.8.5
  - @crossmint/wallets-sdk@0.10.15
  - @crossmint/client-sdk-auth@1.2.22
  - @crossmint/client-sdk-base@1.5.13
  - @crossmint/common-sdk-auth@1.0.44

## 2.2.14

### Patch Changes

- Updated dependencies [deff029]
- Updated dependencies [220e9c9]
  - @crossmint/client-sdk-window@1.0.2
  - @crossmint/client-sdk-base@1.5.12
  - @crossmint/client-sdk-react-base@0.5.14
  - @crossmint/wallets-sdk@0.10.14
  - @crossmint/client-sdk-auth@1.2.21
  - @crossmint/common-sdk-auth@1.0.43

## 2.2.13

### Patch Changes

- c7a5d49: embed: iframe allow persona
- Updated dependencies [99171e9]
- Updated dependencies [689e639]
- Updated dependencies [b573834]
  - @crossmint/client-sdk-window@1.0.1
  - @crossmint/client-sdk-base@1.5.11
  - @crossmint/client-sdk-react-base@0.5.13
  - @crossmint/wallets-sdk@0.10.13
  - @crossmint/client-sdk-auth@1.2.20
  - @crossmint/common-sdk-auth@1.0.42

## 2.2.12

### Patch Changes

- Updated dependencies [fa8da3f]
- Updated dependencies [fa12984]
  - @crossmint/common-sdk-base@0.8.4
  - @crossmint/wallets-sdk@0.10.12
  - @crossmint/client-sdk-auth@1.2.19
  - @crossmint/client-sdk-base@1.5.10
  - @crossmint/client-sdk-react-base@0.5.12
  - @crossmint/common-sdk-auth@1.0.41

## 2.2.11

### Patch Changes

- 174d730: checkout: order metadata
- Updated dependencies [174d730]
- Updated dependencies [b4fa1ce]
  - @crossmint/client-sdk-base@1.5.9
  - @crossmint/common-sdk-base@0.8.3
  - @crossmint/wallets-sdk@0.10.11
  - @crossmint/client-sdk-auth@1.2.18
  - @crossmint/client-sdk-react-base@0.5.11
  - @crossmint/common-sdk-auth@1.0.40

## 2.2.10

### Patch Changes

- Updated dependencies [21ed41d]
- Updated dependencies [21ed41d]
  - @crossmint/client-sdk-react-base@0.5.10
  - @crossmint/wallets-sdk@0.10.10

## 2.2.9

### Patch Changes

- c971473: Hides appleid code to support Chrome Extensions
- Updated dependencies [b791894]
- Updated dependencies [d567616]
  - @crossmint/wallets-sdk@0.10.9
  - @crossmint/client-sdk-react-base@0.5.9

## 2.2.8

### Patch Changes

- Updated dependencies [61d4d7d]
- Updated dependencies [6e2ff2e]
- Updated dependencies [16a6705]
  - @crossmint/wallets-sdk@0.10.8
  - @crossmint/client-sdk-react-base@0.5.8

## 2.2.7

### Patch Changes

- Updated dependencies [daaf328]
- Updated dependencies [6a342c4]
- Updated dependencies [dabb284]
  - @crossmint/wallets-sdk@0.10.7
  - @crossmint/client-sdk-react-base@0.5.7
  - @crossmint/common-sdk-base@0.8.2
  - @crossmint/client-sdk-auth@1.2.17
  - @crossmint/client-sdk-base@1.5.8
  - @crossmint/common-sdk-auth@1.0.39

## 2.2.6

### Patch Changes

- 2ab0922: Fixes generating wallet after Twitter login
- 9b8220a: Improved readme
- Updated dependencies [583757c]
  - @crossmint/wallets-sdk@0.10.6
  - @crossmint/client-sdk-react-base@0.5.6

## 2.2.5

### Patch Changes

- Updated dependencies [38abd83]
- Updated dependencies [38abd83]
- Updated dependencies [ba8495c]
  - @crossmint/wallets-sdk@0.10.5
  - @crossmint/common-sdk-base@0.8.1
  - @crossmint/client-signers@0.0.18
  - @crossmint/client-sdk-react-base@0.5.5
  - @crossmint/client-sdk-auth@1.2.16
  - @crossmint/client-sdk-base@1.5.7
  - @crossmint/common-sdk-auth@1.0.38

## 2.2.4

### Patch Changes

- d14b8bc: Fixed export issue with types
- Updated dependencies [7bf848c]
- Updated dependencies [d14b8bc]
  - @crossmint/client-sdk-auth@1.2.15
  - @crossmint/wallets-sdk@0.10.4
  - @crossmint/client-sdk-react-base@0.5.4

## 2.2.3

### Patch Changes

- Updated dependencies [4bd3d5b]
  - @crossmint/wallets-sdk@0.10.3
  - @crossmint/client-sdk-react-base@0.5.3

## 2.2.2

### Patch Changes

- Updated dependencies [e8e84bd]
  - @crossmint/wallets-sdk@0.10.2
  - @crossmint/client-sdk-react-base@0.5.2

## 2.2.1

### Patch Changes

- b5c13a7: Cleanup logging
- ac903cd: Added new 'Transaction' type
- Updated dependencies [ffb2d11]
- Updated dependencies [ac903cd]
- Updated dependencies [934aed9]
- Updated dependencies [b5c13a7]
- Updated dependencies [f1653dd]
- Updated dependencies [fe10244]
  - @crossmint/wallets-sdk@0.10.1
  - @crossmint/client-signers@0.0.17
  - @crossmint/client-sdk-react-base@0.5.1

## 2.2.0

### Minor Changes

- 9481d6c: Refactor wallet providers to use consolidated react-base implementation

### Patch Changes

- Updated dependencies [9481d6c]
- Updated dependencies [9481d6c]
- Updated dependencies [9481d6c]
  - @crossmint/common-sdk-base@0.8.0
  - @crossmint/client-sdk-react-base@0.5.0
  - @crossmint/wallets-sdk@0.10.0
  - @crossmint/client-sdk-auth@1.2.14
  - @crossmint/client-sdk-base@1.5.6
  - @crossmint/common-sdk-auth@1.0.37

## 2.1.4

### Patch Changes

- fd4c47b: Disable login with google when google is not a loginMethod

## 2.1.3

### Patch Changes

- d924fda: Support new extension-id header to run in Browser Extensions
- Updated dependencies [d924fda]
  - @crossmint/client-sdk-react-base@0.4.6
  - @crossmint/common-sdk-base@0.7.2
  - @crossmint/client-sdk-auth@1.2.13
  - @crossmint/client-sdk-base@1.5.5
  - @crossmint/common-sdk-auth@1.0.36
  - @crossmint/wallets-sdk@0.9.6

## 2.1.2

### Patch Changes

- 7a24d1a: Support appId in web for extensions
- f7ac507: Fix typescript error for CrossmintProvider
- Updated dependencies [030c56e]
  - @crossmint/wallets-sdk@0.9.5
  - @crossmint/client-sdk-react-base@0.4.5

## 2.1.1

### Patch Changes

- 039759d: Makes getOrCreateWallet return the wallet instance
- Updated dependencies [039759d]
  - @crossmint/client-sdk-react-base@0.4.4

## 2.1.0

### Minor Changes

- a302528: Fix issue with crossmint provider styles overriding client app styles

## 2.0.4

### Patch Changes

- 34d723f: Updates to crossmint.customAuth and handles logout properly
- dc3a720: fix passkey prompts verbiage
- Updated dependencies [34d723f]
- Updated dependencies [34d723f]
- Updated dependencies [34d723f]
  - @crossmint/client-sdk-react-base@0.4.3
  - @crossmint/common-sdk-base@0.7.1
  - @crossmint/wallets-sdk@0.9.4
  - @crossmint/client-sdk-auth@1.2.12
  - @crossmint/client-sdk-base@1.5.4
  - @crossmint/common-sdk-auth@1.0.35

## 2.0.3

### Patch Changes

- Updated dependencies [bc85816]
  - @crossmint/wallets-sdk@0.9.3
  - @crossmint/client-sdk-react-base@0.4.2

## 2.0.2

### Patch Changes

- bf146b1: Surfaced activity type from wallets sdk
- f49fba5: Renamed type Permission to DelegatedSigner
- Updated dependencies [ec09eb6]
- Updated dependencies [39b73aa]
- Updated dependencies [f49fba5]
- Updated dependencies [bf146b1]
- Updated dependencies [f49fba5]
  - @crossmint/wallets-sdk@0.9.2
  - @crossmint/client-sdk-react-base@0.4.1

## 2.0.1

### Patch Changes

- 4e059c1: Fixed bug with auto wallet creation for bring your own auth
- f46d3d7: experimental_setAuth in crossmint instance and use user.email for email signer
- Updated dependencies [f46d3d7]
- Updated dependencies [f46d3d7]
- Updated dependencies [fc6ed7c]
- Updated dependencies [f46d3d7]
- Updated dependencies [fc6ed7c]
  - @crossmint/common-sdk-base@0.7.0
  - @crossmint/wallets-sdk@0.9.1
  - @crossmint/client-sdk-react-base@0.4.0
  - @crossmint/client-sdk-auth@1.2.11
  - @crossmint/client-sdk-base@1.5.3
  - @crossmint/common-sdk-auth@1.0.34

## 2.0.0

### Major Changes

- d081ac9: Split CrossmintAuthProvider and CrossmintWalletProvider into completely decoupled, separate components, update wallet provider prop names for better clarity, and integrate changes into our new wallets version 2.5 SDK

### Patch Changes

- Updated dependencies [d081ac9]
- Updated dependencies [d081ac9]
- Updated dependencies [d081ac9]
  - @crossmint/client-sdk-react-base@0.3.0
  - @crossmint/wallets-sdk@0.9.0
  - @crossmint/common-sdk-base@0.6.0
  - @crossmint/client-sdk-auth@1.2.10
  - @crossmint/client-sdk-base@1.5.2
  - @crossmint/common-sdk-auth@1.0.33

## 1.19.21

### Patch Changes

- Updated dependencies [f27237a]
  - @crossmint/client-signers@0.0.16

## 1.19.20

### Patch Changes

- 611585d: Adapt endpoint

## 1.19.19

### Patch Changes

- 660e538: Adapt event interface (NCS)
- Updated dependencies [660e538]
  - @crossmint/client-signers@0.0.15

## 1.19.18

### Patch Changes

- Updated dependencies [8e4d900]
  - @crossmint/common-sdk-base@0.5.1
  - @crossmint/client-sdk-auth@1.2.9
  - @crossmint/client-sdk-base@1.5.1
  - @crossmint/client-sdk-react-base@0.2.16
  - @crossmint/common-sdk-auth@1.0.32
  - @crossmint/wallets-sdk@0.8.1

## 1.19.17

### Patch Changes

- Updated dependencies [e597884]
  - @crossmint/client-sdk-base@1.5.0
  - @crossmint/common-sdk-base@0.5.0
  - @crossmint/wallets-sdk@0.8.0
  - @crossmint/client-sdk-auth@1.2.8
  - @crossmint/client-sdk-react-base@0.2.15
  - @crossmint/common-sdk-auth@1.0.31

## 1.19.16

### Patch Changes

- 73cbe5b: NCS: Rename events
- Updated dependencies [73cbe5b]
  - @crossmint/client-signers@0.0.14

## 1.19.15

### Patch Changes

- 8f65e3c: Configure environment automatically
- Updated dependencies [6c50129]
  - @crossmint/client-sdk-react-base@0.2.14

## 1.19.14

### Patch Changes

- Updated dependencies [1586365]
  - @crossmint/client-signers@0.0.13

## 1.19.13

### Patch Changes

- Updated dependencies [e457da9]
  - @crossmint/client-signers@0.0.12

## 1.19.12

### Patch Changes

- db41c76: Adapting events payloads
- 1c6b6fe: Handle Device Key Share Mismatch
- Updated dependencies [db41c76]
  - @crossmint/client-signers@0.0.11

## 1.19.11

### Patch Changes

- Updated dependencies [e25ed59]
  - @crossmint/client-signers@0.0.10

## 1.19.10

### Patch Changes

- Updated dependencies [edc4198]
- Updated dependencies [01dd7af]
  - @crossmint/common-sdk-base@0.4.2
  - @crossmint/client-signers@0.0.9
  - @crossmint/client-sdk-auth@1.2.7
  - @crossmint/client-sdk-base@1.4.21
  - @crossmint/client-sdk-react-base@0.2.13
  - @crossmint/common-sdk-auth@1.0.30
  - @crossmint/wallets-sdk@0.7.7

## 1.19.9

### Patch Changes

- Updated dependencies [150a68a]
- Updated dependencies [150a68a]
  - @crossmint/wallets-sdk@0.7.6
  - @crossmint/common-sdk-base@0.4.1
  - @crossmint/client-sdk-react-base@0.2.12
  - @crossmint/client-sdk-auth@1.2.6
  - @crossmint/client-sdk-base@1.4.20
  - @crossmint/common-sdk-auth@1.0.29

## 1.19.8

### Patch Changes

- ea7a53e: Updated experimental ncs ui

## 1.19.7

### Patch Changes

- Updated dependencies [1921ada]
- Updated dependencies [1921ada]
  - @crossmint/client-sdk-react-base@0.2.11

## 1.19.6

### Patch Changes

- Updated dependencies [e24643c]
  - @crossmint/client-sdk-base@1.4.19
  - @crossmint/client-sdk-auth@1.2.5
  - @crossmint/client-sdk-react-base@0.2.10
  - @crossmint/common-sdk-auth@1.0.28
  - @crossmint/wallets-sdk@0.7.5

## 1.19.5

### Patch Changes

- Updated dependencies [27ed2c2]
  - @crossmint/common-sdk-auth@1.0.27
  - @crossmint/client-sdk-auth@1.2.4
  - @crossmint/wallets-sdk@0.7.4
  - @crossmint/client-sdk-react-base@0.2.9

## 1.19.4

### Patch Changes

- dc5d24d: Unifying Solana NCS signatures
- Updated dependencies [dc5d24d]
  - @crossmint/client-signers@0.0.8

## 1.19.3

### Patch Changes

- f644657: URL configurable

## 1.19.2

### Patch Changes

- e3c9a0b: Fix bug with experimental feature

## 1.19.1

### Patch Changes

- 100c1b5: Fixes build

## 1.19.0

### Minor Changes

- e96cb4a: Added experimental non custodial signers

## 1.18.5

### Patch Changes

- bb32766: version bump

## 1.18.4

### Patch Changes

- Updated dependencies [5acfc2f]
  - @crossmint/client-sdk-window@1.0.0
  - @crossmint/client-sdk-base@1.4.18
  - @crossmint/client-sdk-auth@1.2.3
  - @crossmint/client-sdk-react-base@0.2.8
  - @crossmint/common-sdk-auth@1.0.26
  - @crossmint/wallets-sdk@0.7.3

## 1.18.3

### Patch Changes

- Updated dependencies [1c71b43]
  - @crossmint/common-sdk-auth@1.0.25
  - @crossmint/client-sdk-auth@1.2.2
  - @crossmint/wallets-sdk@0.7.2
  - @crossmint/client-sdk-react-base@0.2.7

## 1.18.2

### Patch Changes

- dd64400: - Expose EVMSmartWalletChain type
  - Add isValidEVMChain to check if a chain is valid
- Updated dependencies [dd64400]
  - @crossmint/wallets-sdk@0.7.1
  - @crossmint/client-sdk-react-base@0.2.6

## 1.18.1

### Patch Changes

- Updated dependencies [487d336]
  - @crossmint/wallets-sdk@0.7.0
  - @crossmint/client-sdk-react-base@0.2.5

## 1.18.0

### Minor Changes

- 8cb19bf: - Removed "chain" property from CrossmintWalletProvider.

### Patch Changes

- Updated dependencies [8cb19bf]
  - @crossmint/wallets-sdk@0.6.0
  - @crossmint/client-sdk-react-base@0.2.4

## 1.17.5

### Patch Changes

- f729711: Expose two new types from wallets-sdk: WalletBalance, DelegatedSigner
- Updated dependencies [f729711]
  - @crossmint/wallets-sdk@0.5.3
  - @crossmint/client-sdk-react-base@0.2.3

## 1.17.4

### Patch Changes

- d177723: Fix issue when signing with backpack for solana smart wallets transactions
- Updated dependencies [d177723]
  - @crossmint/client-sdk-react-base@0.2.2
  - @crossmint/wallets-sdk@0.5.2

## 1.17.3

### Patch Changes

- Updated dependencies [58b967e]
- Updated dependencies [58b967e]
  - @crossmint/client-sdk-react-base@0.2.1
  - @crossmint/wallets-sdk@0.5.1

## 1.17.2

### Patch Changes

- Updated dependencies [5505a43]
  - @crossmint/client-sdk-auth@1.2.1

## 1.17.1

### Patch Changes

- Updated dependencies [89deaad]
- Updated dependencies [89deaad]
- Updated dependencies [615a8c1]
- Updated dependencies [fcf3c21]
  - @crossmint/common-sdk-base@0.4.0
  - @crossmint/client-sdk-react-base@0.2.0
  - @crossmint/client-sdk-auth@1.2.0
  - @crossmint/wallets-sdk@0.5.0
  - @crossmint/client-sdk-base@1.4.17
  - @crossmint/common-sdk-auth@1.0.24

## 1.17.0

### Minor Changes

- 648ad21: Added support for web3 eoa functionality

### Patch Changes

- Updated dependencies [648ad21]
- Updated dependencies [30841fa]
  - @crossmint/client-sdk-auth@1.1.26
  - @crossmint/wallets-sdk@0.4.4
  - @crossmint/client-sdk-react-base@0.1.1

## 1.16.9

### Patch Changes

- a47515a: embed: sui wallet connection
- Updated dependencies [0175422]
- Updated dependencies [0175422]
  - @crossmint/client-sdk-react-base@0.1.0
  - @crossmint/wallets-sdk@0.4.3

## 1.16.8

### Patch Changes

- Updated dependencies [b9bf059]
  - @crossmint/client-sdk-base@1.4.16
  - @crossmint/client-sdk-auth@1.1.25
  - @crossmint/common-sdk-auth@1.0.23
  - @crossmint/wallets-sdk@0.4.2

## 1.16.7

### Patch Changes

- 952630a: Adding boss
- Updated dependencies [952630a]
  - @crossmint/common-sdk-base@0.3.4
  - @crossmint/client-sdk-auth@1.1.24
  - @crossmint/client-sdk-base@1.4.15
  - @crossmint/common-sdk-auth@1.0.22
  - @crossmint/wallets-sdk@0.4.1

## 1.16.6

### Patch Changes

- Updated dependencies [4702bda]
- Updated dependencies [4702bda]
  - @crossmint/wallets-sdk@0.4.0
  - @crossmint/common-sdk-base@0.3.3
  - @crossmint/client-sdk-auth@1.1.23
  - @crossmint/client-sdk-base@1.4.14
  - @crossmint/common-sdk-auth@1.0.21

## 1.16.5

### Patch Changes

- 3f9d7bc: embed: crypto default switch + pirate currency
- Updated dependencies [3f9d7bc]
  - @crossmint/client-sdk-base@1.4.13
  - @crossmint/client-sdk-auth@1.1.22
  - @crossmint/common-sdk-auth@1.0.20
  - @crossmint/wallets-sdk@0.3.2

## 1.16.4

### Patch Changes

- Updated dependencies [1419305]
  - @crossmint/wallets-sdk@0.3.1

## 1.16.3

### Patch Changes

- 68883cd: Tailwind styles: Disable preflight fix style override

## 1.16.2

### Patch Changes

- 397972c: Update readme
- 7353088: Replace headlessui passkey prompt with our own dialog
- Updated dependencies [f062aee]
  - @crossmint/wallets-sdk@0.3.0

## 1.16.1

### Patch Changes

- Updated dependencies [ca39114]
  - @crossmint/wallets-sdk@0.2.2

## 1.16.0

### Minor Changes

- 025a5a2: Migrated to new wallets-sdk package for evm and solana smart wallets.

### Patch Changes

- Updated dependencies [9c71ce8]
  - @crossmint/wallets-sdk@0.2.1

## 1.15.3

### Patch Changes

- 063ae65: Upgrade dynamic to v4
- Updated dependencies [063ae65]
  - @crossmint/client-sdk-smart-wallet@0.3.1
  - @crossmint/client-sdk-base@1.4.12
  - @crossmint/client-sdk-auth@1.1.21
  - @crossmint/common-sdk-auth@1.0.19

## 1.15.2

### Patch Changes

- 27f230f: fixed passkey prompts and wallet persistence
- Updated dependencies [27f230f]
  - @crossmint/client-sdk-smart-wallet@0.3.0

## 1.15.1

### Patch Changes

- e44e488: embed crypto: tweak error messages

## 1.15.0

### Minor Changes

- 98d8197: - use Wallet API internally
  - passkey credential generation
  - custom errors

### Patch Changes

- Updated dependencies [98d8197]
  - @crossmint/client-sdk-smart-wallet@0.2.0

## 1.14.9

### Patch Changes

- Updated dependencies [3712dd5]
  - @crossmint/client-sdk-window@0.2.3
  - @crossmint/client-sdk-base@1.4.11
  - @crossmint/client-sdk-auth@1.1.20
  - @crossmint/client-sdk-smart-wallet@0.1.36
  - @crossmint/common-sdk-auth@1.0.18

## 1.14.8

### Patch Changes

- b1d7f0c: EmbeddedAuthForm: Fix google icon size initial render

## 1.14.7

### Patch Changes

- Updated dependencies [c83894c]
  - @crossmint/client-sdk-base@1.4.10
  - @crossmint/client-sdk-auth@1.1.19
  - @crossmint/client-sdk-smart-wallet@0.1.35
  - @crossmint/common-sdk-auth@1.0.17

## 1.14.6

### Patch Changes

- 9101604: Fix dont show continue with google btn if contains plus

## 1.14.5

### Patch Changes

- 1da0e1e: Fix auth otp resend btn timeout and bug

## 1.14.4

### Patch Changes

- 457dde3: Fixed onLoginSuccess callback bug, exposed prefetchOAuthUrls prop

## 1.14.3

### Patch Changes

- c3750a1: Fixed bug with onSuccessLogin callback

## 1.14.2

### Patch Changes

- debc562: Added callback for successful logins onLoginSuccess
- 4441c35: Added default email value prop

## 1.14.1

### Patch Changes

- 540aa2c: Prevent unnecessary calls to API when user is logged in

## 1.14.0

### Minor Changes

- e8022e8: New UI look and feel

## 1.13.13

### Patch Changes

- d18adfe: Fixed bug with stale jwt re-render

## 1.13.12

### Patch Changes

- Updated dependencies [5cf34dd]
  - @crossmint/client-sdk-base@1.4.9
  - @crossmint/client-sdk-auth@1.1.18
  - @crossmint/client-sdk-smart-wallet@0.1.34
  - @crossmint/common-sdk-auth@1.0.16

## 1.13.11

### Patch Changes

- 449737b: auth: initializing status
- Updated dependencies [87b10d1]
  - @crossmint/common-sdk-auth@1.0.15
  - @crossmint/client-sdk-auth@1.1.17

## 1.13.10

### Patch Changes

- Updated dependencies [940add8]
  - @crossmint/common-sdk-base@0.3.2
  - @crossmint/client-sdk-auth@1.1.16
  - @crossmint/client-sdk-base@1.4.8
  - @crossmint/client-sdk-smart-wallet@0.1.33
  - @crossmint/common-sdk-auth@1.0.14

## 1.13.9

### Patch Changes

- Updated dependencies [5b05a67]
  - @crossmint/client-sdk-base@1.4.7
  - @crossmint/client-sdk-auth@1.1.15
  - @crossmint/client-sdk-smart-wallet@0.1.32
  - @crossmint/common-sdk-auth@1.0.13

## 1.13.8

### Patch Changes

- Updated dependencies [9c244a3]
  - @crossmint/client-sdk-base@1.4.6
  - @crossmint/client-sdk-auth@1.1.14
  - @crossmint/client-sdk-smart-wallet@0.1.31
  - @crossmint/common-sdk-auth@1.0.12

## 1.13.7

### Patch Changes

- b4dbe5c: Better error handling for not supported Pay with Crypto chains

## 1.13.6

### Patch Changes

- da0e68f: fixed animation ux

## 1.13.5

### Patch Changes

- Updated dependencies [cef1981]
  - @crossmint/common-sdk-auth@1.0.11
  - @crossmint/client-sdk-auth@1.1.13

## 1.13.4

### Patch Changes

- ad37d5e: Updated Readme
- Updated dependencies [345cdc3]
  - @crossmint/client-sdk-base@1.4.5
  - @crossmint/client-sdk-auth@1.1.12
  - @crossmint/client-sdk-smart-wallet@0.1.30
  - @crossmint/common-sdk-auth@1.0.10

## 1.13.3

### Patch Changes

- 67f6a2d: fixed css rule warning

## 1.13.2

### Patch Changes

- 9183b02: Renames logo files and powered by => secured by

## 1.13.1

### Patch Changes

- 574f85e: Improved error verbiage around whitelisting api key in auth
- c4135ab: Flagging React Hosted V2 component as deprecated
- Updated dependencies [574f85e]
  - @crossmint/client-sdk-auth@1.1.11

## 1.13.0

### Minor Changes

- da9f6d4: Removing the alpha flag from Hosted V3 SDK

## 1.12.2

### Patch Changes

- cc64066: added twitter auth
- Updated dependencies [cc64066]
  - @crossmint/common-sdk-auth@1.0.9
  - @crossmint/client-sdk-auth@1.1.10

## 1.12.1

### Patch Changes

- 75f80cf: revert: pnpm catalog
- Updated dependencies [75f80cf]
  - @crossmint/client-sdk-smart-wallet@0.1.29
  - @crossmint/client-sdk-window@0.2.2
  - @crossmint/client-sdk-base@1.4.4
  - @crossmint/client-sdk-auth@1.1.9
  - @crossmint/common-sdk-auth@1.0.8

## 1.12.0

### Minor Changes

- 1f33c36: Flagging Embedded v2 component as deprecated

## 1.11.5

### Patch Changes

- b9041e2: Added support for passing in a payer in Embedded V3 when using pay with crypto.
- Updated dependencies [b9041e2]
  - @crossmint/client-sdk-base@1.4.3
  - @crossmint/client-sdk-auth@1.1.8
  - @crossmint/client-sdk-smart-wallet@0.1.28
  - @crossmint/common-sdk-auth@1.0.7

## 1.11.4

### Patch Changes

- 01b8575: Embedded checkout v3 component is no longer alpha

## 1.11.3

### Patch Changes

- 32e9c60: hosted: fix typo
- Updated dependencies [32e9c60]
  - @crossmint/client-sdk-base@1.4.2
  - @crossmint/client-sdk-auth@1.1.7
  - @crossmint/client-sdk-smart-wallet@0.1.27
  - @crossmint/common-sdk-auth@1.0.6

## 1.11.2

### Patch Changes

- Updated dependencies [92dc9ea]
  - @crossmint/client-sdk-auth@1.1.6

## 1.11.1

### Patch Changes

- e267c9f: chore: remove source maps
- Updated dependencies [e267c9f]
  - @crossmint/client-sdk-smart-wallet@0.1.26
  - @crossmint/client-sdk-window@0.2.1
  - @crossmint/client-sdk-auth@1.1.5
  - @crossmint/client-sdk-base@1.4.1
  - @crossmint/common-sdk-auth@1.0.5
  - @crossmint/common-sdk-base@0.3.1

## 1.11.0

### Minor Changes

- 548c4d9: feat: hosted v3 alpha

### Patch Changes

- 019ddc2: chore: fix pino-pretty warning
- Updated dependencies [548c4d9]
  - @crossmint/client-sdk-window@0.2.0
  - @crossmint/client-sdk-base@1.4.0
  - @crossmint/client-sdk-auth@1.1.4
  - @crossmint/client-sdk-smart-wallet@0.1.25
  - @crossmint/common-sdk-auth@1.0.4

## 1.10.7

### Patch Changes

- Updated dependencies [d072a64]
  - @crossmint/client-sdk-base@1.3.4
  - @crossmint/client-sdk-auth@1.1.3
  - @crossmint/client-sdk-smart-wallet@0.1.24
  - @crossmint/common-sdk-auth@1.0.3

## 1.10.6

### Patch Changes

- cb9a149: replaced wagmi package with dynamics DynamicEmbeddedWidget
- Updated dependencies [6ab0ac1]
- Updated dependencies [cb9a149]
  - @crossmint/client-sdk-base@1.3.3
  - @crossmint/client-sdk-auth@1.1.2
  - @crossmint/client-sdk-smart-wallet@0.1.23
  - @crossmint/common-sdk-auth@1.0.2

## 1.10.5

### Patch Changes

- Updated dependencies [67c82a1]
  - @crossmint/client-sdk-auth@1.1.1

## 1.10.4

### Patch Changes

- 92b5abc: Catch auth errors and show useful info to users
- Updated dependencies [92b5abc]
- Updated dependencies [92b5abc]
  - @crossmint/common-sdk-auth@1.0.1
  - @crossmint/client-sdk-auth@1.1.0

## 1.10.3

### Patch Changes

- 1d39a08: embed: improve dynamic.xyz behavior

## 1.10.2

### Patch Changes

- 5034e43: embed v3: downgrade dynamic to v2

## 1.10.1

### Patch Changes

- cfcc814: embed v3: lazy import

## 1.10.0

### Minor Changes

- b924ded: Adds support for custom refresh route for secure auth with httponly cookies
- 8f738d0: Abstracts away all auth elements to auth sdks

### Patch Changes

- 8951068: Added web3 eoa authentication
- ea8ce4d: embed: add Order type
- eda52dc: Fixed styles
- 8a496be: embed: force client key
- Updated dependencies [8f738d0]
- Updated dependencies [b924ded]
- Updated dependencies [e30569f]
- Updated dependencies [8951068]
- Updated dependencies [ea8ce4d]
- Updated dependencies [b924ded]
- Updated dependencies [8f738d0]
- Updated dependencies [8f738d0]
  - @crossmint/client-sdk-auth@1.0.0
  - @crossmint/common-sdk-auth@1.0.0
  - @crossmint/client-sdk-base@1.3.2
  - @crossmint/common-sdk-base@0.3.0
  - @crossmint/client-sdk-smart-wallet@0.1.22

## 1.9.3

### Patch Changes

- aecf9b0: Added support for tree shaking

## 1.9.2

### Patch Changes

- Updated dependencies [2c7561c]
  - @crossmint/client-sdk-base@1.3.1
  - @crossmint/client-sdk-smart-wallet@0.1.21
  - @crossmint/common-sdk-auth@0.2.3
  - @crossmint/client-sdk-auth@0.2.3

## 1.9.1

### Patch Changes

- 92475fc: Send api key in header in oauth fetch
- 10daae9: embed v3: dynamic.xyz tweak

## 1.9.0

### Minor Changes

- 2bb838a: Added AmbeddedAuthForm and removed iframe auth dialog
- e9f1b9c: Breaking Change: Renamed showWalletModals to showPasskeyHelpers

### Patch Changes

- Updated dependencies [2bb838a]
  - @crossmint/common-sdk-auth@0.2.2
  - @crossmint/client-sdk-auth@0.2.2

## 1.8.0

### Minor Changes

- 88a801d: feat: embed v3 initial alpha release

### Patch Changes

- cd15716: Moves cookie names to @crossmint/common-sdk-auth
- fe06a3e: Use new type names for auth
- Updated dependencies [63ea1dc]
- Updated dependencies [fe06a3e]
- Updated dependencies [88a801d]
- Updated dependencies [cd15716]
  - @crossmint/client-sdk-window@0.1.0
  - @crossmint/common-sdk-auth@0.2.1
  - @crossmint/client-sdk-base@1.3.0
  - @crossmint/client-sdk-auth@0.2.1
  - @crossmint/client-sdk-smart-wallet@0.1.20

## 1.7.1

### Patch Changes

- dc2d2a2: Adds entrypoint to make sure twind is instantiated

## 1.7.0

### Minor Changes

- fef3252: Adds new loginOptions property that specifies different sign in methods

### Patch Changes

- 233740d: Changes jwt cookie name

## 1.6.1

### Patch Changes

- aa255a8: Fixes missing type import
- 5b6b197: Removes dynamic tailwind classes
- 127ccc6: Moves from auth core to new auth sdk
- Updated dependencies [127ccc6]
- Updated dependencies [127ccc6]
  - @crossmint/client-sdk-auth@0.2.0
  - @crossmint/common-sdk-auth@0.2.0

## 1.6.0

### Minor Changes

- 5387811: Add the user profile

### Patch Changes

- 9bfb18f: Avoids re-renders with refresh token
- Updated dependencies [5387811]
  - @crossmint/client-sdk-auth-core@1.4.0

## 1.5.0

### Minor Changes

- eece432: Makes SDK listen to initial one-time refresh token to then fetch all auth material.

### Patch Changes

- eff943c: Added wallet passkey prompts
- Updated dependencies [eece432]
- Updated dependencies [eff943c]
  - @crossmint/client-sdk-auth-core@1.3.0
  - @crossmint/client-sdk-smart-wallet@0.1.19

## 1.4.1

### Patch Changes

- 1ae2a5a: Makes sure refreshAuthMaterial is only ran once at a time

## 1.4.0

### Minor Changes

- 584cd20: Updates postmessage events to receive refresh token from auth frame
  Saves refresh token in cookie
  Uses refresh token to fetch new authentication material on page load and before session expires

### Patch Changes

- Updated dependencies [584cd20]
- Updated dependencies [584cd20]
  - @crossmint/client-sdk-auth-core@1.2.0
  - @crossmint/common-sdk-base@0.2.0
  - @crossmint/client-sdk-base@1.2.8
  - @crossmint/client-sdk-smart-wallet@0.1.18

## 1.3.24

### Patch Changes

- Updated dependencies [e8a4dec]
  - @crossmint/client-sdk-smart-wallet@0.1.17

## 1.3.23

### Patch Changes

- cc901c2: Expose smart wallet signer types

## 1.3.22

### Patch Changes

- 6dc362a: Added Twind, a lightweight css-in-js tailwind compiler
- Updated dependencies [08177a6]
  - @crossmint/client-sdk-smart-wallet@0.1.16
  - @crossmint/client-sdk-base@1.2.7
  - @crossmint/client-sdk-auth-core@1.1.7

## 1.3.21

### Patch Changes

- Updated dependencies [df3b150]
  - @crossmint/client-sdk-smart-wallet@0.1.15

## 1.3.20

### Patch Changes

- 428b8b9: Remove jwt prop from `CrossmintProvider`

## 1.3.19

### Patch Changes

- ada9c69: Changed auth modal close button default color

## 1.3.18

### Patch Changes

- 16d7d56: Fix hydration error issue
- bb0d53e: Removes horizontal padding from the AuthModal to avoid clipping iframe.

## 1.3.17

### Patch Changes

- b2439fb: Update readme to include smart wallet quickstart

## 1.3.16

### Patch Changes

- 77d1846: Export smart wallet errors
- Updated dependencies [77d1846]
  - @crossmint/client-sdk-smart-wallet@0.1.14

## 1.3.15

### Patch Changes

- 43806fd: Fixed auth modal string url bug

## 1.3.14

### Patch Changes

- e5f3904: Responsive modal
- f80e488: allow auth and wallet providers to use all smart wallet supported chains. Rename smart wallet SDK chain export.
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

- 16c58af: Add option to specify signer in CrossmintWalletProvider and simplify interface.
- 910403e: - **@crossmint/client-sdk-smart-wallet**: Fixed an issue where checking if running on the client was done too early, causing issues with Next.js. Moved the check to a function call instead.
  - **@crossmint/client-sdk-react-ui**: Updated React version to ^18.3.0.
  - **@crossmint/client-sdk-auth-core**: Updated React version to ^18.3.0. Fixed a hydration error when rendering the auth modal.
- Updated dependencies [f80e488]
- Updated dependencies [d8bf3d5]
- Updated dependencies [d69cf70]
- Updated dependencies [30f42da]
- Updated dependencies [910403e]
- Updated dependencies [456daec]
  - @crossmint/client-sdk-smart-wallet@0.1.13
  - @crossmint/client-sdk-auth-core@1.1.6
  - @crossmint/client-sdk-base@1.2.6
  - @crossmint/common-sdk-base@0.1.4

## 1.3.13

### Patch Changes

- 3865983: Add `appearance` prop to improve UI customization:

  - `@crossmint/common-sdk-base`: Added two fields to `UIConfigColors`: inputBackground and buttonBackground
  - `@crossmint/client-sdk-auth-core`: Implement `appearance` prop functionality
  - `@crossmint/client-sdk-react-ui`: Integrate `appearance` prop for UI components

  This change allows for better customization of the UI across all packages that depend on these modules.

- Updated dependencies [3865983]
  - @crossmint/client-sdk-auth-core@1.1.5
  - @crossmint/common-sdk-base@0.1.3
  - @crossmint/client-sdk-base@1.2.5
  - @crossmint/client-sdk-smart-wallet@0.1.12

## 1.3.12

### Patch Changes

- Updated dependencies [f8f0c66]
  - @crossmint/client-sdk-base@1.2.4
  - @crossmint/client-sdk-smart-wallet@0.1.11

## 1.3.11

### Patch Changes

- 36204ce: fix error handling issue
- Updated dependencies [4c5d88b]
  - @crossmint/client-sdk-smart-wallet@0.1.10

## 1.3.10

### Patch Changes

- Updated dependencies [ab9f579]
  - @crossmint/client-sdk-auth-core@1.1.4

## 1.3.9

### Patch Changes

- 171924e: Add CrossmintWalletProvider and improve speed
- Updated dependencies [171924e]
  - @crossmint/client-sdk-smart-wallet@0.1.9

## 1.3.8

### Patch Changes

- Updated dependencies [c63fafe]
  - @crossmint/client-sdk-auth-core@1.1.3

## 1.3.7

### Patch Changes

- Updated dependencies [a124584]
  - @crossmint/client-sdk-smart-wallet@0.1.8

## 1.3.6

### Patch Changes

- @crossmint/client-sdk-auth-core@1.1.2

## 1.3.5

### Patch Changes

- Updated dependencies [691f8f8]
  - @crossmint/client-sdk-smart-wallet@0.1.7

## 1.3.4

### Patch Changes

- Updated dependencies [8f56ddf]
  - @crossmint/common-sdk-base@0.1.2
  - @crossmint/client-sdk-base@1.2.3
  - @crossmint/client-sdk-smart-wallet@0.1.6

## 1.3.3

### Patch Changes

- Updated dependencies [443372b]
  - @crossmint/client-sdk-smart-wallet@0.1.5

## 1.3.2

### Patch Changes

- 5c60365: Export EVMSmartWallet & Chain types

## 1.3.1

### Patch Changes

- Updated dependencies [12b5eac]
  - @crossmint/client-sdk-base@1.2.2
  - @crossmint/common-sdk-base@0.1.1
  - @crossmint/client-sdk-smart-wallet@0.1.4

## 1.3.0

### Minor Changes

- 71b3778: Added Crossmint auth provider

### Patch Changes

- Updated dependencies [e9060b6]
- Updated dependencies [7bdb67f]
  - @crossmint/client-sdk-auth-core@1.1.1
  - @crossmint/client-sdk-smart-wallet@0.1.3

## 1.2.2

### Patch Changes

- Updated dependencies [a9b57fa]
  - @crossmint/common-sdk-base@0.1.0
  - @crossmint/client-sdk-base@1.2.1

## 1.2.1

### Patch Changes

- 65bcbee: embed: fiat fix live updating params

## 1.2.0

### Minor Changes

- c5f8027: Bump @solana/web3.js

### Patch Changes

- Updated dependencies [c5f8027]
  - @crossmint/client-sdk-base@1.2.0

## 1.1.11

### Patch Changes

- 655f990: bump
- Updated dependencies [655f990]
  - @crossmint/client-sdk-base@1.1.14
