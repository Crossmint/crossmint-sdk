# @crossmint/client-sdk-react-native-ui

## 2.3.1

### Patch Changes

- Updated dependencies [0f38958]
- Updated dependencies [849a215]
  - @crossmint/client-sdk-base@5.5.0
  - @crossmint/client-sdk-rn-window@0.4.2
  - @crossmint/client-sdk-react-base@2.6.11
  - @crossmint/wallets-sdk@1.28.1
  - @crossmint/client-sdk-auth@1.3.48
  - @crossmint/common-sdk-auth@1.1.46

## 2.3.0

### Minor Changes

- 2c57e32: Android device signers now throw `DeviceKeystoreUnavailableError` when the Android Keystore refuses to sign with a key that it still holds, instead of a generic native error. The key is kept: a restart usually fixes this, so ask the user to restart the device. The error's `details` carry the Keystore's error code and retry advice for diagnosis.

### Patch Changes

- Updated dependencies [2c57e32]
  - @crossmint/common-sdk-base@0.14.0
  - @crossmint/wallets-sdk@1.28.0
  - @crossmint/client-sdk-auth@1.3.47
  - @crossmint/client-sdk-base@5.4.3
  - @crossmint/client-sdk-react-base@2.6.10
  - @crossmint/common-sdk-auth@1.1.45

## 2.2.1

### Patch Changes

- Updated dependencies [be1bf7e]
  - @crossmint/wallets-sdk@1.27.1
  - @crossmint/client-sdk-react-base@2.6.9

## 2.2.0

### Minor Changes

- f989825: Device signer key storages can now create ML-DSA-87 and ML-DSA-65 keys, two post-quantum signature algorithms. ML-DSA-87 is the preferred one, and wallets still ask the storage for P-256 keys only.

  `DeviceSignerKeyStorage.generateKey` takes an optional `algorithms` list, and the new `signature()` method gives a raw signature.

  On React Native, the native device signer key storage supports these calls. Expo Go keeps P-256 keys.

- 516a7ad: Export `TransactionConfirmationTimeoutError` with `transactionId` so callers can catch it via `instanceof` and keep polling the pending transaction instead of submitting a duplicate retry.

### Patch Changes

- Updated dependencies [f989825]
- Updated dependencies [2f854a7]
- Updated dependencies [b26cd2a]
- Updated dependencies [516a7ad]
  - @crossmint/wallets-sdk@1.27.0
  - @crossmint/client-sdk-react-base@2.6.8

## 2.1.16

### Patch Changes

- Updated dependencies [cc6549c]
- Updated dependencies [732cecb]
  - @crossmint/common-sdk-base@0.13.8
  - @crossmint/wallets-sdk@1.26.0
  - @crossmint/client-sdk-auth@1.3.46
  - @crossmint/client-sdk-base@5.4.2
  - @crossmint/client-sdk-react-base@2.6.7
  - @crossmint/common-sdk-auth@1.1.44

## 2.1.15

### Patch Changes

- a33af8a: React Native: an email or phone signer on a wallet loaded without the signer WebView now starts the WebView when it is first used, instead of failing with a TypeError from the browser-only signer iframe.
- Updated dependencies [e0655ed]
- Updated dependencies [482db5a]
- Updated dependencies [a33af8a]
- Updated dependencies [8abf100]
  - @crossmint/common-sdk-base@0.13.7
  - @crossmint/wallets-sdk@1.25.3
  - @crossmint/client-sdk-rn-window@0.4.1
  - @crossmint/client-sdk-base@5.4.1
  - @crossmint/client-signers@0.3.2
  - @crossmint/client-sdk-auth@1.3.45
  - @crossmint/client-sdk-react-base@2.6.6
  - @crossmint/common-sdk-auth@1.1.43

## 2.1.14

### Patch Changes

- Updated dependencies [2ed80e2]
- Updated dependencies [38e5121]
  - @crossmint/common-sdk-base@0.13.6
  - @crossmint/wallets-sdk@1.25.2
  - @crossmint/client-sdk-base@5.4.0
  - @crossmint/client-sdk-auth@1.3.44
  - @crossmint/client-sdk-react-base@2.6.5
  - @crossmint/common-sdk-auth@1.1.42

## 2.1.13

### Patch Changes

- Updated dependencies [61b5f6b]
  - @crossmint/client-sdk-base@5.3.1
  - @crossmint/client-sdk-auth@1.3.43
  - @crossmint/client-sdk-react-base@2.6.4
  - @crossmint/common-sdk-auth@1.1.41
  - @crossmint/wallets-sdk@1.25.1

## 2.1.12

### Patch Changes

- bc9a07f: Quorum signer QA fixes: a quorum with a missing `members` list or an unsupported member type throws `InvalidRecoveryConfigError` instead of a `TypeError` or a `null` member; a server member the API lists as `external-wallet` matches its quorum, so `createWallet` no longer throws for a wallet it just created; `useRecoveryMethod` rereads the wallet's recovery quorums when it does not find a member locally; a key that does not sign an approval within 5 minutes throws `ApprovalSigningTimeoutError` instead of blocking later approvals. In the React and React Native providers, an SDK error keeps `code: "unknown"` and carries its own code in the new `sdkCode` field, only fetch failures count as `network`, two `createWallet` calls in the same tick send one request, and an email, phone or passkey member of a recovery quorum starts the WebView or passkey setup like a top-level recovery method does.
- 46adb45: React Native: `createOnLogin` and `createWallet` start the signer WebView when a delegated email or phone signer (or an email or phone member of a delegated quorum) needs it, not only for recovery methods.
- 3ec685e: Quorum (m-of-n) signers on Solana, as on EVM and Stellar. `approve()` signs every held member the API designated, each over its own message; a quorum is created, added, removed and acts as recovery method or signer, a key that is only a member acts as its quorum, and `recover()` registers the device signer through a recovery quorum. This supersedes the earlier notes that the API takes no quorum signer on Solana and that signing as a quorum there throws `QuorumSignerNotSupportedError`.

  New `approvingMembers` option on `send`, `sendTransaction`, `addSigner`, `removeSigner`, `addRecoveryMethod`, `removeRecoveryMethod` and `recover`: the members that approve a quorum's request, as locators or member configs (a server member given by its secret is sent as its derived address). On Solana a quorum signer or approver needs them: without them the call throws `QuorumApprovingMembersRequiredError` before any request. On Solana `recover({ approvingMembers })` saves the member locators (never keys) in the device signer key storage, next to the saved device locator, so a later recovery, the automatic one included, removes the old device signer with them; a removal that cannot be created keeps both for the next visit, and they are cleared once it is created. `DeviceSignerKeyStorage` gains `saveApprovingMembers` and `getSavedApprovingMembers` (no-op defaults; the browser and React Native storages implement them). The SDK never picks members. EVM and Stellar forward them, and the API validates them.

  Transaction results carry `validUntil` (ISO string) when the API sends one: a Solana quorum transaction awaiting approval is cancelled after it. A cancelled transaction throws `TransactionCancelledError` (a `TransactionFailedError` with `transactionId`) from `approve()` and from the wait for it to land. `QUORUM_APPROVING_MEMBERS_REQUIRED`, `QUORUM_MEMBER_NOT_DESIGNATED`, `QUORUM_TOO_MANY_ENVELOPE_SIGNERS`, `SIGNER_KEY_IN_USE`, `QUORUM_THRESHOLD_TOO_HIGH_FOR_CHAIN` and `QUORUM_THRESHOLD_UNSUPPORTED` surface as `QuorumRequestError` reasons. `send()` sends `approvingMembers` to the token-transfers endpoint, which takes them once the API's send-token change ships.

- Updated dependencies [01bd7e4]
- Updated dependencies [bc9a07f]
- Updated dependencies [bc9a07f]
- Updated dependencies [46adb45]
- Updated dependencies [3ec685e]
  - @crossmint/client-sdk-base@5.3.0
  - @crossmint/wallets-sdk@1.25.0
  - @crossmint/client-sdk-react-base@2.6.3
  - @crossmint/client-sdk-auth@1.3.42
  - @crossmint/common-sdk-auth@1.1.40

## 2.1.11

### Patch Changes

- Updated dependencies [86ede5c]
  - @crossmint/wallets-sdk@1.24.1
  - @crossmint/client-sdk-react-base@2.6.2

## 2.1.10

### Patch Changes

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
  - @crossmint/client-sdk-auth@1.3.41
  - @crossmint/client-sdk-base@5.2.2
  - @crossmint/client-sdk-react-base@2.6.1
  - @crossmint/common-sdk-auth@1.1.39

## 2.1.9

### Patch Changes

- Updated dependencies [4aff9cf]
- Updated dependencies [9e650de]
- Updated dependencies [4b49e71]
- Updated dependencies [a089de2]
  - @crossmint/wallets-sdk@1.23.0
  - @crossmint/client-sdk-react-base@2.6.0
  - @crossmint/common-sdk-base@0.13.4
  - @crossmint/client-sdk-auth@1.3.40
  - @crossmint/client-sdk-base@5.2.1
  - @crossmint/common-sdk-auth@1.1.38

## 2.1.8

### Patch Changes

- Updated dependencies [c63b063]
- Updated dependencies [8141911]
  - @crossmint/client-sdk-base@5.2.0
  - @crossmint/client-sdk-auth@1.3.39
  - @crossmint/client-sdk-react-base@2.5.8
  - @crossmint/common-sdk-auth@1.1.37
  - @crossmint/wallets-sdk@1.22.4

## 2.1.7

### Patch Changes

- Updated dependencies [95d83ab]
  - @crossmint/client-sdk-base@5.1.0
  - @crossmint/client-sdk-auth@1.3.38
  - @crossmint/client-sdk-react-base@2.5.7
  - @crossmint/common-sdk-auth@1.1.36
  - @crossmint/wallets-sdk@1.22.3

## 2.1.6

### Patch Changes

- Updated dependencies [04ec76f]
- Updated dependencies [e6ad150]
- Updated dependencies [a2181ff]
- Updated dependencies [36903ca]
  - @crossmint/wallets-sdk@1.22.2
  - @crossmint/common-sdk-auth@1.1.35
  - @crossmint/client-sdk-react-base@2.5.6
  - @crossmint/client-sdk-auth@1.3.37

## 2.1.5

### Patch Changes

- 45514f6: Readmes now default to Crossmint Auth in staging, and their staging examples fund wallets with `stagingFund` and send USDXM. The bring-your-own-auth links point at the current docs page.
- Updated dependencies [45514f6]
- Updated dependencies [a55b5e4]
- Updated dependencies [0c053ed]
  - @crossmint/wallets-sdk@1.22.1
  - @crossmint/client-sdk-base@5.0.0
  - @crossmint/common-sdk-auth@1.1.34
  - @crossmint/client-sdk-auth@1.3.36
  - @crossmint/client-sdk-react-base@2.5.5

