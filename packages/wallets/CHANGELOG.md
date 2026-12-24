# @crossmint/wallets-sdk

## 1.28.1

### Patch Changes

- Updated dependencies [6d138b1]
  - @crossmint/client-sdk-window@1.3.0
  - @crossmint/common-sdk-auth@1.1.46

## 1.28.0

### Minor Changes

- 2c57e32: Android device signers now throw `DeviceKeystoreUnavailableError` when the Android Keystore refuses to sign with a key that it still holds, instead of a generic native error. The key is kept: a restart usually fixes this, so ask the user to restart the device. The error's `details` carry the Keystore's error code and retry advice for diagnosis.

### Patch Changes

- Updated dependencies [2c57e32]
  - @crossmint/common-sdk-base@0.14.0
  - @crossmint/common-sdk-auth@1.1.45

## 1.27.1

### Patch Changes

- be1bf7e: Remove unused deprecated `@hey-api/client-fetch` runtime dependency and switch OpenAPI code generation to type-only output.

## 1.27.0

### Minor Changes

- f989825: Device signer key storages can now create ML-DSA-87 and ML-DSA-65 keys, two post-quantum signature algorithms. ML-DSA-87 is the preferred one, and wallets still ask the storage for P-256 keys only.

  `DeviceSignerKeyStorage.generateKey` takes an optional `algorithms` list, and the new `signature()` method gives a raw signature.

  On React Native, the native device signer key storage supports these calls. Expo Go keeps P-256 keys.

- 2f854a7: New Stellar wallets ask the device key storage for an ML-DSA-87 device signer key, and use a P-256 key when the device cannot create one.
- b26cd2a: On web, new Stellar wallets now get an ML-DSA-87 device signer key, and a P-256 key when the browser cannot create one.
- 516a7ad: Export `TransactionConfirmationTimeoutError` with `transactionId` so callers can catch it via `instanceof` and keep polling the pending transaction instead of submitting a duplicate retry.

## 1.26.0

### Minor Changes

- 732cecb: Add `wallet.cancel(transactionId)` to cancel transactions awaiting approval via `PATCH /2025-06-09/wallets/{walletLocator}/transactions/{transactionId}`.

### Patch Changes

- cc6549c: Remove the deprecated Chiliz chain (`chiliz`) from the SDK.

  The chain name is removed from `EVMBlockchain` and from the `BLOCKCHAIN_TO_COPY_NAME` and `BLOCKCHAIN_TO_CHAIN_ID` maps
  in `@crossmint/common-sdk-base`. `chiliz` and `chiliz-spicy-testnet` are gone from the wallets OpenAPI spec in
  `@crossmint/wallets-sdk`.

  Migration: use a supported chain. Code that passes `chiliz` no longer compiles. At runtime, common display-name and
  chain-ID lookups return `undefined`.

- Updated dependencies [cc6549c]
  - @crossmint/common-sdk-base@0.13.8
  - @crossmint/common-sdk-auth@1.1.44

## 1.25.3

### Patch Changes

- e0655ed: Remove the deprecated Mantle chain (`mantle`, `mantle-sepolia`) from the SDK.

  The chain names are removed from `EVMBlockchain`, `EVMBlockchainTestnet` and from the
  `BLOCKCHAIN_TO_COPY_NAME` and `BLOCKCHAIN_TO_CHAIN_ID` maps in `@crossmint/common-sdk-base`.
  `@crossmint/wallets-sdk` no longer lists Mantle as a smart-wallet chain, and it is gone from the wallets OpenAPI spec.

  Migration: use a supported chain. Code that passes `mantle` or `mantle-sepolia` no longer compiles. At runtime,
  wallet-chain validation throws an `InvalidChainError`, and common display-name and chain-ID lookups return `undefined`.