## 2.1.4

### Patch Changes

- 63b6933: The SDK now removes stale device signers. A device signer becomes stale when the device loses its key and registers a new signer.

  - The SDK saves the locator of each device signer that it registers.
  - After the device registers a new signer, the SDK removes the signer with the saved locator.
  - If the wallet is at its signer limit, the SDK removes the least recently active device signer. Then the SDK registers the new signer.
  - The SDK does not remove a device signer only because the signer name matches the device name.
  - If the SDK cannot make room at the signer limit, it keeps the device key. The next attempt registers the same key.

  `addSigner` now throws `SignerLimitExceededError` when the wallet is at its signer limit. `SignerLimitExceededError` extends `InvalidSignerError`, so existing error handling continues to work.

  `DeviceSignerKeyStorage` has two new optional methods: `saveSignerLocator` and `getSavedSignerLocator`.

- Updated dependencies [225e9e9]
- Updated dependencies [cd18fde]
- Updated dependencies [63b6933]
- Updated dependencies [e981bab]
  - @crossmint/common-sdk-base@0.13.3
  - @crossmint/client-sdk-base@4.8.0
  - @crossmint/wallets-sdk@1.22.0
  - @crossmint/client-sdk-auth@1.3.35
  - @crossmint/client-sdk-react-base@2.5.4
  - @crossmint/common-sdk-auth@1.1.33

## 2.1.3

### Patch Changes

- d3b62df: OAuth login in the React Native SDK now uses PKCE. The SDK sends a code challenge when the login starts and the matching verifier when it redeems the one-time secret.
- Updated dependencies [d3b62df]
  - @crossmint/client-sdk-auth@1.3.34
  - @crossmint/common-sdk-auth@1.1.32
  - @crossmint/common-sdk-base@0.13.2
  - @crossmint/client-sdk-react-base@2.5.3
  - @crossmint/wallets-sdk@1.21.2
  - @crossmint/client-sdk-base@4.7.2

## 2.1.2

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
  - @crossmint/client-sdk-auth@1.3.33
  - @crossmint/common-sdk-auth@1.1.31

## 2.1.1

### Patch Changes

- Updated dependencies [507f354]
  - @crossmint/wallets-sdk@1.21.0
  - @crossmint/client-sdk-react-base@2.5.1

## 2.1.0

### Minor Changes

- 7c5ece0: Add CrossmintEmbeddedOfframp: an embedded stablecoin to fiat offramp driven by a server-minted offramp session, with createCrossmintWalletSigner for Crossmint wallets.
  Set `fill` to make it fill its container's height instead of sizing to the content.

### Patch Changes

- 0e86e2b: The iOS device signer module now comes from the crossmint-swift-sdk Swift Package instead of the `CrossmintDeviceSigner` pod, since CocoaPods trunk becomes read-only on December 2nd. Apps still use CocoaPods, and `pod install` adds the Swift Package to the Pods project. The config plugin no longer adds the `CrossmintDeviceSigner` simulator fix to the Podfile, since that pod is no longer installed.
- a77707b: `react-native-svg` is no longer a peer dependency. The SDK does not use it, so apps that do not use it themselves can uninstall it.
- 754047d: Remove dependencies the packages do not import: `exponential-backoff` and `uuid` from `@crossmint/client-sdk-base`, `zod` from `@crossmint/client-signers-cryptography`, and `bs58`, `lodash.clonedeep`, `lodash.isequal` and `zod` from `@crossmint/client-sdk-react-native-ui`.
- Updated dependencies [7c5ece0]
- Updated dependencies [712a06a]
- Updated dependencies [754047d]
- Updated dependencies [ac38a8a]
- Updated dependencies [2ffaa93]
- Updated dependencies [c138095]
  - @crossmint/client-sdk-base@4.7.0
  - @crossmint/client-sdk-react-base@2.5.0
  - @crossmint/wallets-sdk@1.20.7
  - @crossmint/client-sdk-auth@1.3.32
  - @crossmint/common-sdk-auth@1.1.30

## 2.0.1

### Patch Changes

- Updated dependencies [9705007]
- Updated dependencies [46666e3]
  - @crossmint/client-sdk-base@4.6.1
  - @crossmint/wallets-sdk@1.20.6
  - @crossmint/client-sdk-auth@1.3.31
  - @crossmint/client-sdk-react-base@2.4.6
  - @crossmint/common-sdk-auth@1.1.29

## 2.0.0

### Major Changes

- 5307672: `@crossmint/client-sdk-react-native-ui` now requires **Expo SDK 58** (React Native 0.88, iOS 16.4 or later). Expo SDK 58 builds apps with the UIKit scene lifecycle, which apps built with Xcode 27 / the iOS 27 SDK must use. Apps on Expo SDK 54 to 57 should stay on 1.x until they upgrade Expo.

  The native modules are now peer dependencies. The package no longer installs `expo-constants`, `expo-device`, `expo-secure-store`, `expo-web-browser`, `react-native-get-random-values`, `react-native-svg` or `react-native-webview`. Before this change, the package pinned Expo SDK 54 versions of these modules, which gave apps on newer Expo SDKs a second copy of each native module, and a `react-native-svg` that does not compile against React Native 0.86 or later.

  The package also declares `expo` as a peer, in place of `expo-modules-core` and `@expo/config-plugins`. Both come from your app's `expo` package, matched to its SDK.

  If your app does not already list the peers, install them with `npx expo install`, so that Expo picks the versions for your SDK:

  ```bash
  npx expo install expo-constants expo-device expo-secure-store expo-web-browser react-native-get-random-values react-native-svg react-native-webview
  ```

  `@crossmint/client-sdk-rn-window` no longer installs `react-native-get-random-values`; it is now a peer that accepts 1.x and 2.x. Its `react-native-webview` peer accepts 13 and 14.

### Patch Changes