- 482db5a: Email and phone signers with a custom `onAuthRequired` OTP screen: a wrong OTP no longer cancels the signature. `verifyOtp` still throws `OtpValidationError`, and the signature stays pending so the user can retry with the right code. A code rejected as unauthorized (HTTP 401, for example because the user's Crossmint JWT expired) still fails the signature right away. If the user gives up (the app calls `reject`, or `onAuthRequired` returns without a correct code), the signature fails with that `OtpValidationError`.
- Updated dependencies [e0655ed]
- Updated dependencies [8abf100]
  - @crossmint/common-sdk-base@0.13.7
  - @crossmint/client-sdk-window@1.2.1
  - @crossmint/client-signers@0.3.2
  - @crossmint/common-sdk-auth@1.1.43

## 1.25.2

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
  - @crossmint/common-sdk-auth@1.1.42

## 1.25.1

### Patch Changes

- @crossmint/common-sdk-auth@1.1.41

## 1.25.0

### Minor Changes

- 3ec685e: Quorum (m-of-n) signers on Solana, as on EVM and Stellar. `approve()` signs every held member the API designated, each over its own message; a quorum is created, added, removed and acts as recovery method or signer, a key that is only a member acts as its quorum, and `recover()` registers the device signer through a recovery quorum. This supersedes the earlier notes that the API takes no quorum signer on Solana and that signing as a quorum there throws `QuorumSignerNotSupportedError`.

  New `approvingMembers` option on `send`, `sendTransaction`, `addSigner`, `removeSigner`, `addRecoveryMethod`, `removeRecoveryMethod` and `recover`: the members that approve a quorum's request, as locators or member configs (a server member given by its secret is sent as its derived address). On Solana a quorum signer or approver needs them: without them the call throws `QuorumApprovingMembersRequiredError` before any request. On Solana `recover({ approvingMembers })` saves the member locators (never keys) in the device signer key storage, next to the saved device locator, so a later recovery, the automatic one included, removes the old device signer with them; a removal that cannot be created keeps both for the next visit, and they are cleared once it is created. `DeviceSignerKeyStorage` gains `saveApprovingMembers` and `getSavedApprovingMembers` (no-op defaults; the browser and React Native storages implement them). The SDK never picks members. EVM and Stellar forward them, and the API validates them.

  Transaction results carry `validUntil` (ISO string) when the API sends one: a Solana quorum transaction awaiting approval is cancelled after it. A cancelled transaction throws `TransactionCancelledError` (a `TransactionFailedError` with `transactionId`) from `approve()` and from the wait for it to land. `QUORUM_APPROVING_MEMBERS_REQUIRED`, `QUORUM_MEMBER_NOT_DESIGNATED`, `QUORUM_TOO_MANY_ENVELOPE_SIGNERS`, `SIGNER_KEY_IN_USE`, `QUORUM_THRESHOLD_TOO_HIGH_FOR_CHAIN` and `QUORUM_THRESHOLD_UNSUPPORTED` surface as `QuorumRequestError` reasons. `send()` sends `approvingMembers` to the token-transfers endpoint, which takes them once the API's send-token change ships.

### Patch Changes

- bc9a07f: API rejections in the quorum flows now surface as typed errors that keep the API's message and `code` instead of the raw response body: `removeSigner`/`removeRecoveryMethod` throw `SignerOperationRejectedError` (and `QuorumRequestError` for `LAST_RECOVERY_SIGNER` and the other quorum codes), `approve()` throws the new `QuorumApprovalRejectedError` — carrying the rejected member's `signerLocator` — when the API rejects the approval of a member of a pending quorum while the request still awaits the others (other rejected approvals still throw `TransactionFailedError` / `SignatureFailedError`), and `WalletCreationError` exposes the API message plus `apiErrorCode`. `TransactionFailedError` is now exported from the package.
- bc9a07f: Quorum signer QA fixes: a quorum with a missing `members` list or an unsupported member type throws `InvalidRecoveryConfigError` instead of a `TypeError` or a `null` member; a server member the API lists as `external-wallet` matches its quorum, so `createWallet` no longer throws for a wallet it just created; `useRecoveryMethod` rereads the wallet's recovery quorums when it does not find a member locally; a key that does not sign an approval within 5 minutes throws `ApprovalSigningTimeoutError` instead of blocking later approvals. In the React and React Native providers, an SDK error keeps `code: "unknown"` and carries its own code in the new `sdkCode` field, only fetch failures count as `network`, two `createWallet` calls in the same tick send one request, and an email, phone or passkey member of a recovery quorum starts the WebView or passkey setup like a top-level recovery method does.
  - @crossmint/common-sdk-auth@1.1.40

## 1.24.1

### Patch Changes

- 86ede5c: Add HTML anchors to headings in generated SDK reference docs, so links to class members such as `#constructor` resolve

## 1.24.0

### Minor Changes

- 2132d18: A key that is only a quorum member acts as its quorum. With no `signer` option, `send`, `sendTransaction` (every chain), `signMessage` and `signTypedData` create the request as that key's quorum, and throw `QuorumSelectionAmbiguousError` when the key is a member of several quorums. `signMessage` and `signTypedData` take a `signer` option, like `send`, so `signer: "quorum:<id>"` requests an ERC-1271 signature as that quorum. A request made as a quorum, named or inferred, is created unsigned and returned as with `prepareOnly: true`: `transactionId` with `hash` and `explorerLink` undefined, or `signatureId` with `signature` undefined. Members sign it later with `approve`. Pass `prepareOnly: true` when a quorum may act, so the return type matches. Other keys, and Stellar `upgrade` / `migrate`, send their signer as before. A creating call on a wallet whose recovery methods are all quorums, with no key selected, throws `RecoveryMethodRequiredError` naming the quorums. `useSigner` and `useRecoveryMethod` with a quorum throw `InvalidSignerError`: pass a member's key instead. `QuorumSignerNotSupportedError` is now thrown only on Solana, which has no quorum approvals.

  Only recovery methods and delegated quorums installed on the request's chain count when a member key's role is inferred: an entry whose add still awaits approval, or one installed on another chain only, is neither chosen nor a reason for `QuorumSelectionAmbiguousError`.

- 8f12147: An expired transaction or signature request now throws `TransactionExpiredError`, with `transactionId` or `signatureId`, when `approve` reads the request and while the SDK waits for it. Its `code` is `wallet:transaction-failed` for both; before, these threw with `wallet:no-transaction` or `wallet:no-signature`. This applies to every wallet, not only quorum wallets: the API also expires an EVM transaction that waits for approval longer than its paymaster allows. The error thrown while a transaction still awaits approval now carries `transactionId`.
- e83b497: Quorum members can approve on EVM and Stellar wallets. When a transaction or signature waits on a quorum, `approve` signs each pending member this client holds (the active signer, the key selected with `useRecoveryMethod`, and `additionalSigners`) over that member's own message. On Stellar, a member signs once for each auth entry the quorum must approve, and all approvals go in one request. `useSigner` accepts a key that is only a quorum member.

  While other quorum members must still sign, `approve` returns the transaction with `hash` and `explorerLink` undefined, or the signature with `signature` undefined; check `hash == null` (or `signature == null`). Before, it threw `TransactionAwaitingApprovalError` for transactions and `SignatureNotAvailableError` for signatures. A wait for a signer that is not a quorum member still throws `TransactionAwaitingApprovalError`. Stellar `migrate()` returns the same shape, and `upgrade()` returns the phase-1 transaction without a hash and skips the migration; call `migrate()` once phase 1 lands. `addSigner` that resumes a registration quorum members must still approve returns the signer with its `transactionId` or `signatureId` and its current status, as with `prepareOnly: true`.

  A transaction approval that the API answers with HTTP 422 because its approvals are already complete (another member signed first) now continues to the transaction's outcome instead of throwing. A signature approval the API rejects with another 422 now throws `SignatureFailedError` instead of being re-read as complete.

  Two `approve` calls for the same request at the same time run one after the other, each with its own keys and options, so a member's key signs once and a passkey or device prompt opens once. `approve` throws `InvalidSignerError` when a quorum still waits for approvals and none of the keys this client holds is one of its members; a repeated call after a held member signed still returns the transaction without a hash.

- 2a2be6a: Quorums can be created and managed. `createWallet` takes a quorum `{ type: "quorum", threshold, members }` in `recoveryMethods` (or `recovery`) and in `signers`; `addSigner` and `addRecoveryMethod` take one too. Members are given by their signer config or by their identity alone (an external wallet's address, a server signer's address, a passkey's id, name and public key), and only their identity fields are sent: `onSign` and server secrets stay on this client, and the wallet holds none of the members' keys afterwards. A recovery quorum always goes under `recoveryMethods`. `addRecoveryMethod` now returns the new method's `locator`. `removeSigner` and `removeRecoveryMethod` take a quorum by `{ locator }`, or by its threshold and members, which one read of the wallet's quorums resolves to its locator. `getWallet` and `createWallet` match a quorum in the passed config by its threshold and member set, in any order.
- 807df98: Device recovery goes through a recovery quorum. With a member of a recovery quorum selected through `useRecoveryMethod`, `recover()` (and the automatic recovery before `send`, `approve` and the other calls) registers the new device signer with the member's quorum as approver. The registration is created unsigned, as with `prepareOnly`, and `recover()` returns it as `{ transactionId }` or `{ signatureId }` for the members to sign with `approve`. Until it lands, the device signer stays in `needs-recovery`, a later `recover()` returns the same request without registering or signing anything, the device key is kept, and the old device signer stays. The `recover()` that sees the registration land activates the device and starts the old device signer's removal through the quorum, returning that request the same way (automatic recovery logs it). At the signer limit, a quorum-approved recovery throws `SignerLimitExceededError` without removing a device. When the device signer's registration cannot be read and a quorum would approve, recovery stops with `WalletNotAvailableError` (try again later) instead of registering again; flat wallets go on as before. `recover()` now returns `RecoverResult` (it returned nothing before). A wallet whose recovery methods are all quorums now throws `RecoveryMethodRequiredError` until a member is selected, instead of `QuorumSignerNotSupportedError`.

  A creating call (`send`, `sendTransaction`, `signMessage`, `signTypedData`, Stellar `upgrade` and `migrate`) on a device whose registration the quorum's members have not approved yet throws `DeviceSignerAwaitingApprovalError`, which carries the request they approve, before anything is created. Before, the call went on with the pending device signer and surfaced the API's rejection.

- e618b86: Wallet API calls now throw `QuorumRequestError` for the API's quorum error codes, and `TransactionExpiredError` when an approval window has closed. An expired signature approval now throws `TransactionExpiredError` with `signatureId`. Its `code` is `wallet:transaction-failed`; before, the SDK threw with `wallet:signing-failed`.
- 657836f: `send` and `sendTransaction` with a quorum as the signer (`signer: "quorum:…"`) on EVM and Stellar wallets now return the created transaction unsigned, as with `prepareOnly: true`: `transactionId` is set, and `hash` and `explorerLink` are undefined. Before, the call created the transaction and then threw: `TransactionAwaitingApprovalError` with an api-key signer, `QuorumSignerNotSupportedError` with any other signer. Pass `prepareOnly: true` so the return type matches. The API does not accept a quorum signer on Solana yet.

  `send` now treats any truthy `prepareOnly` like `true`, as `sendTransaction` already did. Untyped callers that passed a non-boolean value get the created transaction back unsigned instead of a signed, completed one.

- 7ffe513: Wallets whose recovery methods or signers include a quorum (m-of-n) signer now load and read back: `recoveryMethods` and `signers()` return the quorum with its `quorum:<uuid>` locator and member locators, and the quorum types are exported. On Solana, signing as a quorum throws `QuorumSignerNotSupportedError`.

  Type changes: `Signer` (returned by `signers()` and re-exported by the React packages) and `RecoverySignerConfigForChain` (in `recoveryMethods`) now include `QuorumSigner`: `type: "quorum"`, with `locator`, `threshold` and `members`. A `switch` that handles every signer type needs a `quorum` case, and code that reads `address` must narrow on `type` first. The API response types now use the quorum shapes the API sends (`members`, `member`).

  `recovery` keeps its type and returns the first recovery method that signs on its own. It throws `RecoveryMethodRequiredError` when every recovery method is a quorum; read `recoveryMethods` instead.

- 324a663: Export the quorum error classes `QuorumRequestError` (the API's quorum error code in `reason`), `QuorumSelectionAmbiguousError` and `TransactionExpiredError`, and the `QuorumMemberLocator` type. `QuorumSelectionAmbiguousError` is not thrown yet.

  Signer locators now match the way the API matches them: the EVM address in an `external-wallet:0x…` or `server:0x…` locator compares by checksum, so a checksummed and a lowercase address name the same signer. This applies when `approve` picks the signing key and when a signer change picks the authorizing recovery method, which before threw `InvalidSignerError` or `RecoveryMethodRequiredError` on a case-only difference.

- ce91fdd: A recovery quorum can approve signer changes. `addSigner`, `removeSigner`, `addRecoveryMethod` and `removeRecoveryMethod` take a `signer` option, sent as the `approver`: a recovery quorum's locator, or one of the wallet's recovery methods. `useRecoveryMethod` accepts a key that is only a member of a recovery quorum; signer changes are then approved by that quorum. A change a quorum approves is created unsigned and returned as with `prepareOnly: true`, with its `transactionId` (or `signatureId`). The wallet's signers and recovery methods change only when it lands, and, as with `prepareOnly`, this client's `wallet.recoveryMethods` is not updated. Members sign it with `approve`, which signs the selected member's pending approvals; with no active key, the key selected with `useRecoveryMethod`, a recovery method or a quorum member, signs, and `approve` skips automatic device recovery for a member. `removeSigner`, `addRecoveryMethod` and `removeRecoveryMethod` then return `status` undefined; for `addSigner`, pass `prepareOnly: true` when a quorum may approve, so the return type matches. A wallet whose recovery methods are all quorums throws `RecoveryMethodRequiredError` until a member is selected or `signer` is passed. Device recovery resolves the recovery method that approves the new device signer before it creates the device key, so a wallet with several recovery methods and none selected throws `RecoveryMethodRequiredError` without leaving a key behind.

### Patch Changes

- Updated dependencies [b0c2af7]
  - @crossmint/common-sdk-base@0.13.5
  - @crossmint/common-sdk-auth@1.1.39

## 1.23.0

### Minor Changes

- 9e650de: Let apps turn on the device signer biometric policy on web. `IframeDeviceSignerKeyStorage` takes a second argument, `{ biometricPolicy, biometricExpirationTime }`, and every device key it creates (at wallet creation and at device recovery) gets that policy. `setBiometricOptions` changes the policy for keys created later. `CrossmintWalletProvider` in `@crossmint/client-sdk-react-ui` takes the same options in a new `deviceSigner` prop, for example `deviceSigner={{ biometricPolicy: "always" }}`. Before each fingerprint, face or screen lock check, the React provider shows the passkey prompt so that the browser gets a user click. The policy is fixed when a key is created; existing keys keep their policy. `BiometricPolicy` and `DeviceSignerBiometricOptions` are now exported.

### Patch Changes

- 4aff9cf: `wallet.send()` now throws typed subclasses of `TransactionNotCreatedError` for the card-collateral error codes returned by the wallets API — `CollateralFundsInTransitError` and `CollateralFundingTemporarilyUnavailableError` (`retryable: true`), `CollateralWithdrawalUnavailableError` and `CollateralWithdrawalIntegrityError` — and every `TransactionNotCreatedError` exposes the API's `code` as `apiErrorCode`. Existing `instanceof TransactionNotCreatedError` checks and `error.code` are unchanged.
- 4b49e71: Queue `request:sign` calls per email/phone signer so a transaction that needs several approvals from the same signer (e.g. a Stellar card-funded transfer) no longer submits the first signature for every approval.
- a089de2: Keep signing keys and session credentials out of application logs. `wallet.signer` no longer exposes key material or the session JWT and API key to `console.log`, `util.inspect` or `JSON.stringify`: Solana and Stellar server signers and email and phone signers now hold them in private class fields. The SDK logger now also redacts compound key names (such as `serverSecret`, `privateKeyHex`, `seed`, `mnemonic` and `keyBytes`), replaces values nested deeper than its redaction limit with `[TRUNCATED]`, and redacts log calls made before the logger is initialized.
- Updated dependencies [a089de2]
  - @crossmint/common-sdk-base@0.13.4
  - @crossmint/common-sdk-auth@1.1.38

## 1.22.4

### Patch Changes

- @crossmint/common-sdk-auth@1.1.37

## 1.22.3

### Patch Changes

- @crossmint/common-sdk-auth@1.1.36

## 1.22.2

### Patch Changes

- 04ec76f: `wallet.addSigner({ type: "passkey" })` and `wallet.addRecoveryMethod({ type: "passkey" })` now create the passkey
  when the config has no credential id, using the config's `onCreatePasskey`, else the wallet's `passkeyProvider`,
  else the browser WebAuthn API, and register its id and public key. Before, the SDK looked up a signer named
  `passkey` and sent the bare config, which the API rejected. A config with a credential id is registered as before,
  and the request body now carries only the passkey fields the API takes.

  Creating a passkey with no `onCreatePasskey`,
  no `passkeyProvider` and no WebAuthn (for example in Node) now throws `InvalidSignerError` saying so, in wallet
  creation too.

- 36903ca: `getWallet` resolves faster when the device signer's key is on this device: signer initialization reads the signer's status from the wallet response instead of fetching the wallet and each signer again, and the device key storage (an iframe on web) starts loading alongside the wallet request. `DeviceSignerKeyStorage` gains an optional `preload()` hook (no-op by default).

  `wallet.signers()` makes one request instead of one per signer: it reads each signer's status from the wallet response.

- Updated dependencies [e6ad150]
- Updated dependencies [a2181ff]
  - @crossmint/common-sdk-auth@1.1.35

## 1.22.1

### Patch Changes

- 45514f6: Readmes now default to Crossmint Auth in staging, and their staging examples fund wallets with `stagingFund` and send USDXM. The bring-your-own-auth links point at the current docs page.
- Updated dependencies [0c053ed]
  - @crossmint/common-sdk-auth@1.1.34

## 1.22.0

### Minor Changes

- 63b6933: The SDK now removes stale device signers. A device signer becomes stale when the device loses its key and registers a new signer.

  - The SDK saves the locator of each device signer that it registers.
  - After the device registers a new signer, the SDK removes the signer with the saved locator.
  - If the wallet is at its signer limit, the SDK removes the least recently active device signer. Then the SDK registers the new signer.
  - The SDK does not remove a device signer only because the signer name matches the device name.
  - If the SDK cannot make room at the signer limit, it keeps the device key. The next attempt registers the same key.

  `addSigner` now throws `SignerLimitExceededError` when the wallet is at its signer limit. `SignerLimitExceededError` extends `InvalidSignerError`, so existing error handling continues to work.

  `DeviceSignerKeyStorage` has two new optional methods: `saveSignerLocator` and `getSavedSignerLocator`.

### Patch Changes

- e981bab: `wallet.send` now serializes the full API error response into `TransactionNotCreatedError` instead of only the `message` field, so failed transfers surface the structured `error` object (`reason`, `revert.reason`, `revert.explorerLink`, `revert.simulationLink`, Solana `logs`).
- Updated dependencies [225e9e9]
  - @crossmint/common-sdk-base@0.13.3
  - @crossmint/common-sdk-auth@1.1.33

## 1.21.2

### Patch Changes

- Updated dependencies [d3b62df]
  - @crossmint/common-sdk-auth@1.1.32
  - @crossmint/common-sdk-base@0.13.2

## 1.21.1

### Patch Changes

- 77b8398: Remove the deprecated Sei chains (`sei-pacific-1` and `sei-atlantic-2-testnet`) from the chain types, the smart wallet chain lists, the wallets OpenAPI spec and the hosted checkout order types. The SEI token (`CryptoCurrency.SEI`) stays.
- d170b2d: Stop leaking server signer secrets through wallet signer-config mismatch errors. `compareSignerConfigs` no longer compares or echoes `secret` fields (or runtime callbacks), and its error message names only the mismatching field. A server recovery signer is matched by the address its secret derives to: on an existing wallet, a secret that derives to none of the wallet's server recovery signers is now rejected instead of passing a type-only match. The SDK logger now also scrubs known secret shapes (server signer master secrets, JWTs, Crossmint API keys) from error messages, stack traces and log messages before they reach the log sinks.
- 6471943: `wallet.balances()` no longer returns `inTransit` on the wallet account in `accounts`. Card accounts and the token total still have it.
- 3de9265: Type the `creditLimit` field on card accounts in `wallet.balances()` results. Each card in `accounts` now reports `creditLimit`: the collateral the card provider has credited to the card, which caps what it can spend.
- Updated dependencies [77b8398]
- Updated dependencies [d170b2d]
  - @crossmint/common-sdk-base@0.13.1
  - @crossmint/common-sdk-auth@1.1.31

## 1.21.0

### Minor Changes

- 507f354: Support recovery methods on EVM. `createWallet` sends `recoveryMethods` on EVM chains and accepts more than one. `addRecoveryMethod` and `removeRecoveryMethod` work on EVM wallets and send the wallet's chain, which the API requires on EVM. A single recovery method passed as `recovery` still goes under `adminSigner`.

## 1.20.7

### Patch Changes

- 2ffaa93: Export TransactionNotCreatedError
- c138095: The `isSmartWalletSignature` docs on `WalletsApiClient.createSignature` typed data params now state that the API accepts only `true` or an omitted value, and rejects `false`.
- Updated dependencies [754047d]
  - @crossmint/client-signers-cryptography@0.0.6
  - @crossmint/common-sdk-auth@1.1.30

## 1.20.6

### Patch Changes

- 46666e3: Preserve the optional `inTransit` field in `wallet.balances()` results. For wallets with a card, it holds funds moving between the wallet and the card's collateral that the card provider has not reflected yet; `available + inTransit` is the total the user holds while funds move.
  - @crossmint/common-sdk-auth@1.1.29

## 1.20.5

### Patch Changes

- 7401d02: README: passkey signers work on EVM, Solana and Stellar, in the browser and React Native. The React Native README documents the `passkeys` prop on `CrossmintWalletProvider`.
- 25e5591: Reject a passkey assertion that lacks the user-verification flag on the browser WebAuthn path too, not only when a custom `onSignWithPasskey` is supplied. `WebAuthnP256.sign` requests user verification but does not check that the authenticator honoured it; a UV-less assertion used to be forwarded and fail later as a bundler AA24 "Invalid signature".
  - @crossmint/common-sdk-auth@1.1.28

## 1.20.4

### Patch Changes

- 0ee57ff: Sign with `@noble/curves` (ed25519) instead of `tweetnacl` in the Solana and Stellar server signers and Solana additional-signer signing. Signatures are byte-for-byte identical. `@noble/curves` is already part of every wallet install through viem and Solana, so this removes `tweetnacl` (about 57 KB minified) from wallet app bundles.
- 3b7b27b: Stop installing viem and @solana/web3.js with `@crossmint/common-sdk-base`. viem was unused, and @solana/web3.js was only needed for the `VersionedTransaction` type in the external wallet signer configs. This removes the vulnerable Solana dependency tree (stream-json, uuid) from packages that only need the shared base, such as the server and auth SDKs.

  The external wallet signer config types (`ExternalWalletSignerConfig`, `SolanaExternalWalletSignerConfig`, `EvmExternalWalletSignerConfig`, `StellarExternalWalletSignerConfig`) now live in `@crossmint/wallets-sdk`, which already exported them. Import them from `@crossmint/wallets-sdk` instead of `@crossmint/common-sdk-base`.

- Updated dependencies [0ee57ff]
- Updated dependencies [3b7b27b]
  - @crossmint/common-sdk-base@0.13.0
  - @crossmint/common-sdk-auth@1.1.27

## 1.20.3

### Patch Changes

- Updated dependencies [6dc366a]
  - @crossmint/common-sdk-auth@1.1.26

## 1.20.2

### Patch Changes

- 773ce20: Update the React checkout wallet connectors and chain dependencies to reduce vulnerable transitive dependencies in consumer installations. Upgrade Dynamic to the version 4 LTS security update, Sui within version 1, and viem within version 2 without changing the SDK's public API.
- Updated dependencies [773ce20]
  - @crossmint/common-sdk-base@0.12.5
  - @crossmint/common-sdk-auth@1.1.25

## 1.20.1

### Patch Changes

- 924a0b6: Reject a `device` signer passed as a recovery method before calling the API, and apply the same recovery-list rules on `getWallet` that `createWallet` already enforces (non-empty list, one method on EVM). Recovery configuration is now validated before `onWalletCreationStart` and before any signer or passkey is created.
- 523fa26: Remove the Abstract chain (`abstract`, `abstract-testnet`) from the SDK.

  The Abstract network shuts down on December 15, 2026, and Crossmint no longer supports it.

  The chain names are removed from `EVMBlockchain`, `EVMBlockchainTestnet` and from the
  `BLOCKCHAIN_TO_COPY_NAME` and `BLOCKCHAIN_TO_CHAIN_ID` maps in `@crossmint/common-sdk-base`.
  `@crossmint/wallets-sdk` no longer lists them as smart-wallet chains, so `Chain`,
  `EVMSmartWalletChain` and `validateChainForEnvironment` reject them.

  Migration: use a supported chain, and move assets off Abstract before December 15, 2026.
  Code that passes one of these names no longer compiles. At runtime, wallet-chain validation
  throws an `InvalidChainError`, and common display-name and chain-ID lookups return `undefined`.

- Updated dependencies [523fa26]
  - @crossmint/common-sdk-base@0.12.4
  - @crossmint/common-sdk-auth@1.1.24

## 1.20.0

### Minor Changes

- 2aaeabe: React Native supports passkey signers on every chain. Install `react-native-passkey` (an optional peer dependency) and pass `passkeys={{ rpId, passkey: Passkey }}` to `CrossmintWalletProvider`: passkeys are then created and used through the platform passkey APIs. The wallets SDK takes a `passkeyProvider` wallet option for environments without the browser WebAuthn API, and passes the credential id to `onSignWithPasskey`.

## 1.19.0

### Minor Changes

- f17f8bc: Stellar and Solana smart wallets accept passkey signers. On Stellar a passkey can be the admin signer, a recovery method or a delegated signer, and it signs the auth entry preimage hash as its WebAuthn challenge. On Solana a passkey can be a delegated signer, and it signs the transaction's P-256 message as its WebAuthn challenge.

### Patch Changes

- d68d665: Throw `RecoveryMethodRequiredError` (a `SignerRequiredError` subclass) when a wallet has several recovery methods and none was selected with `useRecoveryMethod()` before `addSigner`, `removeSigner`, `addRecoveryMethod` or `removeRecoveryMethod`.
- Updated dependencies [bc9f0b4]
- Updated dependencies [e7905a8]
  - @crossmint/common-sdk-base@0.12.3
  - @crossmint/client-sdk-window@1.2.0
  - @crossmint/common-sdk-auth@1.1.23

## 1.18.0

### Minor Changes

- d23239c: Add `wallet.addRecoveryMethod(recoveryMethod, { prepareOnly? })` and `wallet.removeRecoveryMethod(recoveryMethod, { prepareOnly? })` for Solana and Stellar wallets. Both operations are approved by one of the wallet's existing recovery methods, selected the same way as for `addSigner`/`removeSigner` (automatically when there is one, via `useSigner` when there are several). EVM wallets throw `RecoveryNotSupportedOnChainError` for now.
- 751a879: Add `wallet.useRecoveryMethod(recoveryMethod)` to choose which of a wallet's recovery methods authorizes `addSigner`, `removeSigner`, `addRecoveryMethod` and `removeRecoveryMethod`, without changing the active signer used for transactions. `useSigner` keeps working as before; an explicit `useRecoveryMethod` selection takes precedence over it.

### Patch Changes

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

- 0ec6bcd: Tell the signer frame which recovery method a request is for.

  The signer frame stores one key per device and user. After onboarding a phone recovery method, selecting an
  email recovery method on the same device made the frame report `ready`, skip the OTP, and sign with the
  phone-derived key, which the API rejected with `Invalid signature for signer email:...`.

  `@crossmint/wallets-sdk` now sends the selected recovery method's `authId` on `get-status` and `sign`, so a
  frame that tracks the recovery method per device can request onboarding for the selected one instead of
  signing with another method's key.

  `@crossmint/client-signers` adds the optional `authId` to the `get-status` and `sign` request payloads.

- Updated dependencies [07b7a8c]
- Updated dependencies [0ec6bcd]
  - @crossmint/common-sdk-base@0.12.2
  - @crossmint/client-signers@0.3.1
  - @crossmint/common-sdk-auth@1.1.22

## 1.17.0

### Minor Changes

- 1c54809: Add `recoveryMethods` to wallet creation. It takes a list of recovery methods, each able to authorize on its own. Only Solana and Stellar accept more than one entry.

  `recovery` is deprecated in favour of `recoveryMethods`. It still works: a single method or a list is treated exactly like `recoveryMethods`, and the list form logs a deprecation warning. Pass either `recovery` or `recoveryMethods`, not both.

  Migration: `recovery: a` → `recoveryMethods: [a]`, and `recovery: [a, b]` → `recoveryMethods: [a, b]`.

### Patch Changes

- c949fb2: Email/phone signers now throw a new `SignerAuthenticationError` when the Crossmint JWT is missing, empty or rejected by the backend, instead of sending an empty `Authorization` header and surfacing the resulting `HTTP 401` as an opaque `OtpValidationError`/`SignerStatusError`. A missing JWT fails before the signer frame is contacted (`code: "jwt-required"`), so integrators can prompt the user to re-authenticate rather than retry the OTP.
- ca1b5f1: Solana `sendTransaction` with `additionalSigners` can approve a version-1 transaction. The Keypair wrapper now signs the approval message bytes directly, because `@solana/web3.js` cannot serialize a version-1 transaction for `onSign`. Version 0 still goes through `onSign`.
- 6f5e26e: Sign Solana approvals from `pendingApproval.message` instead of rebuilding the payload with `VersionedTransaction.deserialize(...).message.serialize()`, which throws `Reached end of buffer unexpectedly` on a version-1 transaction. The bytes signed are unchanged for version 0.

  Solana delegated signers accept a new optional `onSignBytes` callback, base58 payload in and base58 signature out. Version-1 approvals route to it, because `@solana/web3.js` cannot serialize a version-1 message for `onSign`. Version 0 and legacy still use `onSign`.

  Choosing the approval payload moves from `wallet.ts` to `ChainAdapter.signApproval`.

- Updated dependencies [6f5e26e]
  - @crossmint/common-sdk-base@0.12.1
  - @crossmint/common-sdk-auth@1.1.21

## 1.16.0

### Minor Changes

- 0db7d3f: Add Arc, Avalanche, Avalanche Fuji, Celo, Celo Sepolia, Robinhood Chain and Robinhood Chain Testnet as supported smart wallet chains, matching the chains supported by the Wallets REST API.

### Patch Changes

- Updated dependencies [0db7d3f]
  - @crossmint/common-sdk-base@0.12.0
  - @crossmint/common-sdk-auth@1.1.20

## 1.15.0

### Minor Changes

- 72d0001: Remove the exported `MAX_RECOVERY_SIGNERS` constant and the client-side recovery-list length check. The backend is the single source of truth for the signer limit; requests over it still surface as `RecoverySignerLimitExceededError`.
- 3b4d5eb: `wallet.recovery` returns the primary recovery signer config again (the shape it had before 1.14.0), and the new `wallet.recoveryMethods` exposes the full list of recovery signers on wallets created with several of them.

### Patch Changes

- 010d904: `wallet.recovery` and `wallet.recoveryMethods` no longer return the caller's raw server secret after `createWallet` (or after constructing a `Wallet` with a `{ type: "server", secret }` recovery config). The secret is retained internally for signing; the public getters now expose the same address-only `{ type: "server", address }` form that `getWallet` already returned.
- 93d34b1: `wallet.addSigner` and `wallet.removeSigner` now work on wallets with several recovery methods: they are authorized by the recovery method selected with `wallet.useSigner`, whose locator is sent to the API as `approver`. Selecting an operational (delegated) signer and then adding or removing a signer throws a `SignerRequiredError` before any request is made. `RegisterSignerParams` and `RemoveSignerParams` expose the new optional `approver` field.
- 30f14cd: Harden `wallet.useSigner` for recovery signer lists: server secrets are stripped from every entry of `wallet.recoveryMethods` (not only the primary), each server recovery signer resolves its own primary/legacy derivation and cached secret, and a passkey only matches a recovery signer with the same credential id when both are known. Constructing a wallet with an empty recovery list now throws `InvalidRecoveryConfigError`.
- 4424fd8: `wallet.useSigner` now matches against every recovery signer in the list, so any recovery signer of a Solana or Stellar wallet can be selected and approve transactions, not just the primary one.
- ded1d68: Use `recoveryMethods` for wallet recovery-method request and response payloads.
- 27a65f2: Preserve the optional `available`, `locked`, and `accounts` fields in `wallet.balances()` results, including their API types. Card-backed token balances now expose spending power and pending charges alongside the total balance.
  - @crossmint/common-sdk-auth@1.1.19

## 1.14.0

### Minor Changes

- 0003592: Solana and Stellar wallets can now be created with up to 10 recovery signers: `recovery` accepts a list, each entry resolved (passkey creation, server signer derivation) on its own, and `wallet.recoverySigners` exposes all of them. EVM still takes a single recovery signer.

### Patch Changes

- 0fb459c: Add recovery signer error classes (`RecoverySignerLimitExceededError`, `DuplicateRecoverySignerError`, `RecoverySignerConflictError`, `SignerRequiredError`, `RecoveryNotSupportedOnChainError`, `NotSupportedOnApiVersionError`, `RecoveryAdminSignerConflictError`, `InvalidRecoveryConfigError`), the `MAX_RECOVERY_SIGNERS` constant, and mapping of the backend recovery error codes to those errors.
- d459c4a: Update the wallets OpenAPI spec so Solana and Stellar wallet creation configs describe a `recovery` list (1-10 signers) alongside the deprecated `adminSigner`, and expose a `RecoverySignerListConfig` API type.
- 90507b0: Remove the Wallets SDK V1 version banner from generated SDK reference docs
  - @crossmint/common-sdk-auth@1.1.18

## 1.13.0

### Minor Changes

- 85bc2d9: Solana email/phone signers can now sign arbitrary payloads: `SolanaNonCustodialSigner.signMessage(base58Payload)` returns a raw Ed25519 signature instead of rejecting.

### Patch Changes

- 4db65cd: Reject passkey assertions returned by a custom `onSignWithPasskey` handler when the WebAuthn user verification flag is unset, since the on-chain verifier requires it and the bundler would reject the transaction with an opaque AA24 signature error.

## 1.12.1

### Patch Changes

- 3528a4e: `wallet.isSignerApproved` now throws when the signer state cannot be fetched instead of resolving to `false`, so callers can tell a failed request apart from a signer that is not approved. A signer that is not registered still resolves to `false`. This matches the behavior of the Swift and Kotlin SDKs.
- Updated dependencies [7d99607]
- Updated dependencies [cfa9710]
  - @crossmint/client-sdk-window@1.1.1
  - @crossmint/common-sdk-auth@1.1.17

## 1.12.0

### Minor Changes

- 08b4f7b: Added a `channel` option to the phone signer `start-onboarding` flow so OTPs can be delivered via WhatsApp as well as SMS.

### Patch Changes

- Updated dependencies [08b4f7b]
  - @crossmint/client-signers@0.3.0
  - @crossmint/common-sdk-auth@1.1.16

## 1.11.0

### Minor Changes

- 305a238: Device signer recovery now removes the old, unusable device signer from the wallet after successfully registering its replacement, instead of leaving it registered indefinitely.

### Patch Changes

- 0fe195e: Regenerate OpenAPI types with quorum boundary shapes. Approving with a quorum signer now throws `QuorumSignerNotSupportedError` until quorum approval support ships.
  - @crossmint/common-sdk-auth@1.1.15

## 1.10.0

### Minor Changes

- df216a8: Fix wallet approval failures when a device signer holds a valid local key but isn't in the wallet's currently-assembled signers list. `wallet.approve()` now falls back to local device-signer key storage instead of throwing `Signer not found in pending approvals`.

## 1.9.0

### Minor Changes

- 9604fec: Surface authentication failures (e.g. expired JWTs) from `wallet.approve` and transaction/signature polling instead of masking them behind generic `wallet:no-transaction` / `wallet:no-signature` errors. When the API responds with an auth error code, the SDK now throws a typed `JWTExpiredError` (carrying `expiredAt`), `JWTInvalidError`, `JWTDecryptionError`, `JWTIdentifierError`, or `NotAuthorizedError`.

  The canonical auth error classes now live in `@crossmint/common-sdk-base` and are re-exported from `@crossmint/client-sdk-base` and `@crossmint/wallets-sdk`, so `instanceof` checks work across packages. `client-sdk-base`'s `APIErrorService` also now maps the correct backend identifier code (`ERROR_JWT_IDENTIFIER_ERROR`) and handles `ERROR_JWT_AUDIENCE_MISMATCH`.

- 3468b87: Solana wallets now inject a device signer at creation time by default, reaching parity with EVM and Stellar. When `deviceSignerKeyStorage` is configured, `WalletFactory.createWallet` includes a `device` signer in the creation payload for every chain.

  Because a Solana wallet's provider is only known server-side and some providers (e.g. Squads) reject device signers at creation with the stable `DEVICE_SIGNER_NOT_SUPPORTED` error code, creation is retried once without the device signer when that specific rejection occurs. Wallet creation therefore succeeds regardless of the backing provider; for providers without device-signer support, a device signer is registered post-creation via the wallet's existing recovery flow (or falls back to the recovery signer).

  A device signer that the caller supplies explicitly is never stripped — a `DEVICE_SIGNER_NOT_SUPPORTED` rejection for an explicit signer surfaces as before. Behavior for EVM and Stellar is unchanged.

### Patch Changes

- 558be6e: Reduce transaction polling delay and avoid sleeping after a successful status check.
- 558be6e: Two-phase transaction status polling: fixed 500ms cadence during the first 5 seconds (when most transactions confirm), then exponential backoff (1.5x, capped at 2s). The poll request's own duration now counts toward the cadence, and sleeps are clamped to the confirmation timeout.
- Updated dependencies [e3f04e6]
- Updated dependencies [9604fec]
  - @crossmint/common-sdk-base@0.11.0
  - @crossmint/common-sdk-auth@1.1.14

## 1.8.0

### Minor Changes

- 2f788d0: feat(wallets): add `deployImmediately` flag to EVM `addSigner`

  When registering a delegated signer on an EVM wallet, the SDK now sends
  `deployImmediately: true` by default, causing the API to return an on-chain
  registration transaction instead of the lazy signature-request flow. This can be
  overridden by passing `{ deployImmediately: false }` in the options.

## 1.7.0

### Minor Changes

- 2dbcdee: On iOS the non-custodial signer stops relying on the signer webview's storage, which isn't reliable across launches and could drop the signer and break signing. The frame now uses non-persistent storage with in-memory key storage, and reloads to re-onboard with a fresh OTP before each signature. Android keeps its existing persistent behavior.

  It also recovers the OTP flow when the frame reloads mid-onboarding: the signer detects the reload, requests a fresh code, and keeps the prompt open so the user can enter the new one.

### Patch Changes

- Updated dependencies [2dbcdee]
  - @crossmint/client-sdk-window@1.1.0
  - @crossmint/common-sdk-auth@1.1.13

## 1.6.2

### Patch Changes

- 890d49a: Fix Gmail dot normalization in signer locator construction. The backend normalizes Gmail addresses by stripping dots from the local part (e.g., `first.last@gmail.com` -> `firstlast@gmail.com`), but the SDK was using the raw email. This caused signer locator mismatches that blocked all outbound wallet operations (send, swap, transfer) for Gmail users with dots in their email address.

## 1.6.1

### Patch Changes

- fe8f948: refactor: introduce ChainAdapter to centralize per-chain behavior in wallet.ts

  - `chains/chain-adapter.ts` + `chains/adapters/{evm,solana,stellar}.ts`: a `ChainAdapter` homing the per-chain switches (native token, wallet-locator prefix, signature support, add-signer chain + operation extraction, balance token fields)
  - `wallet.ts` and `services/balance-formatter.ts` now dispatch through `getChainAdapter(chain)`; `getSignerRegistrationChain` and `isSolanaWallet` removed
  - `PendingSignerOperation` type defined once in `wallets/types.ts`

  Internal refactor — no behavior or public API changes.

- 8ef5fd5: WAL-10668: clear a stale needs-recovery status when resolveAvailability adopts a local device key
- 4be9685: refactor: extract balance formatting and recipient/token locators from wallet.ts

  - `services/balance-formatter.ts`: `formatBalanceResponse` (moved from `Wallet.transformBalanceResponse`)
  - `utils/locators.ts`: `toRecipientLocator` / `toTokenLocator`

  Internal refactor — no behavior or public API changes.

- 204c221: refactor: extract DeviceRecoveryService from wallet.ts

  - `wallets/services/device-recovery-service.ts`: a `DeviceRecoveryService` owning device-signer initialization and recovery (`initDeviceSigner`, `recover`, `resolveAvailability`, pending-approval resumption, local-key matching, unsupported-provider fallback)
  - the three device flags (`#needsRecovery` / `#deviceSignerApproved` / `#deviceSignerUnsupported`) are replaced by an explicit `DeviceSignerState` lifecycle (`"unknown" | "needs-recovery" | "resolved"`) plus an orthogonal provider-rejection latch
  - `wallet.ts` delegates `recover()` / `needsRecovery()` and the device branch of `useSigner`; the signer-session → device-recovery coupling collapses to one `onSignerSelected()` notification

  Internal refactor — no behavior or public API changes.

- bdb9f85: refactor: extract transaction/signature polling from wallet.ts

  - `services/operation-poller.ts`: `waitForTransactionCompletion` / `waitForSignatureCompletion` (moved from `Wallet.waitForTransaction` / `Wallet.waitForSignature`); `Wallet` keeps thin protected wrappers with identical signatures and defaults

  Internal refactor — no behavior or public API changes.

- 21bf2da: fix(wallets): support locator-based token matching in balances filter

  `wallet.balances(tokens)` now correctly matches tokens requested via chain locators (e.g. `solana:<mint>`, `base-sepolia:<contractAddress>`, `stellar:<contractId>`) in addition to plain symbols.

- 8149b8a: WAL-10669: validate the transfer amount in `send()` before resolving the chain so an invalid amount no longer remaps `wallet.chain`
- 6af8cef: refactor: extract ServerSignerResolver from wallet.ts

  Moves server-signer key derivation, the dual primary/legacy derivation caches, and the secure-wipe discipline out of `wallet.ts` into a dedicated `ServerSignerResolver` (`signers/server/resolver.ts`). `wallet.ts` now delegates derivation, locator resolution, recovery resolution, and key-material assembly to the resolver. Internal refactor — no behavior or public API changes.

- fe8f948: fix: block signature approval on Stellar wallets (EVM-only)

  Message signing/approval is only implemented for EVM smart wallets: there is no
  signature-creation entry point for Stellar (only `EVMWallet` exposes
  `signMessage`/`signTypedData`), and the Stellar external-wallet and non-custodial
  signers reject `signMessage`. The approval guard previously blocked only Solana,
  letting Stellar fall through to an unusable path. It now blocks Stellar too, so
  `approve({ signatureId })` on a Stellar wallet throws the accurate
  "Approving signatures is only supported for EVM smart wallets" error.

- 4b6e985: refactor: introduce SignerDescriptor registry for per-signer-type config shaping

  Moves the synchronous per-type `switch` logic out of `wallet.ts` into a `SignerDescriptor` per signer type (`signers/descriptors/`): config validation, internal-config building, and auto-assemblability. `wallet.ts` now dispatches via `getSignerDescriptor(type)`. Internal refactor — no behavior or public API changes.

- 9b93386: refactor: move add-signer payload and recovery matching into SignerDescriptor

  Adds `addSignerPayload` and `matchesRecovery` to each `SignerDescriptor`, removing the per-signer-type branches from `wallet.ts`'s `addSigner` payload construction and `isRecoverySigner`. The `#recovery` upgrade on a recovery match is now an explicit `adoptRecoveryConfig`. Internal refactor — no behavior or public API changes.

- 400549a: refactor: extract SignerManager from wallet.ts

  Moves the device-independent signer-session core — the active signer, the recovery config, and the operations on them (`require`, `withRecoverySigner`, signer assembly, recovery-config adoption/secret-stripping, signer-state queries) — out of `wallet.ts` into a dedicated `SignerManager` (`services/signer-manager.ts`). `wallet.ts` delegates to it through a one-way seam; device recovery and `useSigner` orchestration remain in `Wallet`. Internal refactor — no behavior or public API changes.

- cfe1f33: refactor(wallets): move SignerManager.require() per-type guidance into SignerDescriptor

  `require()` no longer switches on the recovery signer type for its "no signer is set" guidance.
  Each `SignerDescriptor` now provides `signerUnavailableReason(): string | null` — server and
  external-wallet return their type-specific message, the rest return null and `require()` applies the
  generic auto-assemblability fallback. Internal refactor — no behavior or public API changes.

- fe8f948: fix: `signers()` error names the unsupported chain type instead of the wallet type

  When a smart wallet has an unsupported `chainType`, `signers()` now throws
  `Wallet chain type <chainType> not supported` instead of the misleading
  `Wallet type smart not supported`. The supported-chain check is also now driven
  by the chain adapter registry rather than hard-coded chain literals.

- 84fafa0: fix(wallets): wipe server-signer key bytes on locator-only resolution (WAL-10667)

  `ServerSignerResolver.apiLocator()` resolves a server signer to its on-chain locator (used by `addSigner` and by `send` with a server `options.signer`), which needs only the derived address. The selected candidate's `derivedKeyBytes` were left live in memory until GC — only the losing candidate was wiped. They are now `secureWipe`d unless the resolution is a cached slot, consistent with the existing secure-wipe hardening.

- 2a8f396: fix(wallets): transaction-failure message + signature polling timeout (WAL-10670, WAL-10675)

  - `waitForTransactionCompletion`: the `failed` branch interpolated `transactionResponse.error`, which is always falsy there (any truthy error already threw earlier in the loop), so consumers always saw `Transaction sending failed: undefined`. It now serializes the full failed transaction response.
  - `waitForSignatureCompletion`: previously polled a perpetually-pending signature forever. It now honors a `timeoutMs` (default 60s, matching `waitForTransactionCompletion`) and throws the new `SignatureConfirmationTimeoutError` on timeout.

- b484ab4: Fix wallet read + scope handling: nfts() now resolves the chain for the environment and throws on API errors (WAL-10671), transaction() serializes response.message instead of response.error (WAL-10672), and addSigner() fails loudly instead of silently dropping scopes when resuming a pending registration (WAL-10674).

## 1.6.0

### Minor Changes

- 49046e9: feat: block device signer on browsers without third-party storage partitioning

  - `IframeDeviceSignerKeyStorage` now throws `UnsupportedBrowserError` in its constructor when the browser lacks third-party storage partitioning (Chrome < 115, Firefox < 103, or unknown browsers)
  - `CrossmintWalletProvider` catches the error gracefully, logs it, and falls back to non-device signers
  - Exports `UnsupportedBrowserError` for consumers to handle programmatically

### Patch Changes

- 789ed03: fix: throw typed InvalidSignerError with chain status details when addSigner chain registration fails

  - `addSigner` now throws `InvalidSignerError` (instead of generic `Error`) when `response.chains[chain].status === "failed"`, consistent with the error handling 2 lines above for API-level failures
  - Adds structured logging with chain status details
  - Passes the chain status JSON as `details` so consumers can inspect the failure reason

- d224bb0: Add fields needed for our export flow
- f20c85b: fix: wipe server signer secret from memory after key derivation

  - After `useSigner()` resolves the server signer derivation, the plaintext master secret is stripped from the recovery config and replaced with an address-only reference
  - Non-selected derivation candidate key bytes are securely zeroed
  - Signer adapter constructors (EVM, Solana, Stellar) wipe input derived key bytes after constructing their internal key material
  - `buildInternalSignerConfig` copies derived key bytes so the cached resolution is not corrupted when adapters wipe their input

- Updated dependencies [d224bb0]
- Updated dependencies [8589cc6]
  - @crossmint/client-signers@0.2.1
  - @crossmint/common-sdk-base@0.10.2
  - @crossmint/common-sdk-auth@1.1.12

## 1.5.2

### Patch Changes

- b9f006e: fix: throw typed KeyExportError instead of generic Error when export-signer TEE call fails

  - Add `KeyExportError` class (exported) with optional `.code` from TEE response
  - `_exportPrivateKey` now throws `KeyExportError` with structured logging instead of a generic `Error`

- 2b8bee9: fix: throw typed SignerStatusError instead of generic Error when get-status TEE call fails

  - Add `SignerStatusError` class (exported) with optional `.code` from TEE response
  - `handleAuthRequired` now throws `SignerStatusError` instead of `new Error(signerResponse?.error)`, preserving the TEE error code and guarding against undefined messages

- cd7e5f6: Remove browser environment check from `createServerSigner` to allow client-side usage

## 1.5.1

### Patch Changes

- 8bb6235: Add `createServerSigner` public API for server signer key derivation, mirroring `createDeviceSigner`

## 1.5.0

### Minor Changes

- a4576bb: feat: add Ethereum mainnet to smart wallet supported chains

  Add `Blockchain.ETHEREUM` to `PRODUCTION_AA_CHAINS`, the `toViemChain` switch, and `MAINNET_TO_TESTNET_MAP` so the SDK no longer rejects Ethereum mainnet with an `InvalidChainError` before the API call is made.

### Patch Changes

- @crossmint/common-sdk-auth@1.1.11

## 1.4.1

### Patch Changes

- c91d01f: fix: preserve OTP validation failure reason instead of collapsing into generic internal error

  - Add `OtpValidationError` class (exported) so consumers can distinguish OTP failures from other signer errors
  - `verifyOtp` and `sendMessageWithOtp` now throw `OtpValidationError` with the error code from the TEE response
  - `recover()` handles `OtpValidationError` like `AuthRejectedError`: preserves the local device key so the user can retry the OTP flow without re-registering the signer

## 1.4.0

### Minor Changes

- c9652c2: Add scopes support for delegated signers (transfer spending limits and recipient restrictions)

## 1.3.0

### Minor Changes

- 4190d12: Normalize EVM server signer key derivation to use "evm" chain type

  - Add `deriveServerSignerCandidates` helper that returns both primary ("evm") and legacy (chain-specific) derivations
  - Update `deriveServerSignerDetails` to use normalized "evm" chain type for all EVM chains
  - Implement dual-derivation fallback in `useSigner`: try primary first, fall back to legacy for backward compatibility
  - Update `isRecoverySigner` to match against either derivation
  - Cache resolved server derivation in `buildInternalSignerConfig` for signing consistency

## 1.2.0

### Minor Changes

- 53ff96c: Solana wallets now seamlessly fall back to the recovery signer when the underlying provider does not support device signers.

  - `WalletFactory.createWallet` no longer eagerly attaches a `device` signer to Solana smart wallet creation. The provider that backs a Solana wallet is determined server-side; the post-creation flow registers the device signer reactively.
  - When the backend rejects device-signer registration with the stable `DEVICE_SIGNER_NOT_SUPPORTED` error code, `Wallet.recover` swallows the error, deletes any local device key, caches the unsupported state on the wallet instance, and auto-assembles the recovery signer so the next transaction works without any consumer-visible changes.
  - A new `DeviceSignerNotSupportedError` is thrown from `addSigner` when the backend returns the stable error code, allowing consumers that call `addSigner` directly to detect and handle the case.

  For providers that support device signers and for non-Solana chains, behavior is unchanged: a device signer is still used when `deviceSignerKeyStorage` is configured.

### Patch Changes

- @crossmint/common-sdk-auth@1.1.10

## 1.1.2

### Patch Changes

- 7b19253: Fix device signer recovery error handling:
  - Don't permanently cache `#deviceSignerApproved = true` when recovery fails, which was preventing future recovery attempts from running
  - Handle "Already has the required number of approvals" response in `resumePendingDeviceSignerApproval` as a success case instead of throwing
- Updated dependencies [dd7bc0c]
  - @crossmint/common-sdk-base@0.10.1
  - @crossmint/common-sdk-auth@1.1.9

## 1.1.1

### Patch Changes

- bf428e7: fix issue when device signer is registered on device and api but approval is still pending during wallet initalization
- ca9e4b4: Fix `wallet.approve()` posting an empty `approvals: []` payload when a transaction or signature has no pending approvals. The SDK now short-circuits and returns the existing transaction/signature instead of calling the API with an invalid empty array, which was being rejected with `approvals: Too small: expected array to have >=1 items`.

## 1.1.0

### Minor Changes

- 709cbd4: Add key export event reporting: new `onExport` callback prop on `ExportPrivateKeyButton` (React and React Native), `event:key-exported` outbound event schema, and listener wiring in NCS signer.

### Patch Changes

- Updated dependencies [709cbd4]
  - @crossmint/client-signers@0.2.0

## 1.0.15

### Patch Changes

- 41547a3: Add `StellarWallet.upgrade()` and `StellarWallet.migrate()` for moving a Stellar smart wallet to a newer contract version. `upgrade()` orchestrates the two on-chain phases (bytecode swap, then storage migration) behind a single call and is idempotent against the 409 the API returns once phase 1 has landed — retrying after a crash skips straight to migration. Both methods support `prepareOnly` for non-custodial flows where the developer drives approvals manually.
- 858470a: Remove client-side guards that blanket-block device signers for all Solana wallets. Device signer support now depends on the wallet provider, with validation handled server-side. Added proper error handling to prevent repeated failure loops when the backend rejects a device signer.
- Updated dependencies [1398b65]
  - @crossmint/client-sdk-window@1.0.10
  - @crossmint/common-sdk-auth@1.1.8

## 1.0.14

### Patch Changes

- f2254b8: Skip unnecessary getSigner API call for admin/recovery signers in useSigner. Admin signers are always approved and the getSigner endpoint only works for delegated signers (returns 404/400 for admin signers). The signer status is now set to "active" directly for admin signers.

## 1.0.13

### Patch Changes

- @crossmint/common-sdk-auth@1.1.7

## 1.0.12

### Patch Changes

- 28a7957: fix: handle API-sourced recovery configs without secret in isRecoverySigner
  - @crossmint/common-sdk-auth@1.1.6

## 1.0.11

### Patch Changes

- @crossmint/common-sdk-auth@1.1.5

## 1.0.10

### Patch Changes

- e03e7b1: Fix: preserve local device key when user cancels OTP during recovery, preventing duplicate device signers on page refresh
- 560fbf0: fix: require `status` in `wallet.transfers()` types to match backend validation
- 0792f9e: fix: make addSigner idempotent by resuming pending operations on retry

## 1.0.9

### Patch Changes

- 60f31bd: Fix false "Device signer key storage is required" error when creating wallets server-side with a client-created device signer
- b9225cf: Fix `needsRecovery()` returning stale `false` after `getWallet()` by awaiting signer initialization in the wallet factory. Also fix `recover()` non-device signer early-return not clearing `needsRecovery`.
  - @crossmint/common-sdk-auth@1.1.4

## 1.0.8

### Patch Changes

- 612d768: Ensure signer is authenticated before calling approve

## 1.0.7

### Patch Changes

- Updated dependencies [80538a9]
  - @crossmint/client-signers-cryptography@0.0.5

## 1.0.6

### Patch Changes

- 8743da2: Fix device signer recovery when local key lookup fails

  - Prevent assembling a device signer with an empty locator when `getKey()` returns null during initialization
  - Make `recover()` search all registered device signers for a local key match before generating a new one
  - Make "already approved" error detection more robust with looser string matching
  - Extract `resumePendingDeviceSignerApproval` and `findLocalDeviceSigner` helpers for clarity

- fc14bbf: Include README.md in published npm packages

  The `files` field in package.json was missing `README.md`, which prevented READMEs from appearing on npm package pages.

- cf42378: Can remove a signer from a wallet
- Updated dependencies [fc14bbf]
  - @crossmint/common-sdk-auth@1.1.3

## 1.0.5

### Patch Changes

- 36169eb: Fix spurious 400 API call to empty device locator when no matching device key is found locally

  Fix OTP dialog not appearing during recovery flow when using EVMWallet.from(wallet).sendTransaction(). The dialog's open condition previously required wallet.signer.type === "email", which fails during recovery because the wallet's public signer remains a device signer. Now uses the active auth signer info from the onAuthRequired callback instead.

- ab768c6: fix: skip auto-assembly for non-assemblable signer types (e.g. evm-keypair from API)

## 1.0.4

### Patch Changes

- @crossmint/common-sdk-auth@1.1.2

## 1.0.3

### Patch Changes

- @crossmint/common-sdk-auth@1.1.1

## 1.0.2

### Patch Changes

- e2dbee9: Reject device signers for Solana wallets with a clear error message instead of letting the request fail with a 500. Includes a contact sales link for access.

## 1.0.1

### Patch Changes

- b701730: Patch bump to publish v1.0.1 — v1.0.0 was already occupied by a stale release on npm and could not be overwritten by the changeset release action.

## 1.0.0

### Major Changes

- 02ac7bc: Make device signer the default operational signer (WAL-9287).

  BREAKING CHANGES:

  - Removed `signer` property from `WalletArgsFor` and `WalletCreateArgs`
  - `recovery` is now required on `WalletCreateArgs`
  - Removed `assembleSigner` public method from `CrossmintWallets`
  - Removed `onChangeSigner` callback
  - Removed `getOrCreateWallet` from React provider public API; use `getWallet` and `createWallet` separately
  - `getWallet` now accepts `alias` instead of `signer`

- 02ac7bc: Add support for Delegated Signers.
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

- 02ac7bc: Split getOrCreateWallet into separate getWallet and createWallet methods, both working client and server side. Make signer optional for read-only wallets. Add device signer resolution logic in getWallet. Add createDeviceSigner helper function. Support device signers with pre-existing locators.
- 02ac7bc: BREAKING: Rename SDK-facing terminology: adminSigner to recovery, delegatedSigners to signers, addDelegatedSigner() to addSigner(), delegatedSigners() to signers(). API layer unchanged.

### Minor Changes

- 02ac7bc: Device signer can be used in new devices. During the first transaction it will automatically create a device signer before running the transaction
- 02ac7bc: Add human-readable device name to device signers.

  - Added `name` field to `DeviceSignerConfig` and `DeviceSignerDescriptor`
  - Added abstract `getDeviceName()` method to `DeviceSignerKeyStorage`
  - `IframeDeviceSignerKeyStorage` derives the name from `navigator.userAgent` (e.g. "Chrome on Mac")
  - `NativeDeviceSignerKeyStorage` uses `expo-device` APIs for real native device names (e.g. "iPhone 15 (iOS)")
  - Both `registerSigners` (wallet creation) and `addSigner` (recovery) now send the device name to the API

- 02ac7bc: Homogenize signer management to always use full objects with approval status

  - `addSigner()` now accepts full signer config objects (`SignerConfigForChain<C>`) instead of locator strings
  - `addSigner()` returns a `DelegatedSigner` with approval status
  - `signers()` returns full `DelegatedSigner` objects, filtered to only include signers that exist for the instantiated chain
  - New `SignerStatus` and `DelegatedSigner` types are exported

- 02ac7bc: Browser Device Key support with Iframe Key Storage
- 02ac7bc: Remove biometric policy from device signers. Only "none" policies are now created, which is the default for the iframe.
- 02ac7bc: Remove deprecated customAuth (experimental_customAuth, experimental_setCustomAuth, CustomAuth type) from the SDK. All authentication now uses the setJwt/crossmint.jwt pattern instead.
- 02ac7bc: Rename DelegatedSigner to Signer and AdminSignerConfig to RecoverySignerConfig.

  The exported type `DelegatedSigner` has been renamed to `Signer`. `DelegatedSignerInput` → `SignerInput`, `AdminSignerConfig` → `RecoverySignerConfig`. The internal `Signer` interface (signing mechanism adapter) has been renamed to `SignerAdapter` and is now publicly exported for consumers using `additionalSigners`.

- 02ac7bc: Add device signer support
- 02ac7bc: Breaking: `useSigner()` now only accepts signer config objects + recovery signer support

  - **Breaking:** `useSigner()` no longer accepts locator strings — only signer config objects (`SignerConfigForChain<C>`)
  - `useSigner()` now accepts the wallet's recovery (admin) signer in addition to delegated signers
  - Recovery signers skip the delegated signer registration check
  - External-wallet signers (both recovery and delegated) require the full config object with an `onSign` callback
  - All signer types must be passed as config objects (e.g. `{ type: "email", email: "..." }`)

- 02ac7bc: feat: unify OTP signer API with useWalletOtpSigner hook and showOtpSignerPrompt prop

  - Replace `headlessSigningFlow` with `showOtpSignerPrompt` (defaults to `true`) for consistent opt-in/opt-out of built-in OTP UI across both react-ui and react-native
  - Rename `emailSignerState` to `otpSignerState` in the wallet context to reflect support for both email and phone OTP signers
  - Rename `sendEmailWithOtp` to `sendOtp` across the SDK to unify email and phone OTP signer APIs
  - Add new `useWalletOtpSigner` hook in react-base, exported from both react-ui and react-native-ui
  - Deprecate `useWalletEmailSigner` in react-native in favor of `useWalletOtpSigner`

### Patch Changes

- 02ac7bc: Add SDK logger decorator to device signer key storage methods for improved observability
- 02ac7bc: Add client-side validation for recipient addresses in wallet.send(). Invalid addresses now throw an `InvalidAddressError` immediately instead of making a round-trip to the server.
- 02ac7bc: fix: check device signer approval instead of needsRecovery flag in recover()

  Replaces the needsRecovery() flag check with an actual signerIsRegistered() call to verify
  whether the device signer is approved on the wallet. This fixes the case where the recovery
  signer does not require auth and there is no device signer, causing recover() to skip
  registration.

- 02ac7bc: Handle device signer IDB fatal errors with iframe reload and retry
- 02ac7bc: Fix createWallet failing when a device signer descriptor from createDeviceSigner() is passed in signers[]. The publicKey.x/y hex values are now normalized to decimal before comparison during idempotency validation.
- 02ac7bc: fix: preserve external-wallet recovery signer config (onSign callback) during wallet instantiation
- 02ac7bc: Remove incorrect signer mention from getWallet JSDoc description.
- 02ac7bc: fix: pass full passkey signer config in addSigner to preserve publicKey
- 02ac7bc: Fix server recovery wallets auto-approve for addSigner

  - Preserve user-provided recovery config (with secret) during wallet creation so server recovery signers can properly auto-approve addSigner operations
  - Use buildInternalSignerConfig for recovery signer assembly in addSigner, which correctly derives server signer keys

- 02ac7bc: fix: prevent duplicate TEE initialization race condition in NonCustodialSigner

  Stores the constructor's initialize() promise in \_initializationPromise so that
  getTEEConnection() can detect an in-flight initialization and await it instead
  of starting a parallel one, preventing duplicate iframe/TEE attestation.

- 02ac7bc: fix: make tokens and status optional in wallet.transfers()
- 02ac7bc: Validate transfer amount in wallet.send() to reject zero, negative, and non-numeric values before sending on-chain. Throws InvalidTransferAmountError for invalid amounts.
- 02ac7bc: Improve error messages when server wallet signer is missing. Instead of a generic "read-only" error, the SDK now provides context-specific guidance for server signers, external-wallet signers, and wallets with multiple signers. Also adds a warning log when auto-assembly of the default signer fails.
- 02ac7bc: Default for recovery or one server signer
- 02ac7bc: Reject unknown chain names in createWallet and getWallet with an InvalidChainError before any wallet resource is created
- 02ac7bc: Remove @stellar/stellar-sdk dependency by replacing it with tweetnacl (already a dependency) for ed25519 operations and a local Stellar StrKey encoder ported from open-signer.
- 02ac7bc: If a signer is in a pending state, approve it and then use it'
- 02ac7bc: Support Solana Device Signer
- 02ac7bc: Defaulting signer
- 02ac7bc: Simplify null check in recover() and make apiClient publicly accessible
- 02ac7bc: Fix createDeviceSigner always generating a new key instead of reusing an existing one for the same address on the same device
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
  - @crossmint/common-sdk-base@0.10.0
  - @crossmint/common-sdk-auth@1.1.0

## 1.0.0-beta.6

### Patch Changes

- 003e632: Remove incorrect signer mention from getWallet JSDoc description.
- f5517fc: fix: pass full passkey signer config in addSigner to preserve publicKey
- e38e91b: Improve error messages when server wallet signer is missing. Instead of a generic "read-only" error, the SDK now provides context-specific guidance for server signers, external-wallet signers, and wallets with multiple signers. Also adds a warning log when auto-assembly of the default signer fails.
- bac3bd4: If a signer is in a pending state, approve it and then use it'

## 1.0.0-beta.5

### Minor Changes

- 258779d: Rename DelegatedSigner to Signer and AdminSignerConfig to RecoverySignerConfig.

  The exported type `DelegatedSigner` has been renamed to `Signer`. `DelegatedSignerInput` → `SignerInput`, `AdminSignerConfig` → `RecoverySignerConfig`. The internal `Signer` interface (signing mechanism adapter) has been renamed to `SignerAdapter` and is now publicly exported for consumers using `additionalSigners`.

### Patch Changes

- 2d92c5a: fix: preserve external-wallet recovery signer config (onSign callback) during wallet instantiation
- 512015a: Default for recovery or one server signer
- 05f3feb: Fix createDeviceSigner always generating a new key instead of reusing an existing one for the same address on the same device

## 1.0.0-beta.4

### Patch Changes

- 72a6c13: Fix server recovery wallets auto-approve for addSigner

  - Preserve user-provided recovery config (with secret) during wallet creation so server recovery signers can properly auto-approve addSigner operations
  - Use buildInternalSignerConfig for recovery signer assembly in addSigner, which correctly derives server signer keys

- 7f45e33: Remove @stellar/stellar-sdk dependency by replacing it with tweetnacl (already a dependency) for ed25519 operations and a local Stellar StrKey encoder ported from open-signer.

## 1.0.0-beta.3

### Minor Changes

- d5c0df7: Add human-readable device name to device signers.

  - Added `name` field to `DeviceSignerConfig` and `DeviceSignerDescriptor`
  - Added abstract `getDeviceName()` method to `DeviceSignerKeyStorage`
  - `IframeDeviceSignerKeyStorage` derives the name from `navigator.userAgent` (e.g. "Chrome on Mac")
  - `NativeDeviceSignerKeyStorage` uses `expo-device` APIs for real native device names (e.g. "iPhone 15 (iOS)")
  - Both `registerSigners` (wallet creation) and `addSigner` (recovery) now send the device name to the API

- 6038b09: Breaking: `useSigner()` now only accepts signer config objects + recovery signer support

  - **Breaking:** `useSigner()` no longer accepts locator strings — only signer config objects (`SignerConfigForChain<C>`)
  - `useSigner()` now accepts the wallet's recovery (admin) signer in addition to delegated signers
  - Recovery signers skip the delegated signer registration check
  - External-wallet signers (both recovery and delegated) require the full config object with an `onSign` callback
  - All signer types must be passed as config objects (e.g. `{ type: "email", email: "..." }`)

### Patch Changes

- 4e5bc75: Add client-side validation for recipient addresses in wallet.send(). Invalid addresses now throw an `InvalidAddressError` immediately instead of making a round-trip to the server.
- d66aacc: Fix createWallet failing when a device signer descriptor from createDeviceSigner() is passed in signers[]. The publicKey.x/y hex values are now normalized to decimal before comparison during idempotency validation.
- 116111d: fix: make tokens and status optional in wallet.transfers()
- 5ae2806: Validate transfer amount in wallet.send() to reject zero, negative, and non-numeric values before sending on-chain. Throws InvalidTransferAmountError for invalid amounts.
- 6eb5217: Reject unknown chain names in createWallet and getWallet with an InvalidChainError before any wallet resource is created
- d0c8820: Defaulting signer
- 09e9ce2: Simplify null check in recover() and make apiClient publicly accessible
- Updated dependencies [4e5bc75]
  - @crossmint/common-sdk-base@0.10.0-beta.1
  - @crossmint/common-sdk-auth@1.1.0-beta.1

## 1.0.0-beta.2

### Minor Changes

- 534e27d: Homogenize signer management to always use full objects with approval status

  - `addSigner()` now accepts full signer config objects (`SignerConfigForChain<C>`) instead of locator strings
  - `addSigner()` returns a `DelegatedSigner` with approval status
  - `signers()` returns full `DelegatedSigner` objects, filtered to only include signers that exist for the instantiated chain
  - New `SignerStatus` and `DelegatedSigner` types are exported

### Patch Changes

- d09537e: fix: check device signer approval instead of needsRecovery flag in recover()

  Replaces the needsRecovery() flag check with an actual signerIsRegistered() call to verify
  whether the device signer is approved on the wallet. This fixes the case where the recovery
  signer does not require auth and there is no device signer, causing recover() to skip
  registration.

## 1.0.0-beta.1

### Patch Changes

- e60df98: fix: prevent duplicate TEE initialization race condition in NonCustodialSigner

  Stores the constructor's initialize() promise in \_initializationPromise so that
  getTEEConnection() can detect an in-flight initialization and await it instead
  of starting a parallel one, preventing duplicate iframe/TEE attestation.

## 1.0.0-beta.0

### Major Changes

- c51a407: Make device signer the default operational signer (WAL-9287).

  BREAKING CHANGES:

  - Removed `signer` property from `WalletArgsFor` and `WalletCreateArgs`
  - `recovery` is now required on `WalletCreateArgs`
  - Removed `assembleSigner` public method from `CrossmintWallets`
  - Removed `onChangeSigner` callback
  - Removed `getOrCreateWallet` from React provider public API; use `getWallet` and `createWallet` separately
  - `getWallet` now accepts `alias` instead of `signer`

- 67920a5: Add support for Delegated Signers.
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

- 5e1e86e: Split getOrCreateWallet into separate getWallet and createWallet methods, both working client and server side. Make signer optional for read-only wallets. Add device signer resolution logic in getWallet. Add createDeviceSigner helper function. Support device signers with pre-existing locators.
- 6e3fa39: BREAKING: Rename SDK-facing terminology: adminSigner to recovery, delegatedSigners to signers, addDelegatedSigner() to addSigner(), delegatedSigners() to signers(). API layer unchanged.

### Minor Changes

- 8c079bd: Device signer can be used in new devices. During the first transaction it will automatically create a device signer before running the transaction
- eb975c9: Browser Device Key support with Iframe Key Storage
- d29b7d3: Remove biometric policy from device signers. Only "none" policies are now created, which is the default for the iframe.
- 9b9f9db: Remove deprecated customAuth (experimental_customAuth, experimental_setCustomAuth, CustomAuth type) from the SDK. All authentication now uses the setJwt/crossmint.jwt pattern instead.
- 2445716: Add device signer support
- 74a05a1: feat: unify OTP signer API with useWalletOtpSigner hook

  - Rename `sendEmailWithOtp` to `sendOtp` across the SDK to unify email and phone OTP signer APIs
  - Add new `useWalletOtpSigner` hook in react-base, exported from both react-ui and react-native-ui
  - Deprecate `useWalletEmailSigner` in react-native in favor of `useWalletOtpSigner`

### Patch Changes

- 5b77229: Add SDK logger decorator to device signer key storage methods for improved observability
- 522b486: Handle device signer IDB fatal errors with iframe reload and retry
- d5283ab: Support Solana Device Signer
- Updated dependencies [9b9f9db]
- Updated dependencies [bf792d2]
  - @crossmint/common-sdk-base@0.10.0-beta.0
  - @crossmint/common-sdk-auth@1.1.0-beta.0

## 0.21.0

### Minor Changes

- e912d18: Add server key signers for EVM, Solana, and Stellar using HKDF-SHA256 key derivation, enabling server-to-server wallet operations without client-side key management.

### Patch Changes

- @crossmint/common-sdk-auth@1.0.73

## 0.20.2

### Patch Changes

- Updated dependencies [d5ce427]
- Updated dependencies [ec44b25]
  - @crossmint/common-sdk-auth@1.0.72
  - @crossmint/common-sdk-base@0.9.20

## 0.20.1

### Patch Changes

- 803e351: Add Tempo mainnet chain support
- Updated dependencies [803e351]
  - @crossmint/common-sdk-base@0.9.19
  - @crossmint/common-sdk-auth@1.0.71

## 0.20.0

### Minor Changes

- 454a9cc: Chain environment validation now throws an error when using testnet chains in production and automatically converts mainnet chains to their testnet equivalents in staging/development environments.

### Patch Changes

- f5bcec1: update tempo testnet details
- f969a28: Category: improvements
  Product Area: wallets

  Validate/auto-convert chains in Wallet balances/send/activity methods.

- Updated dependencies [f5bcec1]
  - @crossmint/common-sdk-base@0.9.18
  - @crossmint/common-sdk-auth@1.0.70

## 0.19.0

### Minor Changes

- 41ad396: Add chain environment validation for EVM wallets

  When creating or fetching an EVM wallet, the SDK now validates that the chain matches the environment:

  - Production environment: Only mainnet chains are allowed
    This prevents accidental use of testnet chains in production or mainnet chains in non-production environments. A warning is logged with a descriptive message when there is a mismatch, but the wallet operation still completes successfully.

  Category: improvements
  Product Area: wallets

### Patch Changes

- 4dc0dbf: Add missing JSDoc comments to wallet methods
- a356f13: Improve logging across approve/send transaction flow: remove verbose console.log noise from EventEmitter/Handshake/Transport layers, replace console.warn/error with structured walletsLogger in NCS signers, add timing for TEE operations
- ce13788: Add the transactionType field
- Updated dependencies [a356f13]
- Updated dependencies [27194e5]
- Updated dependencies [4dc0dbf]
  - @crossmint/client-sdk-window@1.0.9
  - @crossmint/common-sdk-base@0.9.17
  - @crossmint/common-sdk-auth@1.0.69

## 0.18.15

### Patch Changes

- Updated dependencies [4eb0dc6]
  - @crossmint/common-sdk-base@0.9.16
  - @crossmint/common-sdk-auth@1.0.68

## 0.18.14

### Patch Changes

- 38b9087: Fix issue where email signer was not found when creating wallet without createOnLogin

  client-sdk-react-base entry point should be now `CrossmintWalletBaseProvider` instead of `CrossmintWalletUIBaseProvider`

- 38b9087: Adds logs for email signer otp modal flow

## 0.18.13

### Patch Changes

- dbb338a: Remove chains parameter from balances() method - the wallet's default chain is now always used for balance queries, fixing a bug where passed chains were ignored during response processing.
- c0e68b2: Fix approval signer locator bug: use correct signer's locator in approval submissions instead of always using this.signer.locator(). This makes the additionalSigners option work correctly for delegated signers.
- Updated dependencies [944f239]
  - @crossmint/common-sdk-base@0.9.15
  - @crossmint/common-sdk-auth@1.0.67

## 0.18.12

### Patch Changes

- e8e63c0: Use datadog logger through http request instead of specific platform library
- Updated dependencies [e8e63c0]
  - @crossmint/common-sdk-base@0.9.14
  - @crossmint/common-sdk-auth@1.0.66

## 0.18.11

### Patch Changes

- Updated dependencies [cdcec95]
  - @crossmint/client-sdk-window@1.0.8
  - @crossmint/common-sdk-auth@1.0.65

## 0.18.10

### Patch Changes

- a4dee5e: change tempo currency
- Updated dependencies [a4dee5e]
  - @crossmint/common-sdk-base@0.9.13
  - @crossmint/common-sdk-auth@1.0.64

## 0.18.9

### Patch Changes

- b6e4d15: Support tempo testnet
- Updated dependencies [b6e4d15]
  - @crossmint/common-sdk-base@0.9.12
  - @crossmint/common-sdk-auth@1.0.63

## 0.18.8

### Patch Changes

- affbfc7: Reset handshake retry time
- be241bd: Supporting arc testnet
- Updated dependencies [be241bd]
  - @crossmint/common-sdk-base@0.9.11
  - @crossmint/common-sdk-auth@1.0.62

## 0.18.7

### Patch Changes

- a5f64e2: Modify retry policy

## 0.18.6

### Patch Changes

- e973bc2: Added SDK Datadog Logger
- 25ad566: Updates dependencies
- Updated dependencies [e973bc2]
- Updated dependencies [25ad566]
  - @crossmint/common-sdk-base@0.9.10
  - @crossmint/client-signers@0.1.2
  - @crossmint/client-sdk-window@1.0.7
  - @crossmint/common-sdk-auth@1.0.61

## 0.18.5

### Patch Changes

- 978420c: Updates React to patched version
- de77241: Fix owner comparison when email has a dot
- Updated dependencies [978420c]
  - @crossmint/client-signers@0.1.1
  - @crossmint/client-sdk-window@1.0.6
  - @crossmint/common-sdk-auth@1.0.60
  - @crossmint/common-sdk-base@0.9.9

## 0.18.4

### Patch Changes

- da7fbb1: Fix Non-custodial signer initialization when running in server-side environments
- 9ece4b2: Disable minification to prevent entire source code from being dumped in error stack traces, improving error readability.

## 0.18.3

### Patch Changes

- 8315976: Expose a wallet fund method
- Updated dependencies [dcbfab4]
  - @crossmint/common-sdk-base@0.9.8
  - @crossmint/common-sdk-auth@1.0.59

## 0.18.2

### Patch Changes

- Updated dependencies [9386174]
- Updated dependencies [25fbcf1]
  - @crossmint/client-signers@0.1.0

## 0.18.1

### Patch Changes

- @crossmint/common-sdk-auth@1.0.58

## 0.18.0

### Minor Changes

- 8fc9ed9: Adds support for exporting email and phone signer private keys

### Patch Changes

- 28e6fd3: Fix email signer validation to normalize Gmail addresses before comparison. Users with dotted Gmail addresses (e.g., jer.coffey@gmail.com) can now retrieve wallets without validation errors.

## 0.17.0

### Minor Changes

- 4ab93e0: Add wallet aliasing

## 0.16.2

### Patch Changes

- fb1cfdb: Adds Plume to supported chains
- Updated dependencies [fb1cfdb]
  - @crossmint/common-sdk-base@0.9.7

## 0.16.1

### Patch Changes

- a2c15a8: Fixed OTP verification error propagation

## 0.16.0

### Minor Changes

- 615b84b: Add experimental_prepareOnly support to addDelegatedSigner method
- d09fa2c: Add serialized transaction support for Solana wallets

## 0.15.1

### Patch Changes

- 1080158: Add @solana/web3.js as peer dependency to resolve VersionedTransaction type mismatches. Users with different @solana/web3.js versions will now use the exact SDK version (1.98.1) to ensure type compatibility.
- 758d224: Pre-initialize signer before creating a transaction
- Updated dependencies [1080158]
  - @crossmint/common-sdk-base@0.9.6

## 0.15.0

### Minor Changes

- 9812c0c: Skip unnecessary polling when signature is already complete. For non-custodial wallets, the backend now returns completed signatures directly from createSignatureRequest(), allowing the SDK to return the signature immediately without waiting.

## 0.14.3

### Patch Changes

- 635b217: Fix a bug of typedData not being properly managed for smart wallets in EVM

## 0.14.2

### Patch Changes

- 1034e0f: Minor issues with retries in event handling
- Updated dependencies [1034e0f]
  - @crossmint/client-sdk-window@1.0.5

## 0.14.1

### Patch Changes

- Updated dependencies [b9fd4ed]
  - @crossmint/client-sdk-window@1.0.4

## 0.14.0

### Minor Changes

- c18048b: Rename `serializedTransaction` parameter to `transaction` in Stellar wallet sendTransaction method

## 0.13.1

### Patch Changes

- 0b915b2: Adds support for delegated signers on wallet creation in EVM + Stellar

## 0.13.0

### Minor Changes

- 544c9bd: Add serialized transaction support for Stellar wallets

### Patch Changes

- 9a4fa46: Supports fetching delegated signers in Stellar

## 0.12.5

### Patch Changes

- Updated dependencies [04c5808]
  - @crossmint/common-sdk-base@0.9.5

## 0.12.4

### Patch Changes

- 08c2d57: Supports signer param in #send
- 08c2d57: Sets needsAuth to false when rejecting otp flow

## 0.12.3

### Patch Changes

- ecce8c1: Removed filtering of tokens that don't have a symbol
- Updated dependencies [7338667]
  - @crossmint/client-signers@0.0.20

## 0.12.2

### Patch Changes

- Updated dependencies [d1fa5c0]
  - @crossmint/client-signers@0.0.19

## 0.12.1

### Patch Changes

- f179ab8: Add ability to specify delegate signers for Solana Smart wallets upon creation

## 0.12.0

### Minor Changes

- 96d002e: Exposes the address for different signers that support it

## 0.11.9

### Patch Changes

- 2be90b6: Adds Flow chain
- 3da3b1c: Update balance api types to support name
- Updated dependencies [2be90b6]
  - @crossmint/common-sdk-base@0.9.4

## 0.11.8

### Patch Changes

- 6546b1b: Add plugins to stellar smart wallets

## 0.11.7

### Patch Changes

- 9a1bc3b: Fix fetch balance for Solana tokens

## 0.11.6

### Patch Changes

- bd70d30: Fixes fetching balances in solana

## 0.11.5

### Patch Changes

- 4728def: - Support correct return type based on input for `approve` method.
  - Add a `experimental_prepareOnly` option for `signTypedData` and `signMessage`.

## 0.11.4

### Patch Changes

- Updated dependencies [6960177]
  - @crossmint/common-sdk-base@0.9.3

## 0.11.3

### Patch Changes

- 6559e0c: Makes sure needsAuth is up to date
- 52791f9: patch bumped @solana/web3.js
- Updated dependencies [52791f9]
  - @crossmint/common-sdk-base@0.9.2

## 0.11.2

### Patch Changes

- 74a6281: Stellar SDK support
- Updated dependencies [74a6281]
  - @crossmint/common-sdk-base@0.9.1

## 0.11.1

### Patch Changes

- 2ee5dd6: Add a single approval method and deprecate approveTransaction

## 0.11.0

### Minor Changes

- bb25455: Add support for new blockchain chains including Abstract, ApeChain, Mantle, Scroll, Sei, Curtis, and World Chain variants

### Patch Changes

- bb25455: Adds more chains
- Updated dependencies [bb25455]
- Updated dependencies [bb25455]
  - @crossmint/common-sdk-base@0.9.0

## 0.10.17

### Patch Changes

- da46b20: Improve error when missing onAuthRequired callback
- 2ad2a06: Fix Window Transport Error
- Updated dependencies [2ad2a06]
  - @crossmint/client-sdk-window@1.0.3

## 0.10.16

### Patch Changes

- 5b2b5bf: Updated readme
- c13d001: Expose approveTransaction method

## 0.10.15

### Patch Changes

- 4ea912c: SMS signer
- Updated dependencies [4ea912c]
  - @crossmint/common-sdk-base@0.8.5

## 0.10.14

### Patch Changes

- Updated dependencies [deff029]
- Updated dependencies [220e9c9]
  - @crossmint/client-sdk-window@1.0.2

## 0.10.13

### Patch Changes

- Updated dependencies [99171e9]
- Updated dependencies [689e639]
- Updated dependencies [b573834]
  - @crossmint/client-sdk-window@1.0.1

## 0.10.12

### Patch Changes

- fa12984: Add experimental_transaction method
- Updated dependencies [fa8da3f]
  - @crossmint/common-sdk-base@0.8.4

## 0.10.11

### Patch Changes

- b4fa1ce: fix activity api version
- Updated dependencies [174d730]
  - @crossmint/common-sdk-base@0.8.3

## 0.10.10

### Patch Changes

- 21ed41d: Migrate to 2.5 rest api

## 0.10.9

### Patch Changes

- b791894: Cleanup exports and update readme
- d567616: Exposes WalletsApiClient to easily call any wallets endpoint

## 0.10.8

### Patch Changes

- 61d4d7d: Expose new param options.experimental_prepareOnly on EVM/SOL wallet sendTransaction and send methods
- 6e2ff2e: Add target origin when handshaking with the iframe
- 16a6705: Pass owner prop through wallet instance

## 0.10.7

### Patch Changes

- daaf328: Add EVM signing
- 6a342c4: Move \_handshakeParent from signer to options config and rename to clientTEEConnection
- dabb284: Fix createOnLogin wallet types based on chain
- Updated dependencies [dabb284]
  - @crossmint/common-sdk-base@0.8.2
  - @crossmint/common-sdk-auth@1.0.39

## 0.10.6

### Patch Changes

- 583757c: Add EVM email signer

## 0.10.5

### Patch Changes

- 38abd83: Fixed issue with email not set error even when email is set
- Updated dependencies [38abd83]
- Updated dependencies [ba8495c]
  - @crossmint/common-sdk-base@0.8.1
  - @crossmint/client-signers@0.0.18
  - @crossmint/common-sdk-auth@1.0.38

## 0.10.4

### Patch Changes

- d14b8bc: Fix wallet type

## 0.10.3

### Patch Changes

- 4bd3d5b: Fix balance api

## 0.10.2

### Patch Changes

- e8e84bd: Fix bug with balance api

## 0.10.1

### Patch Changes

- ffb2d11: Update balance api
- ac903cd: Return explorer link with tx
- 934aed9: Renamed unstable api prefix to experimental
- b5c13a7: Cleanup logging
- f1653dd: fix surfacing of api error messages
- fe10244: Production and staging signer urls
- Updated dependencies [fe10244]
  - @crossmint/client-signers@0.0.17

## 0.10.0

### Minor Changes

- 9481d6c: Update wallet SDK integration with consolidated provider architecture

### Patch Changes

- Updated dependencies [9481d6c]
  - @crossmint/common-sdk-base@0.8.0
  - @crossmint/common-sdk-auth@1.0.37

## 0.9.6

### Patch Changes

- Updated dependencies [d924fda]
  - @crossmint/common-sdk-base@0.7.2
  - @crossmint/common-sdk-auth@1.0.36

## 0.9.5

### Patch Changes

- 030c56e: Fix bug with signer object comparison

## 0.9.4

### Patch Changes

- 34d723f: Fixes send api error message and uses latest crossmint.customAuth
- Updated dependencies [34d723f]
  - @crossmint/common-sdk-base@0.7.1
  - @crossmint/common-sdk-auth@1.0.35

## 0.9.3

### Patch Changes

- bc85816: Fix bug with passkey signer validation

## 0.9.2

### Patch Changes

- ec09eb6: Migrate to new balance api
- 39b73aa: sanitize wallet class using es2022 prefix
- bf146b1: Added new experimental method for getting wallet activity
- f49fba5: added getDelegatedSigner and delegatedSigners method

## 0.9.1

### Patch Changes

- f46d3d7: Uses crossmint.user.email for email signer and refactors signer. Adds validation for wallet config
- fc6ed7c: Signer is no longer an optional field
- Updated dependencies [f46d3d7]
  - @crossmint/common-sdk-base@0.7.0
  - @crossmint/common-sdk-auth@1.0.34

## 0.9.0

### Minor Changes

- d081ac9: Release wallets SDK version 2.5 with improved performance and simplified API

### Patch Changes

- Updated dependencies [d081ac9]
  - @crossmint/common-sdk-base@0.6.0
  - @crossmint/common-sdk-auth@1.0.33

## 0.8.1

### Patch Changes

- Updated dependencies [8e4d900]
  - @crossmint/common-sdk-base@0.5.1
  - @crossmint/common-sdk-auth@1.0.32

## 0.8.0

### Minor Changes

- e597884: Remove support for Cardano

### Patch Changes

- Updated dependencies [e597884]
  - @crossmint/common-sdk-base@0.5.0
  - @crossmint/common-sdk-auth@1.0.31

## 0.7.7

### Patch Changes

- Updated dependencies [edc4198]
  - @crossmint/common-sdk-base@0.4.2
  - @crossmint/common-sdk-auth@1.0.30

## 0.7.6

### Patch Changes

- 150a68a: Adds Shape for EVM Smart Wallets
- Updated dependencies [150a68a]
  - @crossmint/common-sdk-base@0.4.1
  - @crossmint/common-sdk-auth@1.0.29

## 0.7.5

### Patch Changes

- @crossmint/common-sdk-auth@1.0.28

## 0.7.4

### Patch Changes

- Updated dependencies [27ed2c2]
  - @crossmint/common-sdk-auth@1.0.27

## 0.7.3

### Patch Changes

- @crossmint/common-sdk-auth@1.0.26

## 0.7.2

### Patch Changes

- Updated dependencies [1c71b43]
  - @crossmint/common-sdk-auth@1.0.25

## 0.7.1

### Patch Changes

- dd64400: Expose new function isValidEVMChain

## 0.7.0

### Minor Changes

- 487d336: Added delegated signer methods for evm smart wallets

## 0.6.0

### Minor Changes

- 8cb19bf: - Removed viem object from being extended from EVMSmartWallet.
  - Added getViemClient to EVMSmartWallet.
  - Removed "chain" from constructor and into respective methods.

## 0.5.3

### Patch Changes

- f729711: Fix get delegate signers and get balances types and error handling

## 0.5.2

### Patch Changes

- d177723: Fix issue when signing with backpack for solana smart wallets transactions

## 0.5.1

### Patch Changes

- 58b967e: Simplifies setup no longer needing appId as it's in the crossmint instance

## 0.5.0

### Minor Changes

- fcf3c21: Fixed wallet return type and renamed properties and methods.

### Patch Changes

- Updated dependencies [89deaad]
  - @crossmint/common-sdk-base@0.4.0
  - @crossmint/common-sdk-auth@1.0.24

## 0.4.4

### Patch Changes

- 30841fa: fix signing for solana transactions

## 0.4.3

### Patch Changes

- 0175422: Allow passing appId

## 0.4.2

### Patch Changes

- @crossmint/common-sdk-auth@1.0.23

## 0.4.1

### Patch Changes

- Updated dependencies [952630a]
  - @crossmint/common-sdk-base@0.3.4
  - @crossmint/common-sdk-auth@1.0.22

## 0.4.0

### Minor Changes

- 4702bda: - removes removeDelegatedSigner
  - API response error handling
  - type-safe errors

### Patch Changes

- Updated dependencies [4702bda]
  - @crossmint/common-sdk-base@0.3.3
  - @crossmint/common-sdk-auth@1.0.21

## 0.3.2

### Patch Changes

- @crossmint/common-sdk-auth@1.0.20

## 0.3.1

### Patch Changes

- 1419305: fixes /balances request

## 0.3.0

### Minor Changes

- f062aee: - renames CrossmintWallet → CrossmintWallets
  - removes EVMMPCWallet definition

## 0.2.2

### Patch Changes

- ca39114: fixed codegen script

## 0.2.1

### Patch Changes

- 9c71ce8: general bug fixes

## 0.2.0

### Minor Changes

- fc7e408: - Adds `getWallet` function to retrieve existing (server) wallets
  - Automatically creates a passkey credential when creating a new EVM smart wallet
  - Adds optional `options` param to define wallet action callbacks
  - Adds optional callbacks for signing and creating passkeys, enabling use outside browsers

### Patch Changes

- 49983da: Fix endpoint for getNfts method
- 063ae65: Upgrade dynamic to v4
- 115ef06: Exposed a handful of types
  - @crossmint/common-sdk-auth@1.0.19

## 0.1.0

### Minor Changes

- bdb8fa5: Initial release