- 7401d02: README: passkey signers work on EVM, Solana and Stellar, in the browser and React Native. The React Native README documents the `passkeys` prop on `CrossmintWalletProvider`.
- a75f22a: The config plugin no longer forces React Native to build from source on iOS. The old workaround existed only for React Native 0.82 on Expo SDK 54, which standard Expo 54 apps (React Native 0.81) never needed. It also matched the Expo SDK 55–57 Podfile templates. On Expo SDK 56+, a source build of React Native with precompiled Expo modules is a known cause of launch crashes (expo/expo#49948). The simulator architecture fix for `CrossmintDeviceSigner` stays.
- a75f22a: Raise the CocoaPods deployment target of `CrossmintReactNativeUI` to iOS 16.4, the Expo SDK 56+ minimum. Expo already raised it at `pod install` time; the podspec now states it.
- 3e22f20: WebView refs type-check with react-native-webview 14, the version Expo SDK 58 ships. react-native-webview 14.0.1 declares `WebView<P = undefined>`, which makes the bare `WebView` type reject every prop. `@crossmint/client-sdk-rn-window` now exports `WebViewInstance` (`WebView<object>`) and uses it for `RNWebView` and `WebViewParent` refs. It also works with react-native-webview 13.
- a75f22a: Document Xcode 27 / iOS 27 support. Apps built with the iOS 27 SDK must use the UIKit scene lifecycle, which Expo SDK 58 generates on `npx expo prebuild`. The SDK's native module and config plugin need no change.
- Updated dependencies [0be2c42]
- Updated dependencies [7401d02]
- Updated dependencies [25e5591]
- Updated dependencies [5307672]
- Updated dependencies [3e22f20]
  - @crossmint/client-sdk-base@4.6.0
  - @crossmint/wallets-sdk@1.20.5
  - @crossmint/client-sdk-rn-window@0.4.0
  - @crossmint/client-sdk-auth@1.3.30
  - @crossmint/client-sdk-react-base@2.4.5
  - @crossmint/common-sdk-auth@1.1.28

## 1.9.3

### Patch Changes

- b1bc81a: Log the signer page load state when the WebView handshake fails. The provider now tracks the signer page load (`not-started`, `loading`, `loaded` or `failed`) from `onLoadStart`, `onLoad`, `onError` and `onHttpError`. It sends `onLoadStart`, `onError` and `onHttpError` to the SDK logs, and it adds `pageLoadState` to the handshake retry, handshake error, `onLoadEnd` and frame reset timeout logs and to the handshake error console message. Reload and retry behavior does not change.
- Updated dependencies [0ee57ff]
- Updated dependencies [0ee57ff]
- Updated dependencies [8441595]
- Updated dependencies [3b7b27b]
  - @crossmint/common-sdk-base@0.13.0
  - @crossmint/wallets-sdk@1.20.4
  - @crossmint/client-sdk-base@4.5.0
  - @crossmint/client-sdk-auth@1.3.29
  - @crossmint/client-sdk-react-base@2.4.4
  - @crossmint/common-sdk-auth@1.1.27

## 1.9.2

### Patch Changes

- Updated dependencies [6dc366a]
  - @crossmint/common-sdk-auth@1.1.26
  - @crossmint/client-sdk-auth@1.3.28
  - @crossmint/client-sdk-react-base@2.4.3
  - @crossmint/wallets-sdk@1.20.3

## 1.9.1

### Patch Changes

- Updated dependencies [773ce20]
- Updated dependencies [2ed2e02]
  - @crossmint/common-sdk-base@0.12.5
  - @crossmint/wallets-sdk@1.20.2
  - @crossmint/client-sdk-base@4.4.0
  - @crossmint/client-sdk-auth@1.3.27
  - @crossmint/client-sdk-react-base@2.4.2
  - @crossmint/common-sdk-auth@1.1.25

## 1.9.0

### Minor Changes

- 4ab8408: `CrossmintIdentityVerification` supports the Crossmint verification flow and takes an `appearance` prop.

  - `IdentityVerificationCredentials` now also has the session shape `{ verificationId, clientSecret, deviceSessionKey? }`, which an order carries when it uses the Crossmint verification flow. Pass the credentials through as they come. TypeScript code that reads `credentials.inquiryId` must first check for `"provider" in credentials`.
  - New `appearance` prop: embedded checkout's appearance object. The flow reads light or dark from `variables.colors.backgroundPrimary`.
  - Keep the component mounted until `onComplete` or `onCancel`. The order leaves `requires-kyc`, and `useIdentityVerificationCredentials` returns undefined, before the flow shows its result. Handle `onCancel`: the Done button on blocked screens sends it.
  - `@crossmint/client-sdk-react-ui` now exports `CrossmintIdentityVerificationProps`, `IdentityVerificationAppearance`, `IdentityVerificationCredentials`, `IdentityVerificationStatus` and `IdentityVerificationError`.

### Patch Changes

- 97d0ea4: The Google Pay config plugin no longer adds its payment queries to the Android manifest a second time when `expo prebuild` runs without `--clean`.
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

## 1.8.0

### Minor Changes

- 2aaeabe: React Native supports passkey signers on every chain. Install `react-native-passkey` (an optional peer dependency) and pass `passkeys={{ rpId, passkey: Passkey }}` to `CrossmintWalletProvider`: passkeys are then created and used through the platform passkey APIs. The wallets SDK takes a `passkeyProvider` wallet option for environments without the browser WebAuthn API, and passes the credential id to `onSignWithPasskey`.

### Patch Changes

- Updated dependencies [dc31134]
- Updated dependencies [2aaeabe]
  - @crossmint/client-sdk-react-base@2.4.0
  - @crossmint/wallets-sdk@1.20.0

## 1.7.2

### Patch Changes

- Updated dependencies [bc9f0b4]
- Updated dependencies [e7905a8]
- Updated dependencies [d68d665]
- Updated dependencies [f17f8bc]
  - @crossmint/common-sdk-base@0.12.3
  - @crossmint/client-sdk-base@4.2.0
  - @crossmint/wallets-sdk@1.19.0
  - @crossmint/client-sdk-auth@1.3.25
  - @crossmint/client-sdk-react-base@2.3.2
  - @crossmint/common-sdk-auth@1.1.23
  - @crossmint/client-sdk-rn-window@0.3.19

## 1.7.1

### Patch Changes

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

## 1.7.0

### Minor Changes

- 1c54809: Add `recoveryMethods` to wallet creation. It takes a list of recovery methods, each able to authorize on its own. Only Solana and Stellar accept more than one entry.

  `recovery` is deprecated in favour of `recoveryMethods`. It still works: a single method or a list is treated exactly like `recoveryMethods`, and the list form logs a deprecation warning. Pass either `recovery` or `recoveryMethods`, not both.

  Migration: `recovery: a` → `recoveryMethods: [a]`, and `recovery: [a, b]` → `recoveryMethods: [a, b]`.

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

## 1.6.4

### Patch Changes

- Updated dependencies [0db7d3f]
  - @crossmint/common-sdk-base@0.12.0
  - @crossmint/wallets-sdk@1.16.0
  - @crossmint/client-sdk-auth@1.3.22
  - @crossmint/client-sdk-base@3.0.1
  - @crossmint/client-sdk-react-base@2.2.8
  - @crossmint/common-sdk-auth@1.1.20

## 1.6.3

### Patch Changes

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

## 1.6.2

### Patch Changes

- 0003592: Handle `createOnLogin.recovery` given as a list of recovery signers: email population, external-wallet readiness, and passkey/webview detection now inspect every entry.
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

## 1.6.1

### Patch Changes

- Updated dependencies [4db65cd]
- Updated dependencies [85bc2d9]
  - @crossmint/wallets-sdk@1.13.0
  - @crossmint/client-sdk-react-base@2.2.5

## 1.6.0

### Minor Changes

- a8b6b60: `identityVerificationHandling` is now accepted by React Native embedded checkout, not web only. Setting it to `"external"` stops checkout from rendering the identity verification step, so you can render `CrossmintIdentityVerification` in your own screen using `getIdentityVerificationCredentials(order)`.
- a8b6b60: Added `CrossmintIdentityVerification` to the React Native SDK. It renders Crossmint's hosted identity verification step in a WebView from an order's `payment.preparation.kyc` credentials, and reports `onReady`, `onComplete`, `onCancel` and `onError`.
- a8b6b60: Added a `useIdentityVerificationCredentials` hook, so a merchant taking the identity verification step over with `identityVerificationHandling="external"` reads the credentials in one line instead of plumbing the order through `getIdentityVerificationCredentials`. The plain function stays exported for orders that do not come from checkout context.

### Patch Changes

- 13584ba: The signer OTP field now submits from the keyboard's done key.

  `BaseCodeInput` only accepted the code via the Submit button, which sits below the field and therefore behind the keyboard the field just opened. Entering a code meant dismissing the keyboard first — and dismissing it reflows the dialog, moving the button that was the only way to continue.

  `returnKeyType="done"` with `onSubmitEditing` submits in place, from where the user already is. The Submit button is unchanged.

- Updated dependencies [cfa9710]
- Updated dependencies [3528a4e]
- Updated dependencies [a8b6b60]
- Updated dependencies [de7771e]
  - @crossmint/client-sdk-base@2.8.0
  - @crossmint/wallets-sdk@1.12.1
  - @crossmint/client-sdk-react-base@2.2.4
  - @crossmint/client-sdk-auth@1.3.19
  - @crossmint/common-sdk-auth@1.1.17
  - @crossmint/client-sdk-rn-window@0.3.18

## 1.5.2

### Patch Changes

- Updated dependencies [74f6176]
- Updated dependencies [08b4f7b]
  - @crossmint/client-sdk-base@2.7.0
  - @crossmint/client-signers@0.3.0
  - @crossmint/wallets-sdk@1.12.0
  - @crossmint/client-sdk-auth@1.3.18
  - @crossmint/client-sdk-react-base@2.2.3
  - @crossmint/common-sdk-auth@1.1.16

## 1.5.1

### Patch Changes

- 305a238: Bumped the pinned `CrossmintDeviceSigner` native module to 1.1.3, which fixes `getKey`/`hasKey` to correctly report a Secure Enclave key as unusable when it's present but broken, and fixes a stale signer locator being submitted on device signer approvals.
- 91eb56f: Fixed device signer native errors reaching JS as "undefined reason" instead of the actual failure message, by overriding `reason` on the thrown Expo `Exception` instead of relying on `description`.
- Updated dependencies [4028c8b]
- Updated dependencies [0fe195e]
- Updated dependencies [305a238]
  - @crossmint/client-sdk-base@2.6.0
  - @crossmint/wallets-sdk@1.11.0
  - @crossmint/client-sdk-auth@1.3.17
  - @crossmint/client-sdk-react-base@2.2.2
  - @crossmint/common-sdk-auth@1.1.15

## 1.5.0

### Minor Changes

- d121b09: Surface the device signer error code and underlying reason from the native module, so a failed sign is diagnosable from its logs instead of a generic `SignMessageFailed`.

  `DeviceSignerModule.signMessage` now throws the Expo exception with the SDK error code passed explicitly through `code:` (Expo otherwise derives the code from the exception name, which garbles an `UPPER_SNAKE` value like `DEVICE_SIGNER_SIGNING_FAILED`), and with the underlying error in the message. Also bumps the `CrossmintDeviceSigner` pod to `~> 1.1.2`, which carries that underlying detail.

## 1.4.4

### Patch Changes

- 97f0eb0: Fix signer OTP dialog hiding the Submit/Re-send buttons behind the on-screen keyboard on mobile. The email and phone signer dialogs now wrap their content in a `KeyboardAvoidingView`, and the shared code-entry view is scrollable, so the OTP input and actions stay reachable when the keyboard is open.

## 1.4.3

### Patch Changes

- Updated dependencies [df216a8]
  - @crossmint/wallets-sdk@1.10.0
  - @crossmint/client-sdk-react-base@2.2.1

## 1.4.2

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

## 1.4.1

### Patch Changes

- a92a335: Add JSDoc descriptions to React Native auth provider, hook, and prop types for SDK reference docs
- Updated dependencies [2f788d0]
- Updated dependencies [a92a335]
- Updated dependencies [a92a335]
  - @crossmint/wallets-sdk@1.8.0
  - @crossmint/client-sdk-react-base@2.1.1

## 1.4.0

### Minor Changes

- b993632: Fix Android device signer key lookup failures on low-end devices by injecting the React context directly into `KeystoreKeyStorage` instead of relying on a `ContentProvider` to set it via a static singleton.

  The `DeviceSignerModule` now passes `appContext.reactContext` to `DeviceSignerStorageFactory.create(context)`, bypassing the `DeviceSignerContextHolder` initialization race that caused `SharedPreferences` to be permanently unavailable on some devices.

  Requires `com.crossmint:sdk-device-signer` >= 0.0.16 (with the `create(context)` factory overload).

- faa97e3: Fix iOS build failure under Swift 6 strict concurrency (Expo SDK 56+).

  The native `DeviceSignerModule` called an instance helper (`self.defaultStorage()`) inside Expo's `AsyncFunction` closures. Those closures are `@Sendable` in newer `ExpoModulesCore`, and `DeviceSignerModule` (an `ExpoModulesCore.Module` subclass) is not `Sendable`, so capturing `self` is an error under the Swift 6 language mode that newer Xcode toolchains enforce.

  The storage-selection helper is now a `static` method, so the closures no longer capture `self`. Behavior is unchanged — it reads only compile-time (`targetEnvironment`) and global (`SecureEnclave.isAvailable`) state.

## 1.3.0

### Minor Changes

- 2dbcdee: On iOS the non-custodial signer stops relying on the signer webview's storage, which isn't reliable across launches and could drop the signer and break signing. The frame now uses non-persistent storage with in-memory key storage, and reloads to re-onboard with a fresh OTP before each signature. Android keeps its existing persistent behavior.

  It also recovers the OTP flow when the frame reloads mid-onboarding: the signer detects the reload, requests a fresh code, and keeps the prompt open so the user can enter the new one.

### Patch Changes

- Updated dependencies [02b275e]
- Updated dependencies [2dbcdee]
  - @crossmint/client-sdk-base@2.5.0
  - @crossmint/wallets-sdk@1.7.0
  - @crossmint/client-sdk-react-base@2.1.0
  - @crossmint/client-sdk-auth@1.3.15
  - @crossmint/common-sdk-auth@1.1.13
  - @crossmint/client-sdk-rn-window@0.3.17

## 1.2.13

### Patch Changes

- Updated dependencies [890d49a]
  - @crossmint/wallets-sdk@1.6.2
  - @crossmint/client-sdk-react-base@2.0.31

## 1.2.12

### Patch Changes

- 696adbe: Add checkout product to SDK reference docs generation pipeline
- cfa3985: Fix device signers failing with `keyNotFound` after restoring a wallet onto a new phone. `hasKey` now checks the live keychain instead of a backup-eligible record, so a key that did not transfer to the new device is detected as missing and the device re-registers a fresh signer.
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

## 1.2.11

### Patch Changes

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

## 1.2.10

### Patch Changes

- Updated dependencies [b9f006e]
- Updated dependencies [2b8bee9]
- Updated dependencies [cd7e5f6]
  - @crossmint/wallets-sdk@1.5.2
  - @crossmint/client-sdk-react-base@2.0.28

## 1.2.9

### Patch Changes

- Updated dependencies [8bb6235]
  - @crossmint/wallets-sdk@1.5.1
  - @crossmint/client-sdk-react-base@2.0.27

## 1.2.8

### Patch Changes

- Updated dependencies [a4576bb]
- Updated dependencies [4be967b]
  - @crossmint/wallets-sdk@1.5.0
  - @crossmint/client-sdk-base@2.4.1
  - @crossmint/client-sdk-react-base@2.0.26
  - @crossmint/client-sdk-auth@1.3.13
  - @crossmint/common-sdk-auth@1.1.11

## 1.2.7

### Patch Changes

- Updated dependencies [c91d01f]
  - @crossmint/wallets-sdk@1.4.1
  - @crossmint/client-sdk-react-base@2.0.25

## 1.2.6

### Patch Changes

- b9dc320: Fix iOS WKWebView JS throttling caused by zero-area clipping. Replace `overflow: hidden` + `width: 0, height: 0` wrapper with `opacity: 0` + `pointerEvents: none` so the WebView backing layer stays composited and iOS does not deprioritize the WebContent process.
- Updated dependencies [c9652c2]
  - @crossmint/wallets-sdk@1.4.0
  - @crossmint/client-sdk-react-base@2.0.24

## 1.2.5

### Patch Changes

- Updated dependencies [4190d12]
  - @crossmint/wallets-sdk@1.3.0
  - @crossmint/client-sdk-react-base@2.0.23

## 1.2.4

### Patch Changes

- 76a1c7f: fix: retry handshake on timeout with WebView reload instead of silently failing
- Updated dependencies [37d0cce]
- Updated dependencies [53ff96c]
  - @crossmint/client-sdk-base@2.4.0
  - @crossmint/wallets-sdk@1.2.0
  - @crossmint/client-sdk-auth@1.3.12
  - @crossmint/client-sdk-react-base@2.0.22
  - @crossmint/common-sdk-auth@1.1.10

## 1.2.3

### Patch Changes

- Updated dependencies [dd7bc0c]
- Updated dependencies [7b19253]
  - @crossmint/common-sdk-base@0.10.1
  - @crossmint/wallets-sdk@1.1.2
  - @crossmint/client-sdk-auth@1.3.11
  - @crossmint/client-sdk-base@2.3.5
  - @crossmint/client-sdk-react-base@2.0.21
  - @crossmint/common-sdk-auth@1.1.9

## 1.2.2

### Patch Changes

- Updated dependencies [bf428e7]
- Updated dependencies [ca9e4b4]
  - @crossmint/wallets-sdk@1.1.1
  - @crossmint/client-sdk-react-base@2.0.20

## 1.2.1

### Patch Changes

- 6992883: Auto-derive React/RN SDK reference docs from JSDoc; removes ~390 LOC of hand-maintained MANUAL_RETURNS blocks.
- Updated dependencies [6992883]
  - @crossmint/client-sdk-react-base@2.0.19

## 1.2.0

### Minor Changes

- 709cbd4: Add key export event reporting: new `onExport` callback prop on `ExportPrivateKeyButton` (React and React Native), `event:key-exported` outbound event schema, and listener wiring in NCS signer.

### Patch Changes

- Updated dependencies [709cbd4]
  - @crossmint/wallets-sdk@1.1.0
  - @crossmint/client-signers@0.2.0
  - @crossmint/client-sdk-react-base@2.0.18

## 1.1.14

### Patch Changes

- Updated dependencies [41547a3]
- Updated dependencies [858470a]
  - @crossmint/wallets-sdk@1.0.15
  - @crossmint/client-sdk-base@2.3.4
  - @crossmint/client-sdk-react-base@2.0.17
  - @crossmint/client-sdk-rn-window@0.3.16
  - @crossmint/client-sdk-auth@1.3.10
  - @crossmint/common-sdk-auth@1.1.8

## 1.1.13

### Patch Changes

- Updated dependencies [f2254b8]
  - @crossmint/wallets-sdk@1.0.14
  - @crossmint/client-sdk-react-base@2.0.16

## 1.1.12

### Patch Changes

- Updated dependencies [66afdd1]
  - @crossmint/client-sdk-base@2.3.3
  - @crossmint/client-sdk-auth@1.3.9
  - @crossmint/client-sdk-react-base@2.0.15
  - @crossmint/common-sdk-auth@1.1.7
  - @crossmint/wallets-sdk@1.0.13

## 1.1.11

### Patch Changes

- Updated dependencies [28a7957]
- Updated dependencies [c5de4b9]
  - @crossmint/wallets-sdk@1.0.12
  - @crossmint/client-sdk-base@2.3.2
  - @crossmint/client-sdk-react-base@2.0.14
  - @crossmint/client-sdk-auth@1.3.8
  - @crossmint/common-sdk-auth@1.1.6

## 1.1.10

### Patch Changes

- Updated dependencies [79d0e8f]
  - @crossmint/client-sdk-base@2.3.1
  - @crossmint/client-sdk-auth@1.3.7
  - @crossmint/client-sdk-react-base@2.0.13
  - @crossmint/common-sdk-auth@1.1.5
  - @crossmint/wallets-sdk@1.0.11

## 1.1.9

### Patch Changes

- Updated dependencies [e03e7b1]
- Updated dependencies [560fbf0]
- Updated dependencies [0792f9e]
  - @crossmint/wallets-sdk@1.0.10
  - @crossmint/client-sdk-react-base@2.0.12

## 1.1.8

### Patch Changes

- Updated dependencies [11f2089]
- Updated dependencies [60f31bd]
- Updated dependencies [b9225cf]
  - @crossmint/client-sdk-base@2.3.0
  - @crossmint/wallets-sdk@1.0.9
  - @crossmint/client-sdk-auth@1.3.6
  - @crossmint/client-sdk-react-base@2.0.11
  - @crossmint/common-sdk-auth@1.1.4

## 1.1.7

### Patch Changes

- Updated dependencies [0535c3a]
- Updated dependencies [612d768]
  - @crossmint/client-sdk-auth@1.3.5
  - @crossmint/wallets-sdk@1.0.8
  - @crossmint/client-sdk-react-base@2.0.10

## 1.1.6

### Patch Changes

- Updated dependencies [3a91c39]
  - @crossmint/client-sdk-auth@1.3.4
  - @crossmint/client-sdk-react-base@2.0.9

## 1.1.5

### Patch Changes

- Updated dependencies [448d797]
  - @crossmint/client-sdk-react-base@2.0.8

## 1.1.4

### Patch Changes

- @crossmint/wallets-sdk@1.0.7
- @crossmint/client-sdk-react-base@2.0.7

## 1.1.3

### Patch Changes

- fc14bbf: Include README.md in published npm packages

  The `files` field in package.json was missing `README.md`, which prevented READMEs from appearing on npm package pages.

- 6e15b46: fix: enable WebView scrolling for keyboard visibility in embedded checkout (PAY-11522)

  - Changed `scrollEnabled` from `false` to `true` on the embedded checkout WebView to allow scrolling when the keyboard opens
  - Removed `overflow: "hidden"` from the WebView inline style

- Updated dependencies [8743da2]
- Updated dependencies [fc14bbf]
- Updated dependencies [cf42378]
  - @crossmint/wallets-sdk@1.0.6
  - @crossmint/client-sdk-auth@1.3.3
  - @crossmint/common-sdk-auth@1.1.3
  - @crossmint/client-sdk-react-base@2.0.6

## 1.1.2

### Patch Changes

- Updated dependencies [36169eb]
- Updated dependencies [ab768c6]
  - @crossmint/wallets-sdk@1.0.5
  - @crossmint/client-sdk-react-base@2.0.5

## 1.1.1

### Patch Changes

- 313119a: Expose appId as an optional prop on CrossmintProvider for bare React Native projects where expo-constants is unavailable
- bc659b5: Fix React Native passkey signer error message to suggest supported alternatives ('device', 'external-wallet') instead of unsupported ones ('email', 'phone')

## 1.1.0

### Minor Changes

- 4bbbe63: feat: support Expo Go with software-backed device signer fallback

  Added `SoftwareDeviceSignerKeyStorage` — a pure JavaScript implementation of `DeviceSignerKeyStorage` that uses `@noble/curves` for P-256 key operations and `expo-secure-store` for encrypted key persistence. This allows the SDK to run in Expo Go where the native `CrossmintDeviceSigner` module is not available.

  Added `createDeviceSignerKeyStorage()` factory function that auto-detects whether the native module is available and returns the appropriate implementation (native hardware-backed in dev builds, software fallback in Expo Go).

  Improved error message in `NativeDeviceSignerKeyStorage` when the native module is unavailable.

### Patch Changes

- Updated dependencies [76099c7]
  - @crossmint/client-sdk-base@2.2.0
  - @crossmint/client-sdk-auth@1.3.2
  - @crossmint/client-sdk-react-base@2.0.4
  - @crossmint/common-sdk-auth@1.1.2
  - @crossmint/wallets-sdk@1.0.4

## 1.0.4

### Patch Changes

- Updated dependencies [2a63ea6]
  - @crossmint/client-sdk-base@2.1.0
  - @crossmint/client-sdk-auth@1.3.1
  - @crossmint/client-sdk-react-base@2.0.3
  - @crossmint/common-sdk-auth@1.1.1
  - @crossmint/wallets-sdk@1.0.3

## 1.0.3

### Patch Changes

- 258c005: Moved expo-device-signer from separate module to a module within client-sdk-react-native-ui

## 1.0.2

### Patch Changes

- Updated dependencies [e2dbee9]
  - @crossmint/wallets-sdk@1.0.2
  - @crossmint/expo-device-signer@0.1.2
  - @crossmint/client-sdk-react-base@2.0.2

## 1.0.1

### Patch Changes

- Updated dependencies [b701730]
  - @crossmint/wallets-sdk@1.0.1
  - @crossmint/expo-device-signer@0.1.1
  - @crossmint/client-sdk-react-base@2.0.1

## 1.0.0

### Major Changes

- 02ac7bc: BREAKING CHANGE: Remove owner parameter from client-side getOrCreateWallet calls

  The `owner` field can no longer be specified in client-side `getOrCreateWallet` calls. Owner is now determined from JWT authentication.

  Migration: Remove the `owner` parameter from any client-side wallet creation calls. The owner is automatically determined from the authenticated user's JWT token.

- 02ac7bc: Remove `useAuth` hook alias in favor of `useCrossmintAuth`

  BREAKING CHANGE: The `useAuth` export has been removed from all packages. Use `useCrossmintAuth` instead, which provides the same functionality.

  - `useAuth()` -> `useCrossmintAuth()`

### Minor Changes

- 02ac7bc: Remove deprecated customAuth (experimental_customAuth, experimental_setCustomAuth, CustomAuth type) from the SDK. All authentication now uses the setJwt/crossmint.jwt pattern instead.
- 02ac7bc: feat: unify OTP signer API with useWalletOtpSigner hook and showOtpSignerPrompt prop

  - Replace `headlessSigningFlow` with `showOtpSignerPrompt` (defaults to `true`) for consistent opt-in/opt-out of built-in OTP UI across both react-ui and react-native
  - Rename `emailSignerState` to `otpSignerState` in the wallet context to reflect support for both email and phone OTP signers
  - Rename `sendEmailWithOtp` to `sendOtp` across the SDK to unify email and phone OTP signer APIs
  - Add new `useWalletOtpSigner` hook in react-base, exported from both react-ui and react-native-ui
  - Deprecate `useWalletEmailSigner` in react-native in favor of `useWalletOtpSigner`

### Patch Changes

- 02ac7bc: Disallow passkey signers in React Native. Passkeys are not supported in React Native and will now throw a clear error when used as recovery signers, delegated signers, or via createPasskeySigner.
- 02ac7bc: Fixes modal icons for otp flow
- 02ac7bc: Split getOrCreateWallet into separate getWallet and createWallet methods, both working client and server side. Make signer optional for read-only wallets. Add device signer resolution logic in getWallet. Add createDeviceSigner helper function. Support device signers with pre-existing locators.
- 02ac7bc: Statically loading @crossmint/expo-device-signer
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
  - @crossmint/expo-device-signer@0.1.0
  - @crossmint/client-sdk-auth@1.3.0
  - @crossmint/common-sdk-auth@1.1.0
  - @crossmint/client-sdk-base@2.0.3

## 1.0.0-beta.6

### Patch Changes

- 6fbf135: Disallow passkey signers in React Native. Passkeys are not supported in React Native and will now throw a clear error when used as recovery signers, delegated signers, or via createPasskeySigner.
- 8c02d3d: Fixes modal icons for otp flow
- Updated dependencies [003e632]
- Updated dependencies [f5517fc]
- Updated dependencies [e38e91b]
- Updated dependencies [bac3bd4]
  - @crossmint/wallets-sdk@1.0.0-beta.6
  - @crossmint/expo-device-signer@0.1.0-beta.4
  - @crossmint/client-sdk-react-base@2.0.0-beta.6

## 1.0.0-beta.5

### Patch Changes

- 884952e: Statically loading @crossmint/expo-device-signer
- Updated dependencies [2d92c5a]
- Updated dependencies [512015a]
- Updated dependencies [258779d]
- Updated dependencies [855a34c]
- Updated dependencies [05f3feb]
  - @crossmint/wallets-sdk@1.0.0-beta.5
  - @crossmint/client-sdk-react-base@2.0.0-beta.5
  - @crossmint/expo-device-signer@0.1.0-beta.3

## 1.0.0-beta.4

### Patch Changes

- Updated dependencies [72a6c13]
- Updated dependencies [7f45e33]
  - @crossmint/wallets-sdk@1.0.0-beta.4
  - @crossmint/expo-device-signer@0.1.0-beta.2
  - @crossmint/client-sdk-react-base@2.0.0-beta.4

## 1.0.0-beta.3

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
  - @crossmint/expo-device-signer@0.1.0-beta.1
  - @crossmint/client-sdk-react-base@2.0.0-beta.3
  - @crossmint/client-sdk-auth@1.3.0-beta.1
  - @crossmint/client-sdk-base@2.0.3-beta.1
  - @crossmint/common-sdk-auth@1.1.0-beta.1

## 1.0.0-beta.2

### Patch Changes

- Updated dependencies [d09537e]
- Updated dependencies [534e27d]
  - @crossmint/wallets-sdk@1.0.0-beta.2
  - @crossmint/expo-device-signer@0.0.2-beta.0
  - @crossmint/client-sdk-react-base@2.0.0-beta.2

## 1.0.0-beta.1

### Patch Changes

- Updated dependencies [e60df98]
  - @crossmint/wallets-sdk@1.0.0-beta.1
  - @crossmint/client-sdk-react-base@2.0.0-beta.1

## 1.0.0-beta.0

### Major Changes

- ede1aac: BREAKING CHANGE: Remove owner parameter from client-side getOrCreateWallet calls

  The `owner` field can no longer be specified in client-side `getOrCreateWallet` calls. Owner is now determined from JWT authentication.

  Migration: Remove the `owner` parameter from any client-side wallet creation calls. The owner is automatically determined from the authenticated user's JWT token.

- 34a052b: Remove `useAuth` hook alias in favor of `useCrossmintAuth`

  BREAKING CHANGE: The `useAuth` export has been removed from all packages. Use `useCrossmintAuth` instead, which provides the same functionality.

  - `useAuth()` -> `useCrossmintAuth()`

### Minor Changes

- 9b9f9db: Remove deprecated customAuth (experimental_customAuth, experimental_setCustomAuth, CustomAuth type) from the SDK. All authentication now uses the setJwt/crossmint.jwt pattern instead.
- 74a05a1: feat: unify OTP signer API with useWalletOtpSigner hook

  - Rename `sendEmailWithOtp` to `sendOtp` across the SDK to unify email and phone OTP signer APIs
  - Add new `useWalletOtpSigner` hook in react-base, exported from both react-ui and react-native-ui
  - Deprecate `useWalletEmailSigner` in react-native in favor of `useWalletOtpSigner`

### Patch Changes

- 5e1e86e: Split getOrCreateWallet into separate getWallet and createWallet methods, both working client and server side. Make signer optional for read-only wallets. Add device signer resolution logic in getWallet. Add createDeviceSigner helper function. Support device signers with pre-existing locators.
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

## 0.13.26

### Patch Changes

- Updated dependencies [402001f]
- Updated dependencies [e912d18]
  - @crossmint/client-sdk-base@2.1.0
  - @crossmint/wallets-sdk@0.21.0
  - @crossmint/client-sdk-auth@1.2.51
  - @crossmint/client-sdk-react-base@1.0.7
  - @crossmint/common-sdk-auth@1.0.73

## 0.13.25

### Patch Changes

- Updated dependencies [11ab4f6]
  - @crossmint/client-sdk-react-base@1.0.6

## 0.13.24

### Patch Changes

- d7fc092: Start handshake eagerly on WebView init instead of waiting for onLoadEnd/frame-ready. On low-end Android devices, onLoadEnd fires 15-23s after the child JS starts, causing the child's 10s handshake timeout to expire before the parent begins polling. By starting immediately, the parent's handshakeRequest is already flowing when the child calls handshakeWithParent(). Also adds comprehensive diagnostic logging (generation counter, duration, platform, trigger source) to all handshake lifecycle events for DataDog visibility.

## 0.13.23

### Patch Changes

- ec44b25: Fix handshake timeout race condition on low-end Android devices by triggering handshake on frame-ready signal instead of onLoadEnd. Add dead WebView recovery with handshake state reset. Throw structured ApiClientError on 5xx responses instead of crashing on HTML error pages.
- Updated dependencies [d5ce427]
- Updated dependencies [ec44b25]
  - @crossmint/client-sdk-auth@1.2.50
  - @crossmint/common-sdk-auth@1.0.72
  - @crossmint/client-sdk-react-base@1.0.5
  - @crossmint/common-sdk-base@0.9.20
  - @crossmint/wallets-sdk@0.20.2
  - @crossmint/client-sdk-base@2.0.2

## 0.13.22

### Patch Changes

- Updated dependencies [803e351]
  - @crossmint/common-sdk-base@0.9.19
  - @crossmint/wallets-sdk@0.20.1
  - @crossmint/client-sdk-auth@1.2.49
  - @crossmint/client-sdk-base@2.0.1
  - @crossmint/client-sdk-react-base@1.0.4
  - @crossmint/common-sdk-auth@1.0.71

## 0.13.21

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

## 0.13.20

### Patch Changes

- cca42de: Add JSDoc comments and export interfaces for reference docs generation

## 0.13.19

### Patch Changes

- aee66d6: Expose `StellarWallet` from `@crossmint/wallets-sdk`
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
  - @crossmint/client-sdk-rn-window@0.3.15
  - @crossmint/common-sdk-base@0.9.17
  - @crossmint/client-sdk-base@1.7.14
  - @crossmint/client-sdk-auth@1.2.47
  - @crossmint/common-sdk-auth@1.0.69

## 0.13.18

### Patch Changes

- 4eb0dc6: Add configurable consoleLogLevel prop to CrossmintProvider for filtering console output while maintaining full Datadog logging
- Updated dependencies [4eb0dc6]
  - @crossmint/client-sdk-react-base@1.0.1
  - @crossmint/common-sdk-base@0.9.16
  - @crossmint/client-sdk-auth@1.2.46
  - @crossmint/client-sdk-base@1.7.13
  - @crossmint/common-sdk-auth@1.0.68
  - @crossmint/wallets-sdk@0.18.15

## 0.13.17

### Patch Changes

- 38b9087: Fix issue where email signer was not found when creating wallet without createOnLogin

  client-sdk-react-base entry point should be now `CrossmintWalletBaseProvider` instead of `CrossmintWalletUIBaseProvider`

- Updated dependencies [38b9087]
- Updated dependencies [38b9087]
  - @crossmint/client-sdk-react-base@1.0.0
  - @crossmint/wallets-sdk@0.18.14

## 0.13.16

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

## 0.13.15

### Patch Changes

- 0f31420: Add lodash.clonedeep and lodash.isequal as direct dependencies to fix pnpm strict dependency resolution issues on fresh installs

## 0.13.14

### Patch Changes

- e8e63c0: Use datadog logger through http request instead of specific platform library
- Updated dependencies [e8e63c0]
  - @crossmint/client-sdk-react-base@0.7.14
  - @crossmint/common-sdk-base@0.9.14
  - @crossmint/wallets-sdk@0.18.12
  - @crossmint/client-sdk-auth@1.2.44
  - @crossmint/client-sdk-base@1.7.11
  - @crossmint/common-sdk-auth@1.0.66

## 0.13.13

### Patch Changes

- Updated dependencies [74009b1]
  - @crossmint/client-sdk-base@1.7.10
  - @crossmint/client-sdk-react-base@0.7.13
  - @crossmint/client-sdk-rn-window@0.3.14
  - @crossmint/wallets-sdk@0.18.11
  - @crossmint/client-sdk-auth@1.2.43
  - @crossmint/common-sdk-auth@1.0.65

## 0.13.12

### Patch Changes

- 9924b76: Makes DD sdk version flexible to avoid compatibility issues

## 0.13.11

### Patch Changes

- d5ddafa: Makes DD sdk version flexible to avoid compatibility issues

## 0.13.10

### Patch Changes

- aaad402: feat: push RN WebView console logs to Datadog logger

  Captures console logs from the WebView iframe and forwards them to the Datadog logger for debugging purposes. This enables better observability of WebView behavior in production React Native apps.

## 0.13.9

### Patch Changes

- Updated dependencies [19f61d9]
- Updated dependencies [fbedd6e]
  - @crossmint/client-sdk-react-base@0.7.12
  - @crossmint/client-sdk-rn-window@0.3.13

## 0.13.8

### Patch Changes

- Updated dependencies [a4dee5e]
  - @crossmint/common-sdk-base@0.9.13
  - @crossmint/wallets-sdk@0.18.10
  - @crossmint/client-sdk-auth@1.2.42
  - @crossmint/client-sdk-base@1.7.9
  - @crossmint/client-sdk-react-base@0.7.11
  - @crossmint/common-sdk-auth@1.0.64

## 0.13.7

### Patch Changes

- Updated dependencies [b6e4d15]
  - @crossmint/common-sdk-base@0.9.12
  - @crossmint/wallets-sdk@0.18.9
  - @crossmint/client-sdk-auth@1.2.41
  - @crossmint/client-sdk-base@1.7.8
  - @crossmint/client-sdk-react-base@0.7.10
  - @crossmint/common-sdk-auth@1.0.63

## 0.13.6

### Patch Changes

- affbfc7: Reset handshake retry time
- Updated dependencies [affbfc7]
- Updated dependencies [be241bd]
  - @crossmint/wallets-sdk@0.18.8
  - @crossmint/common-sdk-base@0.9.11
  - @crossmint/client-sdk-react-base@0.7.9
  - @crossmint/client-sdk-auth@1.2.40
  - @crossmint/client-sdk-base@1.7.7
  - @crossmint/common-sdk-auth@1.0.62

## 0.13.5

### Patch Changes

- a07545f: Modify handshake options for react native
- Updated dependencies [a5f64e2]
  - @crossmint/wallets-sdk@0.18.7
  - @crossmint/client-sdk-react-base@0.7.8

## 0.13.4

### Patch Changes

- e973bc2: Added SDK Datadog Logger
- 25ad566: Updates dependencies
- Updated dependencies [e973bc2]
- Updated dependencies [25ad566]
  - @crossmint/client-sdk-react-base@0.7.7
  - @crossmint/common-sdk-base@0.9.10
  - @crossmint/wallets-sdk@0.18.6
  - @crossmint/client-sdk-rn-window@0.3.12
  - @crossmint/client-signers@0.1.2
  - @crossmint/client-sdk-auth@1.2.39
  - @crossmint/client-sdk-base@1.7.6
  - @crossmint/common-sdk-auth@1.0.61

## 0.13.3

### Patch Changes

- 978420c: Updates React to patched version
- Updated dependencies [978420c]
- Updated dependencies [de77241]
  - @crossmint/client-sdk-auth@1.2.38
  - @crossmint/client-sdk-base@1.7.5
  - @crossmint/client-sdk-react-base@0.7.6
  - @crossmint/client-sdk-rn-window@0.3.11
  - @crossmint/client-signers@0.1.1
  - @crossmint/common-sdk-auth@1.0.60
  - @crossmint/common-sdk-base@0.9.9
  - @crossmint/wallets-sdk@0.18.5

## 0.13.2

### Patch Changes

- Updated dependencies [da7fbb1]
- Updated dependencies [9ece4b2]
  - @crossmint/wallets-sdk@0.18.4
  - @crossmint/client-sdk-react-base@0.7.5

## 0.13.1

### Patch Changes

- Updated dependencies [8315976]
- Updated dependencies [dcbfab4]
  - @crossmint/wallets-sdk@0.18.3
  - @crossmint/client-sdk-base@1.7.4
  - @crossmint/common-sdk-base@0.9.8
  - @crossmint/client-sdk-react-base@0.7.4
  - @crossmint/client-sdk-auth@1.2.37
  - @crossmint/common-sdk-auth@1.0.59

## 0.13.0

### Minor Changes

- cc7ffd4: Added new built-in UI for email and phone signers, can use 'headlessSigningFlow' to disable.

### Patch Changes

- 9386174: Add IndexedDB fatal error recovery with automatic WebView reload and retry. Implements typed error codes (SignerErrorCode.IndexedDbFatal) and opt-in recovery options in WebViewParent for handling fatal IndexedDB errors.
- 9386174: Add IndexedDB error recovery for React Native WebView: automatically detect 'indexeddb-fatal' error responses, reload the WebView, re-establish handshake, and retry the operation once. Also enforce a 15s minimum timeout during recovery to allow sufficient time for WebView reload and handshake completion.
- Updated dependencies [9386174]
- Updated dependencies [cc7ffd4]
- Updated dependencies [25fbcf1]
  - @crossmint/client-sdk-rn-window@0.3.10
  - @crossmint/client-signers@0.1.0
  - @crossmint/client-sdk-react-base@0.7.3
  - @crossmint/wallets-sdk@0.18.2

## 0.12.1

### Patch Changes

- Updated dependencies [2cae54d]
  - @crossmint/client-sdk-base@1.7.3
  - @crossmint/client-sdk-auth@1.2.36
  - @crossmint/client-sdk-react-base@0.7.2
  - @crossmint/common-sdk-auth@1.0.58
  - @crossmint/wallets-sdk@0.18.1

## 0.12.0

### Minor Changes

- 8fc9ed9: Adds ExportPrivateKey component to get the email or phone signer private key

### Patch Changes

- Updated dependencies [8fc9ed9]
- Updated dependencies [28e6fd3]
  - @crossmint/wallets-sdk@0.18.0
  - @crossmint/client-sdk-react-base@0.7.1

## 0.11.13

### Patch Changes

- Updated dependencies [4ab93e0]
  - @crossmint/client-sdk-react-base@0.7.0
  - @crossmint/wallets-sdk@0.17.0

## 0.11.12

### Patch Changes

- 84d2bfd: Adding order creation failed event
- Updated dependencies [fb1cfdb]
- Updated dependencies [84d2bfd]
  - @crossmint/common-sdk-base@0.9.7
  - @crossmint/wallets-sdk@0.16.2
  - @crossmint/client-sdk-base@1.7.2
  - @crossmint/client-sdk-auth@1.2.35
  - @crossmint/client-sdk-react-base@0.6.9
  - @crossmint/common-sdk-auth@1.0.57

## 0.11.11

### Patch Changes

- a2c15a8: Fixed OTP verification error propagation
- Updated dependencies [a2c15a8]
  - @crossmint/wallets-sdk@0.16.1
  - @crossmint/client-sdk-react-base@0.6.8

## 0.11.10

### Patch Changes

- 5d4ecf6: Do not mutate config for createOnLogin prop
- Updated dependencies [5d4ecf6]
  - @crossmint/client-sdk-react-base@0.6.7

## 0.11.9

### Patch Changes

- ff7db5a: Move expo dependencies as peer dependencies for more flexible expo versioning.
- Updated dependencies [615b84b]
- Updated dependencies [7f3f16a]
- Updated dependencies [d09fa2c]
  - @crossmint/wallets-sdk@0.16.0
  - @crossmint/client-sdk-rn-window@0.3.9
  - @crossmint/client-sdk-react-base@0.6.6

## 0.11.8

### Patch Changes

- c03813a: rn: bump webview for google pay
- Updated dependencies [c03813a]
  - @crossmint/client-sdk-rn-window@0.3.8

## 0.11.7

### Patch Changes

- 1080158: Add @solana/web3.js as peer dependency to resolve VersionedTransaction type mismatches. Users with different @solana/web3.js versions will now use the exact SDK version (1.98.1) to ensure type compatibility.
- 78711c2: Optimize WebView loading to only initialize when email or phone signer is used, avoiding unnecessary background polling for passkey and external wallet signers
- Updated dependencies [78711c2]
- Updated dependencies [1080158]
- Updated dependencies [758d224]
  - @crossmint/client-sdk-react-base@0.6.5
  - @crossmint/wallets-sdk@0.15.1
  - @crossmint/common-sdk-base@0.9.6
  - @crossmint/client-sdk-auth@1.2.34
  - @crossmint/client-sdk-base@1.7.1
  - @crossmint/common-sdk-auth@1.0.56

## 0.11.6

### Patch Changes

- a6d69d1: Fix a WebView reload bug in which it would fail to initialize after a reload

## 0.11.5

### Patch Changes

- Updated dependencies [105513c]
  - @crossmint/client-sdk-base@1.7.0
  - @crossmint/client-sdk-auth@1.2.33
  - @crossmint/client-sdk-react-base@0.6.4
  - @crossmint/common-sdk-auth@1.0.55

## 0.11.4

### Patch Changes

- d4f5356: Revert feat(wallets): avoid loading webview until necessary for email/phone signers

## 0.11.3

### Patch Changes

- Updated dependencies [bbc7229]
- Updated dependencies [9812c0c]
  - @crossmint/client-sdk-rn-window@0.3.7
  - @crossmint/wallets-sdk@0.15.0
  - @crossmint/client-sdk-react-base@0.6.3

## 0.11.2

### Patch Changes

- 8179d74: Improve render process by using memoization
- Updated dependencies [8179d74]
  - @crossmint/client-sdk-react-base@0.6.2

## 0.11.1

### Patch Changes

- Updated dependencies [635b217]
  - @crossmint/wallets-sdk@0.14.3
  - @crossmint/client-sdk-react-base@0.6.1

## 0.11.0

### Minor Changes

- fe31db3: Consolidated auth logic into CrossmintAuthBaseProvider and refactored platform packages to extend it.

### Patch Changes

- Updated dependencies [fe31db3]
- Updated dependencies [fe31db3]
- Updated dependencies [1034e0f]
  - @crossmint/client-sdk-react-base@0.6.0
  - @crossmint/client-sdk-auth@1.2.32
  - @crossmint/client-sdk-rn-window@0.3.6
  - @crossmint/wallets-sdk@0.14.2
  - @crossmint/client-sdk-base@1.6.4
  - @crossmint/common-sdk-auth@1.0.54

## 0.10.17

### Patch Changes

- b9fd4ed: Temporary logs
- Updated dependencies [b9fd4ed]
  - @crossmint/client-sdk-rn-window@0.3.5
  - @crossmint/client-sdk-base@1.6.3
  - @crossmint/client-sdk-react-base@0.5.39
  - @crossmint/wallets-sdk@0.14.1
  - @crossmint/client-sdk-auth@1.2.31
  - @crossmint/common-sdk-auth@1.0.53

## 0.10.16

### Patch Changes

- 3ba747f: Remove RN WebView Caching

## 0.10.15

### Patch Changes

- Updated dependencies [c18048b]
  - @crossmint/wallets-sdk@0.14.0
  - @crossmint/client-sdk-react-base@0.5.38

## 0.10.14

### Patch Changes

- Updated dependencies [0b915b2]
  - @crossmint/client-sdk-react-base@0.5.37
  - @crossmint/wallets-sdk@0.13.1

## 0.10.13

### Patch Changes

- Updated dependencies [9a4fa46]
- Updated dependencies [544c9bd]
  - @crossmint/wallets-sdk@0.13.0
  - @crossmint/client-sdk-react-base@0.5.36

## 0.10.12

### Patch Changes

- Updated dependencies [04c5808]
  - @crossmint/common-sdk-base@0.9.5
  - @crossmint/client-sdk-auth@1.2.30
  - @crossmint/client-sdk-base@1.6.2
  - @crossmint/client-sdk-react-base@0.5.35
  - @crossmint/common-sdk-auth@1.0.52
  - @crossmint/wallets-sdk@0.12.5

## 0.10.11

### Patch Changes

- c154c1d: Adding the app scheme to the auth provider
- Updated dependencies [08c2d57]
- Updated dependencies [08c2d57]
- Updated dependencies [08c2d57]
  - @crossmint/wallets-sdk@0.12.4
  - @crossmint/client-sdk-react-base@0.5.34

## 0.10.10

### Patch Changes

- Updated dependencies [7338667]
- Updated dependencies [ecce8c1]
  - @crossmint/client-signers@0.0.20
  - @crossmint/wallets-sdk@0.12.3
  - @crossmint/client-sdk-react-base@0.5.33

## 0.10.9

### Patch Changes

- Updated dependencies [bae4c29]
  - @crossmint/client-sdk-react-base@0.5.32

## 0.10.8

### Patch Changes

- Updated dependencies [d1fa5c0]
  - @crossmint/client-signers@0.0.19
  - @crossmint/client-sdk-react-base@0.5.31
  - @crossmint/wallets-sdk@0.12.2

## 0.10.7

### Patch Changes

- Updated dependencies [f179ab8]
  - @crossmint/wallets-sdk@0.12.1
  - @crossmint/client-sdk-react-base@0.5.30

## 0.10.6

### Patch Changes

- Updated dependencies [96d002e]
  - @crossmint/wallets-sdk@0.12.0
  - @crossmint/client-sdk-react-base@0.5.29

## 0.10.5

### Patch Changes

- Updated dependencies [2be90b6]
- Updated dependencies [3da3b1c]
  - @crossmint/common-sdk-base@0.9.4
  - @crossmint/wallets-sdk@0.11.9
  - @crossmint/client-sdk-auth@1.2.29
  - @crossmint/client-sdk-base@1.6.1
  - @crossmint/client-sdk-react-base@0.5.28
  - @crossmint/common-sdk-auth@1.0.51

## 0.10.4

### Patch Changes

- Updated dependencies [6546b1b]
  - @crossmint/client-sdk-react-base@0.5.27
  - @crossmint/wallets-sdk@0.11.8

## 0.10.3

### Patch Changes

- Updated dependencies [9a1bc3b]
  - @crossmint/wallets-sdk@0.11.7
  - @crossmint/client-sdk-react-base@0.5.26

## 0.10.2

### Patch Changes

- Updated dependencies [40917df]
  - @crossmint/client-sdk-base@1.6.0
  - @crossmint/client-sdk-auth@1.2.28
  - @crossmint/client-sdk-react-base@0.5.25
  - @crossmint/common-sdk-auth@1.0.50

## 0.10.1

### Patch Changes

- f51fb0a: Fix Expo plugin configuration to ensure proper setup in Expo projects.

## 0.10.0

### Minor Changes

- 84d44c9: feat: add Google Pay config plugin for React Native SDK

  - Add withGooglePay Expo config plugin with enableGooglePay option
  - Automatically adds Google Pay meta-data to AndroidManifest.xml when enabled
  - Adds required queries for Google Pay payment intents
  - Includes comprehensive documentation and usage instructions
  - Exports plugin from main React Native SDK package

## 0.9.9

### Patch Changes

- bd70d30: Revers back to needsAuth being a state
- Updated dependencies [bd70d30]
  - @crossmint/wallets-sdk@0.11.6
  - @crossmint/client-sdk-react-base@0.5.24

## 0.9.8

### Patch Changes

- 4728def: Exported Signature type
- Updated dependencies [4728def]
  - @crossmint/wallets-sdk@0.11.5
  - @crossmint/client-sdk-react-base@0.5.23

## 0.9.7

### Patch Changes

- Updated dependencies [6960177]
  - @crossmint/common-sdk-base@0.9.3
  - @crossmint/client-sdk-auth@1.2.27
  - @crossmint/client-sdk-base@1.5.18
  - @crossmint/client-sdk-react-base@0.5.22
  - @crossmint/common-sdk-auth@1.0.49
  - @crossmint/wallets-sdk@0.11.4

## 0.9.6

### Patch Changes

- 6559e0c: Makes sure needsAuth is up to date
- 52791f9: patch bumped @solana/web3.js
- cc09e73: Export useCrossmintCheckout hook and CrossmintCheckoutProvider from React Native package
- Updated dependencies [6559e0c]
- Updated dependencies [52791f9]
  - @crossmint/wallets-sdk@0.11.3
  - @crossmint/client-sdk-base@1.5.17
  - @crossmint/common-sdk-base@0.9.2
  - @crossmint/client-sdk-react-base@0.5.21
  - @crossmint/client-sdk-auth@1.2.26
  - @crossmint/common-sdk-auth@1.0.48

## 0.9.5

### Patch Changes

- 74a6281: Stellar SDK support
- Updated dependencies [74a6281]
  - @crossmint/client-sdk-react-base@0.5.20
  - @crossmint/common-sdk-base@0.9.1
  - @crossmint/wallets-sdk@0.11.2
  - @crossmint/client-sdk-auth@1.2.25
  - @crossmint/client-sdk-base@1.5.16
  - @crossmint/common-sdk-auth@1.0.47

## 0.9.4

### Patch Changes

- Updated dependencies [2ee5dd6]
  - @crossmint/wallets-sdk@0.11.1
  - @crossmint/client-sdk-react-base@0.5.19

## 0.9.3

### Patch Changes

- 5e829bd: feat: rn useCrossmintCheckout
- be2c5bf: removed unused file
- Updated dependencies [bb25455]
- Updated dependencies [bb25455]
  - @crossmint/common-sdk-base@0.9.0
  - @crossmint/wallets-sdk@0.11.0
  - @crossmint/client-sdk-auth@1.2.24
  - @crossmint/client-sdk-base@1.5.15
  - @crossmint/client-sdk-react-base@0.5.18
  - @crossmint/common-sdk-auth@1.0.46

## 0.9.2

### Patch Changes

- Updated dependencies [da46b20]
- Updated dependencies [2ad2a06]
  - @crossmint/wallets-sdk@0.10.17
  - @crossmint/client-sdk-react-base@0.5.17
  - @crossmint/client-sdk-base@1.5.14
  - @crossmint/client-sdk-rn-window@0.3.4
  - @crossmint/client-sdk-auth@1.2.23
  - @crossmint/common-sdk-auth@1.0.45

## 0.9.1

### Patch Changes

- Updated dependencies [5b2b5bf]
- Updated dependencies [c13d001]
  - @crossmint/wallets-sdk@0.10.16
  - @crossmint/client-sdk-react-base@0.5.16

## 0.9.0

### Minor Changes

- a9e19b0: feat: rn embedded checkout

### Patch Changes

- Updated dependencies [a9e19b0]
  - @crossmint/client-sdk-rn-window@0.3.3

## 0.8.10

### Patch Changes

- Updated dependencies [4ea912c]
- Updated dependencies [4ea912c]
  - @crossmint/client-sdk-react-base@0.5.15
  - @crossmint/common-sdk-base@0.8.5
  - @crossmint/wallets-sdk@0.10.15
  - @crossmint/client-sdk-auth@1.2.22
  - @crossmint/client-sdk-base@1.5.13
  - @crossmint/common-sdk-auth@1.0.44

## 0.8.9

### Patch Changes

- @crossmint/client-sdk-base@1.5.12
- @crossmint/client-sdk-react-base@0.5.14
- @crossmint/client-sdk-rn-window@0.3.2
- @crossmint/wallets-sdk@0.10.14
- @crossmint/client-sdk-auth@1.2.21
- @crossmint/common-sdk-auth@1.0.43

## 0.8.8

### Patch Changes

- @crossmint/client-sdk-base@1.5.11
- @crossmint/client-sdk-react-base@0.5.13
- @crossmint/client-sdk-rn-window@0.3.1
- @crossmint/wallets-sdk@0.10.13
- @crossmint/client-sdk-auth@1.2.20
- @crossmint/common-sdk-auth@1.0.42

## 0.8.7

### Patch Changes

- ab31a54: Security Enhancement
- Updated dependencies [fa8da3f]
- Updated dependencies [ab31a54]
- Updated dependencies [fa12984]
  - @crossmint/common-sdk-base@0.8.4
  - @crossmint/client-sdk-rn-window@0.3.0
  - @crossmint/wallets-sdk@0.10.12
  - @crossmint/client-sdk-auth@1.2.19
  - @crossmint/client-sdk-base@1.5.10
  - @crossmint/client-sdk-react-base@0.5.12
  - @crossmint/common-sdk-auth@1.0.41

## 0.8.6

### Patch Changes

- Updated dependencies [174d730]
- Updated dependencies [b4fa1ce]
  - @crossmint/client-sdk-base@1.5.9
  - @crossmint/common-sdk-base@0.8.3
  - @crossmint/wallets-sdk@0.10.11
  - @crossmint/client-sdk-auth@1.2.18
  - @crossmint/client-sdk-react-base@0.5.11
  - @crossmint/common-sdk-auth@1.0.40

## 0.8.5

### Patch Changes

- Updated dependencies [21ed41d]
- Updated dependencies [21ed41d]
  - @crossmint/client-sdk-react-base@0.5.10
  - @crossmint/wallets-sdk@0.10.10

## 0.8.4

### Patch Changes

- Updated dependencies [b791894]
- Updated dependencies [d567616]
  - @crossmint/wallets-sdk@0.10.9
  - @crossmint/client-sdk-react-base@0.5.9

## 0.8.3

### Patch Changes

- Updated dependencies [61d4d7d]
- Updated dependencies [6e2ff2e]
- Updated dependencies [16a6705]
  - @crossmint/wallets-sdk@0.10.8
  - @crossmint/client-sdk-react-base@0.5.8

## 0.8.2

### Patch Changes

- 6a342c4: Move \_handshakeParent from signer to options config and rename to clientTEEConnection
- Updated dependencies [daaf328]
- Updated dependencies [6a342c4]
- Updated dependencies [dabb284]
  - @crossmint/wallets-sdk@0.10.7
  - @crossmint/client-sdk-react-base@0.5.7
  - @crossmint/common-sdk-base@0.8.2
  - @crossmint/client-sdk-auth@1.2.17
  - @crossmint/client-sdk-base@1.5.8
  - @crossmint/common-sdk-auth@1.0.39

## 0.8.1

### Patch Changes

- 6f45e6c: Updated readme.md
- 9b8220a: Improved readme
- Updated dependencies [583757c]
  - @crossmint/wallets-sdk@0.10.6
  - @crossmint/client-sdk-react-base@0.5.6

## 0.8.0

### Minor Changes

- 40c55e8: Expose 'callbacks' prop in CrossmintWalletProvider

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

## 0.7.1

### Patch Changes

- d14b8bc: Fixed export issue with types
- Updated dependencies [7bf848c]
- Updated dependencies [d14b8bc]
  - @crossmint/client-sdk-auth@1.2.15
  - @crossmint/wallets-sdk@0.10.4
  - @crossmint/client-sdk-react-base@0.5.4

## 0.7.0

### Minor Changes

- 0326f17: Expose createOnLogin prop through CrossmintWalletProvider

### Patch Changes

- Updated dependencies [4bd3d5b]
  - @crossmint/wallets-sdk@0.10.3
  - @crossmint/client-sdk-react-base@0.5.3

## 0.6.2

### Patch Changes

- Updated dependencies [e8e84bd]
  - @crossmint/wallets-sdk@0.10.2
  - @crossmint/client-sdk-react-base@0.5.2

## 0.6.1

### Patch Changes

- b5c13a7: Cleanup logging
- ac903cd: Added new 'Transaction' type
- fe10244: Production and staging signer urls
- Updated dependencies [ffb2d11]
- Updated dependencies [ac903cd]
- Updated dependencies [934aed9]
- Updated dependencies [b5c13a7]
- Updated dependencies [f1653dd]
- Updated dependencies [fe10244]
  - @crossmint/wallets-sdk@0.10.1
  - @crossmint/client-signers@0.0.17
  - @crossmint/client-sdk-react-base@0.5.1

## 0.6.0

### Minor Changes

- 9481d6c: Update wallet providers to extend consolidated react-base functionality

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

## 0.5.7

### Patch Changes

- Updated dependencies [d924fda]
  - @crossmint/client-sdk-react-base@0.4.6
  - @crossmint/common-sdk-base@0.7.2
  - @crossmint/client-sdk-auth@1.2.13
  - @crossmint/client-sdk-base@1.5.5
  - @crossmint/common-sdk-auth@1.0.36
  - @crossmint/wallets-sdk@0.9.6

## 0.5.6

### Patch Changes

- Updated dependencies [030c56e]
  - @crossmint/wallets-sdk@0.9.5
  - @crossmint/client-sdk-react-base@0.4.5

## 0.5.5

### Patch Changes

- a3c9d8e: Exported types Balances and DelegatedSigner
- Updated dependencies [039759d]
  - @crossmint/client-sdk-react-base@0.4.4

## 0.5.4

### Patch Changes

- 34d723f: Updates to crossmint.customAuth and handles logout properly
- Updated dependencies [34d723f]
- Updated dependencies [34d723f]
- Updated dependencies [34d723f]
  - @crossmint/client-sdk-react-base@0.4.3
  - @crossmint/common-sdk-base@0.7.1
  - @crossmint/wallets-sdk@0.9.4
  - @crossmint/client-sdk-auth@1.2.12
  - @crossmint/client-sdk-base@1.5.4
  - @crossmint/common-sdk-auth@1.0.35

## 0.5.3

### Patch Changes

- Updated dependencies [bc85816]
  - @crossmint/wallets-sdk@0.9.3
  - @crossmint/client-sdk-react-base@0.4.2

## 0.5.2

### Patch Changes

- Updated dependencies [ec09eb6]
- Updated dependencies [39b73aa]
- Updated dependencies [f49fba5]
- Updated dependencies [bf146b1]
- Updated dependencies [f49fba5]
  - @crossmint/wallets-sdk@0.9.2
  - @crossmint/client-sdk-react-base@0.4.1

## 0.5.1

### Patch Changes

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

## 0.5.0

### Minor Changes

- d081ac9: Integrated wallet SDK changes for version 2.5 with improved performance and simplified API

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

## 0.4.20

### Patch Changes

- Updated dependencies [f27237a]
  - @crossmint/client-signers@0.0.16

## 0.4.19

### Patch Changes

- 611585d: Adapt endpoint

## 0.4.18

### Patch Changes

- 660e538: Adapt event interface (NCS)
- Updated dependencies [660e538]
  - @crossmint/client-signers@0.0.15

## 0.4.17

### Patch Changes

- Updated dependencies [8e4d900]
  - @crossmint/common-sdk-base@0.5.1
  - @crossmint/client-sdk-auth@1.2.9
  - @crossmint/client-sdk-base@1.5.1
  - @crossmint/client-sdk-react-base@0.2.16
  - @crossmint/common-sdk-auth@1.0.32
  - @crossmint/wallets-sdk@0.8.1

## 0.4.16

### Patch Changes

- Updated dependencies [e597884]
  - @crossmint/client-sdk-base@1.5.0
  - @crossmint/common-sdk-base@0.5.0
  - @crossmint/wallets-sdk@0.8.0
  - @crossmint/client-sdk-auth@1.2.8
  - @crossmint/client-sdk-react-base@0.2.15
  - @crossmint/common-sdk-auth@1.0.31

## 0.4.15

### Patch Changes

- 73cbe5b: NCS: Rename events
- Updated dependencies [73cbe5b]
  - @crossmint/client-signers@0.0.14

## 0.4.14

### Patch Changes

- 6c50129: Avoid updating state unnecessarily
- Updated dependencies [6c50129]
  - @crossmint/client-sdk-react-base@0.2.14

## 0.4.13

### Patch Changes

- Updated dependencies [1586365]
  - @crossmint/client-signers@0.0.13

## 0.4.12

### Patch Changes

- Updated dependencies [e457da9]
  - @crossmint/client-signers@0.0.12

## 0.4.11

### Patch Changes

- db41c76: Adapting events payloads
- Updated dependencies [db41c76]
  - @crossmint/client-signers@0.0.11

## 0.4.10

### Patch Changes

- Updated dependencies [e25ed59]
  - @crossmint/client-signers@0.0.10

## 0.4.9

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

## 0.4.8

### Patch Changes

- Updated dependencies [150a68a]
- Updated dependencies [150a68a]
  - @crossmint/wallets-sdk@0.7.6
  - @crossmint/common-sdk-base@0.4.1
  - @crossmint/client-sdk-react-base@0.2.12
  - @crossmint/client-sdk-auth@1.2.6
  - @crossmint/client-sdk-base@1.4.20
  - @crossmint/common-sdk-auth@1.0.29

## 0.4.7

### Patch Changes

- 091dd67: Adds logs for testing and fixing needAuth check

## 0.4.6

### Patch Changes

- Updated dependencies [1921ada]
- Updated dependencies [1921ada]
  - @crossmint/client-sdk-react-base@0.2.11

## 0.4.5

### Patch Changes

- 1038ef3: Moves to sending otp when needed and expose functions to set up custom flow

## 0.4.4

### Patch Changes

- Updated dependencies [e24643c]
  - @crossmint/client-sdk-base@1.4.19
  - @crossmint/client-sdk-auth@1.2.5
  - @crossmint/client-sdk-react-base@0.2.10
  - @crossmint/common-sdk-auth@1.0.28
  - @crossmint/wallets-sdk@0.7.5

## 0.4.3

### Patch Changes

- Updated dependencies [27ed2c2]
  - @crossmint/common-sdk-auth@1.0.27
  - @crossmint/client-sdk-auth@1.2.4
  - @crossmint/wallets-sdk@0.7.4
  - @crossmint/client-sdk-react-base@0.2.9

## 0.4.2

### Patch Changes

- dc5d24d: Unifying Solana NCS signatures
- Updated dependencies [dc5d24d]
  - @crossmint/client-signers@0.0.8

## 0.4.1

### Patch Changes

- 0052d3a: Manage status and fix import
- Updated dependencies [0052d3a]
  - @crossmint/client-sdk-rn-window@0.2.2

## 0.4.0

### Minor Changes

- 100c1b5: Support experimental ncs

## 0.3.10

### Patch Changes

- @crossmint/client-sdk-base@1.4.18
- @crossmint/client-sdk-auth@1.2.3
- @crossmint/client-sdk-react-base@0.2.8
- @crossmint/common-sdk-auth@1.0.26
- @crossmint/wallets-sdk@0.7.3

## 0.3.9

### Patch Changes

- Updated dependencies [1c71b43]
  - @crossmint/common-sdk-auth@1.0.25
  - @crossmint/client-sdk-auth@1.2.2
  - @crossmint/wallets-sdk@0.7.2
  - @crossmint/client-sdk-react-base@0.2.7

## 0.3.8

### Patch Changes

- Updated dependencies [dd64400]
  - @crossmint/wallets-sdk@0.7.1
  - @crossmint/client-sdk-react-base@0.2.6

## 0.3.7

### Patch Changes

- Updated dependencies [487d336]
  - @crossmint/wallets-sdk@0.7.0
  - @crossmint/client-sdk-react-base@0.2.5

## 0.3.6

### Patch Changes

- 97b86e5: Correctly handles current status

## 0.3.5

### Patch Changes

- d7cac39: Detect expo go and set is as app schema
- d7cac39: Exports types from wallet and fixes exporting CrossmintAuthProvider
- Updated dependencies [8cb19bf]
  - @crossmint/wallets-sdk@0.6.0
  - @crossmint/client-sdk-react-base@0.2.4

## 0.3.4

### Patch Changes

- c1a03ec: Exports types from wallet and fixes exporting CrossmintAuthProvider

## 0.3.3

### Patch Changes

- b460260: Allows setting schema but makes it optional together with appId

## 0.3.2

### Patch Changes

- Updated dependencies [f729711]
  - @crossmint/wallets-sdk@0.5.3
  - @crossmint/client-sdk-react-base@0.2.3

## 0.3.1

### Patch Changes

- d177723: Fix issue when signing with backpack for solana smart wallets transactions
- Updated dependencies [d177723]
  - @crossmint/client-sdk-react-base@0.2.2
  - @crossmint/wallets-sdk@0.5.2

## 0.3.0

### Minor Changes

- 58b967e: Adds android support for oauth

### Patch Changes

- Updated dependencies [58b967e]
- Updated dependencies [58b967e]
  - @crossmint/client-sdk-react-base@0.2.1
  - @crossmint/wallets-sdk@0.5.1

## 0.2.0

### Minor Changes

- 5505a43: Adds CrossmintAuthProvider

### Patch Changes

- Updated dependencies [5505a43]
  - @crossmint/client-sdk-auth@1.2.1

## 0.1.2

### Patch Changes

- Updated dependencies [89deaad]
- Updated dependencies [89deaad]
- Updated dependencies [fcf3c21]
  - @crossmint/common-sdk-base@0.4.0
  - @crossmint/client-sdk-react-base@0.2.0
  - @crossmint/wallets-sdk@0.5.0
  - @crossmint/client-sdk-base@1.4.17

## 0.1.1

### Patch Changes

- Updated dependencies [30841fa]
  - @crossmint/wallets-sdk@0.4.4
  - @crossmint/client-sdk-react-base@0.1.1

## 0.1.0

### Minor Changes

- 0175422: Initial release

### Patch Changes

- Updated dependencies [0175422]
- Updated dependencies [0175422]
  - @crossmint/client-sdk-react-base@0.1.0
  - @crossmint/wallets-sdk@0.4.3
