# @crossmint/client-sdk-react-base

## 2.6.11

### Patch Changes

- Updated dependencies [6d138b1]
- Updated dependencies [0f38958]
  - @crossmint/client-sdk-window@1.3.0
  - @crossmint/client-sdk-base@5.5.0
  - @crossmint/wallets-sdk@1.28.1
  - @crossmint/client-sdk-auth@1.3.48
  - @crossmint/common-sdk-auth@1.1.46

## 2.6.10

### Patch Changes

- Updated dependencies [2c57e32]
  - @crossmint/common-sdk-base@0.14.0
  - @crossmint/wallets-sdk@1.28.0
  - @crossmint/client-sdk-auth@1.3.47
  - @crossmint/client-sdk-base@5.4.3
  - @crossmint/common-sdk-auth@1.1.45

## 2.6.9

### Patch Changes

- Updated dependencies [be1bf7e]
  - @crossmint/wallets-sdk@1.27.1

## 2.6.8

### Patch Changes

- Updated dependencies [f989825]
- Updated dependencies [2f854a7]
- Updated dependencies [b26cd2a]
- Updated dependencies [516a7ad]
  - @crossmint/wallets-sdk@1.27.0

## 2.6.7

### Patch Changes

- Updated dependencies [cc6549c]
- Updated dependencies [732cecb]
  - @crossmint/common-sdk-base@0.13.8
  - @crossmint/wallets-sdk@1.26.0
  - @crossmint/client-sdk-auth@1.3.46
  - @crossmint/client-sdk-base@5.4.2
  - @crossmint/common-sdk-auth@1.1.44

## 2.6.6

### Patch Changes

- Updated dependencies [e0655ed]
- Updated dependencies [482db5a]
- Updated dependencies [8abf100]
  - @crossmint/common-sdk-base@0.13.7
  - @crossmint/wallets-sdk@1.25.3
  - @crossmint/client-sdk-base@5.4.1
  - @crossmint/client-sdk-window@1.2.1
  - @crossmint/client-signers@0.3.2
  - @crossmint/client-sdk-auth@1.3.45
  - @crossmint/common-sdk-auth@1.1.43

## 2.6.5

### Patch Changes

- Updated dependencies [2ed80e2]
- Updated dependencies [38e5121]
  - @crossmint/common-sdk-base@0.13.6
  - @crossmint/wallets-sdk@1.25.2
  - @crossmint/client-sdk-base@5.4.0
  - @crossmint/client-sdk-auth@1.3.44
  - @crossmint/common-sdk-auth@1.1.42

## 2.6.4

### Patch Changes

- Updated dependencies [61b5f6b]
  - @crossmint/client-sdk-base@5.3.1
  - @crossmint/client-sdk-auth@1.3.43
  - @crossmint/common-sdk-auth@1.1.41
  - @crossmint/wallets-sdk@1.25.1

## 2.6.3

### Patch Changes

- bc9a07f: Quorum signer QA fixes: a quorum with a missing `members` list or an unsupported member type throws `InvalidRecoveryConfigError` instead of a `TypeError` or a `null` member; a server member the API lists as `external-wallet` matches its quorum, so `createWallet` no longer throws for a wallet it just created; `useRecoveryMethod` rereads the wallet's recovery quorums when it does not find a member locally; a key that does not sign an approval within 5 minutes throws `ApprovalSigningTimeoutError` instead of blocking later approvals. In the React and React Native providers, an SDK error keeps `code: "unknown"` and carries its own code in the new `sdkCode` field, only fetch failures count as `network`, two `createWallet` calls in the same tick send one request, and an email, phone or passkey member of a recovery quorum starts the WebView or passkey setup like a top-level recovery method does.
- 46adb45: React Native: `createOnLogin` and `createWallet` start the signer WebView when a delegated email or phone signer (or an email or phone member of a delegated quorum) needs it, not only for recovery methods.
- Updated dependencies [01bd7e4]
- Updated dependencies [bc9a07f]
- Updated dependencies [bc9a07f]
- Updated dependencies [3ec685e]
  - @crossmint/client-sdk-base@5.3.0
  - @crossmint/wallets-sdk@1.25.0
  - @crossmint/client-sdk-auth@1.3.42
  - @crossmint/common-sdk-auth@1.1.40

## 2.6.2

### Patch Changes

- Updated dependencies [86ede5c]
  - @crossmint/wallets-sdk@1.24.1

## 2.6.1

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
  - @crossmint/common-sdk-auth@1.1.39

## 2.6.0

### Minor Changes

- 9e650de: Let apps turn on the device signer biometric policy on web. `IframeDeviceSignerKeyStorage` takes a second argument, `{ biometricPolicy, biometricExpirationTime }`, and every device key it creates (at wallet creation and at device recovery) gets that policy. `setBiometricOptions` changes the policy for keys created later. `CrossmintWalletProvider` in `@crossmint/client-sdk-react-ui` takes the same options in a new `deviceSigner` prop, for example `deviceSigner={{ biometricPolicy: "always" }}`. Before each fingerprint, face or screen lock check, the React provider shows the passkey prompt so that the browser gets a user click. The policy is fixed when a key is created; existing keys keep their policy. `BiometricPolicy` and `DeviceSignerBiometricOptions` are now exported.

### Patch Changes

- Updated dependencies [4aff9cf]
- Updated dependencies [9e650de]
- Updated dependencies [4b49e71]
- Updated dependencies [a089de2]
  - @crossmint/wallets-sdk@1.23.0
  - @crossmint/common-sdk-base@0.13.4
  - @crossmint/client-sdk-auth@1.3.40
  - @crossmint/client-sdk-base@5.2.1
  - @crossmint/common-sdk-auth@1.1.38

## 2.5.8

### Patch Changes

- Updated dependencies [c63b063]
- Updated dependencies [8141911]
  - @crossmint/client-sdk-base@5.2.0
  - @crossmint/client-sdk-auth@1.3.39
  - @crossmint/common-sdk-auth@1.1.37
  - @crossmint/wallets-sdk@1.22.4

## 2.5.7

### Patch Changes

- Updated dependencies [95d83ab]
  - @crossmint/client-sdk-base@5.1.0
  - @crossmint/client-sdk-auth@1.3.38
  - @crossmint/common-sdk-auth@1.1.36
  - @crossmint/wallets-sdk@1.22.3

## 2.5.6

### Patch Changes

- Updated dependencies [04ec76f]
- Updated dependencies [e6ad150]
- Updated dependencies [a2181ff]
- Updated dependencies [36903ca]
  - @crossmint/wallets-sdk@1.22.2
  - @crossmint/common-sdk-auth@1.1.35
  - @crossmint/client-sdk-auth@1.3.37

## 2.5.5

### Patch Changes

- Updated dependencies [45514f6]
- Updated dependencies [a55b5e4]
- Updated dependencies [0c053ed]
  - @crossmint/wallets-sdk@1.22.1
  - @crossmint/client-sdk-base@5.0.0
  - @crossmint/common-sdk-auth@1.1.34
  - @crossmint/client-sdk-auth@1.3.36

## 2.5.4

### Patch Changes

- Updated dependencies [225e9e9]
- Updated dependencies [cd18fde]
- Updated dependencies [63b6933]
- Updated dependencies [e981bab]
  - @crossmint/common-sdk-base@0.13.3
  - @crossmint/client-sdk-base@4.8.0
  - @crossmint/wallets-sdk@1.22.0
  - @crossmint/client-sdk-auth@1.3.35
  - @crossmint/common-sdk-auth@1.1.33

## 2.5.3

### Patch Changes

- Updated dependencies [d3b62df]
  - @crossmint/client-sdk-auth@1.3.34
  - @crossmint/common-sdk-auth@1.1.32
  - @crossmint/common-sdk-base@0.13.2
  - @crossmint/wallets-sdk@1.21.2
  - @crossmint/client-sdk-base@4.7.2

## 2.5.2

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
  - @crossmint/client-sdk-auth@1.3.33
  - @crossmint/common-sdk-auth@1.1.31

## 2.5.1

### Patch Changes

- Updated dependencies [507f354]
  - @crossmint/wallets-sdk@1.21.0

## 2.5.0

### Minor Changes

- 7c5ece0: Add CrossmintEmbeddedOfframp: an embedded stablecoin to fiat offramp driven by a server-minted offramp session, with createCrossmintWalletSigner for Crossmint wallets.
  Set `fill` to make it fill its container's height instead of sizing to the content.

### Patch Changes

- Updated dependencies [7c5ece0]
- Updated dependencies [712a06a]
- Updated dependencies [754047d]
- Updated dependencies [ac38a8a]
- Updated dependencies [2ffaa93]
- Updated dependencies [c138095]
  - @crossmint/client-sdk-base@4.7.0
  - @crossmint/wallets-sdk@1.20.7
  - @crossmint/client-sdk-auth@1.3.32
  - @crossmint/common-sdk-auth@1.1.30

## 2.4.6

### Patch Changes

- Updated dependencies [9705007]
- Updated dependencies [46666e3]
  - @crossmint/client-sdk-base@4.6.1
  - @crossmint/wallets-sdk@1.20.6
  - @crossmint/client-sdk-auth@1.3.31
  - @crossmint/common-sdk-auth@1.1.29

## 2.4.5

### Patch Changes

- Updated dependencies [0be2c42]
- Updated dependencies [7401d02]
- Updated dependencies [25e5591]
  - @crossmint/client-sdk-base@4.6.0
  - @crossmint/wallets-sdk@1.20.5
  - @crossmint/client-sdk-auth@1.3.30
  - @crossmint/common-sdk-auth@1.1.28

## 2.4.4

### Patch Changes

- Updated dependencies [0ee57ff]
- Updated dependencies [0ee57ff]
- Updated dependencies [8441595]
- Updated dependencies [3b7b27b]
  - @crossmint/common-sdk-base@0.13.0
  - @crossmint/wallets-sdk@1.20.4
  - @crossmint/client-sdk-base@4.5.0
  - @crossmint/client-sdk-auth@1.3.29
  - @crossmint/common-sdk-auth@1.1.27

## 2.4.3

### Patch Changes

- Updated dependencies [6dc366a]
  - @crossmint/common-sdk-auth@1.1.26
  - @crossmint/client-sdk-auth@1.3.28
  - @crossmint/wallets-sdk@1.20.3

## 2.4.2

### Patch Changes

- Updated dependencies [773ce20]
- Updated dependencies [2ed2e02]
  - @crossmint/common-sdk-base@0.12.5
  - @crossmint/wallets-sdk@1.20.2
  - @crossmint/client-sdk-base@4.4.0
  - @crossmint/client-sdk-auth@1.3.27
  - @crossmint/common-sdk-auth@1.1.25

## 2.4.1

### Patch Changes

- be45d5d: `getOrCreateWallet` no longer retries forever when `createOnLogin` fails. A failed attempt used to rewrite the error state, recreate the callback and refire the login effect, so status oscillated between `in-progress` and `error` for as long as the page was open. It now settles on `error` for the args that failed, and retries only when `createOnLogin` or the JWT changes.
- Updated dependencies [4ab8408]
- Updated dependencies [924a0b6]
- Updated dependencies [523fa26]
  - @crossmint/client-sdk-base@4.3.0
  - @crossmint/wallets-sdk@1.20.1
  - @crossmint/common-sdk-base@0.12.4
  - @crossmint/client-sdk-auth@1.3.26
  - @crossmint/common-sdk-auth@1.1.24

## 2.4.0

### Minor Changes

- 2aaeabe: React Native supports passkey signers on every chain. Install `react-native-passkey` (an optional peer dependency) and pass `passkeys={{ rpId, passkey: Passkey }}` to `CrossmintWalletProvider`: passkeys are then created and used through the platform passkey APIs. The wallets SDK takes a `passkeyProvider` wallet option for environments without the browser WebAuthn API, and passes the credential id to `onSignWithPasskey`.

### Patch Changes

- dc31134: An existing wallet keeps the phone signer's OTP `channel` from `createOnLogin`. The API never returns `channel`, so after a reload a WhatsApp phone signer sent its OTP by SMS. `getOrCreateWallet` now passes the recovery and signer config to `getWallet`, which merges it in. If the signers no longer match the existing wallet, it loads with the recovery config only; if that does not match either, it loads without config, as before.
- Updated dependencies [2aaeabe]
  - @crossmint/wallets-sdk@1.20.0

## 2.3.2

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
  - @crossmint/common-sdk-auth@1.1.23

## 2.3.1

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
  - @crossmint/common-sdk-auth@1.1.22

## 2.3.0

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
  - @crossmint/common-sdk-base@0.12.1
  - @crossmint/client-sdk-auth@1.3.23
  - @crossmint/common-sdk-auth@1.1.21

## 2.2.8

### Patch Changes

- Updated dependencies [0db7d3f]
  - @crossmint/common-sdk-base@0.12.0
  - @crossmint/wallets-sdk@1.16.0
  - @crossmint/client-sdk-auth@1.3.22
  - @crossmint/client-sdk-base@3.0.1
  - @crossmint/common-sdk-auth@1.1.20

## 2.2.7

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
  - @crossmint/client-sdk-auth@1.3.21
  - @crossmint/common-sdk-auth@1.1.19

## 2.2.6

### Patch Changes

- 0003592: Handle `createOnLogin.recovery` given as a list of recovery signers: email population, external-wallet readiness, and passkey/webview detection now inspect every entry.
- Updated dependencies [0fb459c]
- Updated dependencies [d459c4a]
- Updated dependencies [0003592]
- Updated dependencies [90507b0]
- Updated dependencies [65841c5]
  - @crossmint/wallets-sdk@1.14.0
  - @crossmint/client-sdk-base@2.9.0
  - @crossmint/client-sdk-auth@1.3.20
  - @crossmint/common-sdk-auth@1.1.18

## 2.2.5

### Patch Changes

- Updated dependencies [4db65cd]
- Updated dependencies [85bc2d9]
  - @crossmint/wallets-sdk@1.13.0

## 2.2.4

### Patch Changes

- de7771e: Map Crossmint's custom Cloudflare geoblock page (`Crossmint does not work in the following countries and regions`) to the `region-blocked` error code in `useWallet`, instead of treating it as `unknown`.
- Updated dependencies [cfa9710]
- Updated dependencies [7d99607]
- Updated dependencies [3528a4e]
- Updated dependencies [a8b6b60]
- Updated dependencies [cfa9710]
  - @crossmint/client-sdk-base@2.8.0
  - @crossmint/client-sdk-window@1.1.1
  - @crossmint/wallets-sdk@1.12.1
  - @crossmint/client-sdk-auth@1.3.19
  - @crossmint/common-sdk-auth@1.1.17

## 2.2.3

### Patch Changes

- Updated dependencies [74f6176]
- Updated dependencies [08b4f7b]
  - @crossmint/client-sdk-base@2.7.0
  - @crossmint/client-signers@0.3.0
  - @crossmint/wallets-sdk@1.12.0
  - @crossmint/client-sdk-auth@1.3.18
  - @crossmint/common-sdk-auth@1.1.16

## 2.2.2

### Patch Changes

- Updated dependencies [4028c8b]
- Updated dependencies [0fe195e]
- Updated dependencies [305a238]
  - @crossmint/client-sdk-base@2.6.0
  - @crossmint/wallets-sdk@1.11.0
  - @crossmint/client-sdk-auth@1.3.17
  - @crossmint/common-sdk-auth@1.1.15

## 2.2.1

### Patch Changes

- Updated dependencies [df216a8]
  - @crossmint/wallets-sdk@1.10.0

## 2.2.0

### Minor Changes

- e3f04e6: Expose structured error details for failed wallet loads/creations so integrators can distinguish a permanent geo-block from a transient network failure.

  `ApiClient.makeRequest` now throws a typed `ApiClientError` (carrying HTTP `status` and body) for any non-`ok` response whose body is not JSON — e.g. a Cloudflare 403 geo-block returning HTML — instead of letting callers hit an opaque `SyntaxError` from `.json()`. JSON 4xx responses are still passed through unchanged.

  The wallet context now exposes an `error` field alongside `status`:

  ```ts
  error: { code: "region-blocked" | "network" | "unknown"; status?: number; message: string } | null
  ```

  A 403 whose body carries the Cloudflare country/region-ban signature (error 1009) maps to `region-blocked` (permanent, don't retry); fetch rejects/timeouts, 5xx, and 429 map to `network` (transient, retryable); everything else (including other 403s) is `unknown`. `getOrCreateWallet`'s auto-retry loop is gated on `region-blocked` so it no longer hammers a permanently region-blocked endpoint.

### Patch Changes

- Updated dependencies [e3f04e6]
- Updated dependencies [9604fec]
- Updated dependencies [558be6e]
- Updated dependencies [558be6e]
- Updated dependencies [3468b87]
  - @crossmint/common-sdk-base@0.11.0
  - @crossmint/wallets-sdk@1.9.0
  - @crossmint/client-sdk-base@2.5.1
  - @crossmint/client-sdk-auth@1.3.16
  - @crossmint/common-sdk-auth@1.1.14

## 2.1.1

### Patch Changes

- a92a335: Add JSDoc descriptions to React Native auth provider, hook, and prop types for SDK reference docs
- a92a335: Add JSDoc descriptions to auth provider, hook, and prop types for SDK reference docs
- Updated dependencies [2f788d0]
  - @crossmint/wallets-sdk@1.8.0

## 2.1.0

### Minor Changes

- 2dbcdee: On iOS the non-custodial signer stops relying on the signer webview's storage, which isn't reliable across launches and could drop the signer and break signing. The frame now uses non-persistent storage with in-memory key storage, and reloads to re-onboard with a fresh OTP before each signature. Android keeps its existing persistent behavior.

  It also recovers the OTP flow when the frame reloads mid-onboarding: the signer detects the reload, requests a fresh code, and keeps the prompt open so the user can enter the new one.

### Patch Changes

- Updated dependencies [02b275e]
- Updated dependencies [2dbcdee]
  - @crossmint/client-sdk-base@2.5.0
  - @crossmint/wallets-sdk@1.7.0
  - @crossmint/client-sdk-window@1.1.0
  - @crossmint/client-sdk-auth@1.3.15
  - @crossmint/common-sdk-auth@1.1.13

## 2.0.31

### Patch Changes

- Updated dependencies [890d49a]
  - @crossmint/wallets-sdk@1.6.2

## 2.0.30

### Patch Changes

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

## 2.0.29

### Patch Changes

- Updated dependencies [49046e9]
- Updated dependencies [789ed03]
- Updated dependencies [d224bb0]
- Updated dependencies [8589cc6]
- Updated dependencies [f20c85b]
  - @crossmint/wallets-sdk@1.6.0
  - @crossmint/client-signers@0.2.1
  - @crossmint/common-sdk-base@0.10.2
  - @crossmint/client-sdk-auth@1.3.14
  - @crossmint/client-sdk-base@2.4.2
  - @crossmint/common-sdk-auth@1.1.12

## 2.0.28

### Patch Changes

- Updated dependencies [b9f006e]
- Updated dependencies [2b8bee9]
- Updated dependencies [cd7e5f6]
  - @crossmint/wallets-sdk@1.5.2

## 2.0.27

### Patch Changes

- Updated dependencies [8bb6235]
  - @crossmint/wallets-sdk@1.5.1

## 2.0.26

### Patch Changes

- Updated dependencies [a4576bb]
- Updated dependencies [4be967b]
  - @crossmint/wallets-sdk@1.5.0
  - @crossmint/client-sdk-base@2.4.1
  - @crossmint/client-sdk-auth@1.3.13
  - @crossmint/common-sdk-auth@1.1.11

## 2.0.25

### Patch Changes

- Updated dependencies [c91d01f]
  - @crossmint/wallets-sdk@1.4.1

## 2.0.24

### Patch Changes

- Updated dependencies [c9652c2]
  - @crossmint/wallets-sdk@1.4.0

## 2.0.23

### Patch Changes

- Updated dependencies [4190d12]
  - @crossmint/wallets-sdk@1.3.0

## 2.0.22

### Patch Changes

- Updated dependencies [37d0cce]
- Updated dependencies [53ff96c]
  - @crossmint/client-sdk-base@2.4.0
  - @crossmint/wallets-sdk@1.2.0
  - @crossmint/client-sdk-auth@1.3.12
  - @crossmint/common-sdk-auth@1.1.10

## 2.0.21

### Patch Changes

- Updated dependencies [dd7bc0c]
- Updated dependencies [7b19253]
  - @crossmint/common-sdk-base@0.10.1
  - @crossmint/wallets-sdk@1.1.2
  - @crossmint/client-sdk-auth@1.3.11
  - @crossmint/client-sdk-base@2.3.5
  - @crossmint/common-sdk-auth@1.1.9

## 2.0.20

### Patch Changes

- Updated dependencies [bf428e7]
- Updated dependencies [ca9e4b4]
  - @crossmint/wallets-sdk@1.1.1

## 2.0.19

### Patch Changes

- 6992883: Auto-derive React/RN SDK reference docs from JSDoc; removes ~390 LOC of hand-maintained MANUAL_RETURNS blocks.

## 2.0.18

### Patch Changes

- Updated dependencies [709cbd4]
  - @crossmint/wallets-sdk@1.1.0
  - @crossmint/client-signers@0.2.0

## 2.0.17

### Patch Changes

- Updated dependencies [1398b65]
- Updated dependencies [41547a3]
- Updated dependencies [858470a]
  - @crossmint/client-sdk-window@1.0.10
  - @crossmint/wallets-sdk@1.0.15
  - @crossmint/client-sdk-base@2.3.4
  - @crossmint/client-sdk-auth@1.3.10
  - @crossmint/common-sdk-auth@1.1.8

## 2.0.16

### Patch Changes

- Updated dependencies [f2254b8]
  - @crossmint/wallets-sdk@1.0.14

## 2.0.15

### Patch Changes

- Updated dependencies [66afdd1]
  - @crossmint/client-sdk-base@2.3.3
  - @crossmint/client-sdk-auth@1.3.9
  - @crossmint/common-sdk-auth@1.1.7
  - @crossmint/wallets-sdk@1.0.13

## 2.0.14

### Patch Changes

- Updated dependencies [28a7957]
- Updated dependencies [c5de4b9]
  - @crossmint/wallets-sdk@1.0.12
  - @crossmint/client-sdk-base@2.3.2
  - @crossmint/client-sdk-auth@1.3.8
  - @crossmint/common-sdk-auth@1.1.6

## 2.0.13

### Patch Changes

- Updated dependencies [79d0e8f]
  - @crossmint/client-sdk-base@2.3.1
  - @crossmint/client-sdk-auth@1.3.7
  - @crossmint/common-sdk-auth@1.1.5
  - @crossmint/wallets-sdk@1.0.11

## 2.0.12

### Patch Changes

- Updated dependencies [e03e7b1]
- Updated dependencies [560fbf0]
- Updated dependencies [0792f9e]
  - @crossmint/wallets-sdk@1.0.10

## 2.0.11

### Patch Changes

- Updated dependencies [11f2089]
- Updated dependencies [60f31bd]
- Updated dependencies [b9225cf]
  - @crossmint/client-sdk-base@2.3.0
  - @crossmint/wallets-sdk@1.0.9
  - @crossmint/client-sdk-auth@1.3.6
  - @crossmint/common-sdk-auth@1.1.4

## 2.0.10

### Patch Changes

- Updated dependencies [0535c3a]
- Updated dependencies [612d768]
  - @crossmint/client-sdk-auth@1.3.5
  - @crossmint/wallets-sdk@1.0.8

## 2.0.9

### Patch Changes

- 3a91c39: Moved JWT cookie scoping to allow for multiple project cookies in the same domain, and prevent issues of cookie mismatch during development.
- Updated dependencies [3a91c39]
  - @crossmint/client-sdk-auth@1.3.4

## 2.0.8

### Patch Changes

- 448d797: fix(rn): defer clientTEEConnection evaluation in getWallet to avoid "WebView not ready" error when using BYOA with setJwt

## 2.0.7

### Patch Changes

- @crossmint/wallets-sdk@1.0.7

## 2.0.6

### Patch Changes

- Updated dependencies [8743da2]
- Updated dependencies [fc14bbf]
- Updated dependencies [cf42378]
  - @crossmint/wallets-sdk@1.0.6
  - @crossmint/client-sdk-auth@1.3.3
  - @crossmint/common-sdk-auth@1.1.3

## 2.0.5

### Patch Changes

- 36169eb: Fix spurious 400 API call to empty device locator when no matching device key is found locally

  Fix OTP dialog not appearing during recovery flow when using EVMWallet.from(wallet).sendTransaction(). The dialog's open condition previously required wallet.signer.type === "email", which fails during recovery because the wallet's public signer remains a device signer. Now uses the active auth signer info from the onAuthRequired callback instead.

- Updated dependencies [36169eb]
- Updated dependencies [ab768c6]
  - @crossmint/wallets-sdk@1.0.5

## 2.0.4

### Patch Changes

- Updated dependencies [76099c7]
  - @crossmint/client-sdk-base@2.2.0
  - @crossmint/client-sdk-auth@1.3.2
  - @crossmint/common-sdk-auth@1.1.2
  - @crossmint/wallets-sdk@1.0.4

## 2.0.3

### Patch Changes

- Updated dependencies [2a63ea6]
  - @crossmint/client-sdk-base@2.1.0
  - @crossmint/client-sdk-auth@1.3.1
  - @crossmint/common-sdk-auth@1.1.1
  - @crossmint/wallets-sdk@1.0.3

## 2.0.2

### Patch Changes

- Updated dependencies [e2dbee9]
  - @crossmint/wallets-sdk@1.0.2

## 2.0.1

### Patch Changes

- Updated dependencies [b701730]
  - @crossmint/wallets-sdk@1.0.1

## 2.0.0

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

- 02ac7bc: BREAKING: Rename SDK-facing terminology: adminSigner to recovery, delegatedSigners to signers, addDelegatedSigner() to addSigner(), delegatedSigners() to signers(). API layer unchanged.

### Minor Changes

- 02ac7bc: Device signer can be used in new devices. During the first transaction it will automatically create a device signer before running the transaction
- 02ac7bc: Remove deprecated customAuth (experimental_customAuth, experimental_setCustomAuth, CustomAuth type) from the SDK. All authentication now uses the setJwt/crossmint.jwt pattern instead.
- 02ac7bc: Remove Farcaster authentication. All Farcaster-related types, components, methods, and dependencies have been removed. The `signInWithFarcaster` method, `FarcasterSignIn` component, `FarcasterProvider`, `FarcasterMetadata` type, and `"farcaster"` login method are no longer available.
- 02ac7bc: Rename DelegatedSigner to Signer and AdminSignerConfig to RecoverySignerConfig.

  The exported type `DelegatedSigner` has been renamed to `Signer`. `DelegatedSignerInput` → `SignerInput`, `AdminSignerConfig` → `RecoverySignerConfig`. The internal `Signer` interface (signing mechanism adapter) has been renamed to `SignerAdapter` and is now publicly exported for consumers using `additionalSigners`.

- 02ac7bc: Add device signer support
- 02ac7bc: feat: unify OTP signer API with useWalletOtpSigner hook and showOtpSignerPrompt prop

  - Replace `headlessSigningFlow` with `showOtpSignerPrompt` (defaults to `true`) for consistent opt-in/opt-out of built-in OTP UI across both react-ui and react-native
  - Rename `emailSignerState` to `otpSignerState` in the wallet context to reflect support for both email and phone OTP signers
  - Rename `sendEmailWithOtp` to `sendOtp` across the SDK to unify email and phone OTP signer APIs
  - Add new `useWalletOtpSigner` hook in react-base, exported from both react-ui and react-native-ui
  - Deprecate `useWalletEmailSigner` in react-native in favor of `useWalletOtpSigner`

### Patch Changes

- 02ac7bc: Split getOrCreateWallet into separate getWallet and createWallet methods, both working client and server side. Make signer optional for read-only wallets. Add device signer resolution logic in getWallet. Add createDeviceSigner helper function. Support device signers with pre-existing locators.
- 02ac7bc: Replace console.error with structured logger.error in CrossmintWalletBaseProvider for improved observability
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
  - @crossmint/common-sdk-base@0.10.0
  - @crossmint/client-sdk-auth@1.3.0
  - @crossmint/common-sdk-auth@1.1.0
  - @crossmint/client-sdk-base@2.0.3

## 2.0.0-beta.6

### Patch Changes

- Updated dependencies [003e632]
- Updated dependencies [f5517fc]
- Updated dependencies [e38e91b]
- Updated dependencies [bac3bd4]
  - @crossmint/wallets-sdk@1.0.0-beta.6

## 2.0.0-beta.5

### Minor Changes

- 258779d: Rename DelegatedSigner to Signer and AdminSignerConfig to RecoverySignerConfig.

  The exported type `DelegatedSigner` has been renamed to `Signer`. `DelegatedSignerInput` → `SignerInput`, `AdminSignerConfig` → `RecoverySignerConfig`. The internal `Signer` interface (signing mechanism adapter) has been renamed to `SignerAdapter` and is now publicly exported for consumers using `additionalSigners`.

### Patch Changes

- 855a34c: Replace console.error with structured logger.error in CrossmintWalletBaseProvider for improved observability
- Updated dependencies [2d92c5a]
- Updated dependencies [512015a]
- Updated dependencies [258779d]
- Updated dependencies [05f3feb]
  - @crossmint/wallets-sdk@1.0.0-beta.5

## 2.0.0-beta.4

### Patch Changes

- Updated dependencies [72a6c13]
- Updated dependencies [7f45e33]
  - @crossmint/wallets-sdk@1.0.0-beta.4

## 2.0.0-beta.3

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
  - @crossmint/client-sdk-auth@1.3.0-beta.1
  - @crossmint/client-sdk-base@2.0.3-beta.1
  - @crossmint/common-sdk-auth@1.1.0-beta.1

## 2.0.0-beta.2

### Patch Changes

- Updated dependencies [d09537e]
- Updated dependencies [534e27d]
  - @crossmint/wallets-sdk@1.0.0-beta.2

## 2.0.0-beta.1

### Patch Changes

- Updated dependencies [e60df98]
  - @crossmint/wallets-sdk@1.0.0-beta.1

## 2.0.0-beta.0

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

- 6e3fa39: BREAKING: Rename SDK-facing terminology: adminSigner to recovery, delegatedSigners to signers, addDelegatedSigner() to addSigner(), delegatedSigners() to signers(). API layer unchanged.

### Minor Changes

- 8c079bd: Device signer can be used in new devices. During the first transaction it will automatically create a device signer before running the transaction
- 9b9f9db: Remove deprecated customAuth (experimental_customAuth, experimental_setCustomAuth, CustomAuth type) from the SDK. All authentication now uses the setJwt/crossmint.jwt pattern instead.
- bf792d2: Remove Farcaster authentication. All Farcaster-related types, components, methods, and dependencies have been removed. The `signInWithFarcaster` method, `FarcasterSignIn` component, `FarcasterProvider`, `FarcasterMetadata` type, and `"farcaster"` login method are no longer available.
- 2445716: Add device signer support
- 74a05a1: feat: unify OTP signer API with useWalletOtpSigner hook

  - Rename `sendEmailWithOtp` to `sendOtp` across the SDK to unify email and phone OTP signer APIs
  - Add new `useWalletOtpSigner` hook in react-base, exported from both react-ui and react-native-ui
  - Deprecate `useWalletEmailSigner` in react-native in favor of `useWalletOtpSigner`

## 1.0.7

### Patch Changes

- Updated dependencies [402001f]
- Updated dependencies [e912d18]
  - @crossmint/client-sdk-base@2.1.0
  - @crossmint/wallets-sdk@0.21.0
  - @crossmint/client-sdk-auth@1.2.51
  - @crossmint/common-sdk-auth@1.0.73

## 1.0.6

### Patch Changes

- 11ab4f6: Fix Phone Signer
- 5e1e86e: Split getOrCreateWallet into separate getWallet and createWallet methods, both working client and server side. Make signer optional for read-only wallets. Add device signer resolution logic in getWallet. Add createDeviceSigner helper function. Support device signers with pre-existing locators.
- Updated dependencies [5b77229]
- Updated dependencies [8c079bd]
- Updated dependencies [c51a407]
- Updated dependencies [522b486]
- Updated dependencies [eb975c9]
- Updated dependencies [67920a5]
- Updated dependencies [d29b7d3]
- Updated dependencies [9b9f9db]
- Updated dependencies [820c2ec]
- Updated dependencies [bf792d2]
- Updated dependencies [ede1aac]
- Updated dependencies [5e1e86e]
- Updated dependencies [d5283ab]
- Updated dependencies [2445716]
- Updated dependencies [74a05a1]
- Updated dependencies [6e3fa39]
  - @crossmint/wallets-sdk@1.0.0-beta.0
  - @crossmint/common-sdk-base@0.10.0-beta.0
  - @crossmint/client-sdk-auth@1.3.0-beta.0
  - @crossmint/common-sdk-auth@1.1.0-beta.0
  - @crossmint/client-sdk-base@2.0.3-beta.0

## 1.0.5

### Patch Changes

- d5ce427: Deprecate Farcaster authentication. All Farcaster-related types, components, and methods are now marked as `@deprecated` and will emit console warnings when used. Farcaster login will be removed in a future release.
- Updated dependencies [d5ce427]
- Updated dependencies [ec44b25]
  - @crossmint/client-sdk-auth@1.2.50
  - @crossmint/common-sdk-auth@1.0.72
  - @crossmint/common-sdk-base@0.9.20
  - @crossmint/wallets-sdk@0.20.2
  - @crossmint/client-sdk-base@2.0.2

## 1.0.4

### Patch Changes

- Updated dependencies [803e351]
  - @crossmint/common-sdk-base@0.9.19
  - @crossmint/wallets-sdk@0.20.1
  - @crossmint/client-sdk-auth@1.2.49
  - @crossmint/client-sdk-base@2.0.1
  - @crossmint/common-sdk-auth@1.0.71

## 1.0.3

### Patch Changes

- Updated dependencies [454a9cc]
- Updated dependencies [25e989f]
- Updated dependencies [f5bcec1]
- Updated dependencies [f969a28]
  - @crossmint/wallets-sdk@0.20.0
  - @crossmint/client-sdk-base@2.0.0
  - @crossmint/common-sdk-base@0.9.18
  - @crossmint/client-sdk-auth@1.2.48
  - @crossmint/common-sdk-auth@1.0.70

## 1.0.2

### Patch Changes

- 4dc0dbf: Add JSDoc comments to provider props, wallet context, and auth types
- d31b60a: Fix race condition in logout flow that could expose user wallet data between sessions (WAL-8054)

  - Make logout() return a Promise so apps can await completion
  - Clear JWT and user state synchronously before async logout operation to prevent race conditions
  - Maintains backward compatibility for existing code that doesn't await logout

- 27194e5: Add "silent" option to consoleLogLevel to suppress all console output while maintaining Datadog logging
- Updated dependencies [4dc0dbf]
- Updated dependencies [41ad396]
- Updated dependencies [a356f13]
- Updated dependencies [27194e5]
- Updated dependencies [ce13788]
- Updated dependencies [4dc0dbf]
  - @crossmint/wallets-sdk@0.19.0
  - @crossmint/client-sdk-window@1.0.9
  - @crossmint/common-sdk-base@0.9.17
  - @crossmint/client-sdk-base@1.7.14
  - @crossmint/client-sdk-auth@1.2.47
  - @crossmint/common-sdk-auth@1.0.69

## 1.0.1

### Patch Changes

- 4eb0dc6: Add configurable consoleLogLevel prop to CrossmintProvider for filtering console output while maintaining full Datadog logging
- Updated dependencies [4eb0dc6]
  - @crossmint/common-sdk-base@0.9.16
  - @crossmint/client-sdk-auth@1.2.46
  - @crossmint/client-sdk-base@1.7.13
  - @crossmint/common-sdk-auth@1.0.68
  - @crossmint/wallets-sdk@0.18.15

## 1.0.0

### Major Changes

- 38b9087: Fix issue where email signer was not found when creating wallet without createOnLogin

  client-sdk-react-base entry point should be now `CrossmintWalletBaseProvider` instead of `CrossmintWalletUIBaseProvider`

### Patch Changes

- 38b9087: Adds logs for email signer otp modal flow
- Updated dependencies [38b9087]
- Updated dependencies [38b9087]
  - @crossmint/wallets-sdk@0.18.14

## 0.7.15

### Patch Changes

- Updated dependencies [dbb338a]
- Updated dependencies [c0e68b2]
- Updated dependencies [944f239]
  - @crossmint/wallets-sdk@0.18.13
  - @crossmint/common-sdk-base@0.9.15
  - @crossmint/client-sdk-auth@1.2.45
  - @crossmint/client-sdk-base@1.7.12
  - @crossmint/common-sdk-auth@1.0.67

## 0.7.14

### Patch Changes

- e8e63c0: Use datadog logger through http request instead of specific platform library
- Updated dependencies [e8e63c0]
  - @crossmint/common-sdk-base@0.9.14
  - @crossmint/wallets-sdk@0.18.12
  - @crossmint/client-sdk-auth@1.2.44
  - @crossmint/client-sdk-base@1.7.11
  - @crossmint/common-sdk-auth@1.0.66

## 0.7.13

### Patch Changes

- Updated dependencies [cdcec95]
- Updated dependencies [74009b1]
  - @crossmint/client-sdk-window@1.0.8
  - @crossmint/client-sdk-base@1.7.10
  - @crossmint/wallets-sdk@0.18.11
  - @crossmint/client-sdk-auth@1.2.43
  - @crossmint/common-sdk-auth@1.0.65

## 0.7.12

### Patch Changes

- 19f61d9: Updates react devdependencies to match the react version used in demo app

## 0.7.11

### Patch Changes

- Updated dependencies [a4dee5e]
  - @crossmint/common-sdk-base@0.9.13
  - @crossmint/wallets-sdk@0.18.10
  - @crossmint/client-sdk-auth@1.2.42
  - @crossmint/client-sdk-base@1.7.9
  - @crossmint/common-sdk-auth@1.0.64

## 0.7.10

### Patch Changes

- Updated dependencies [b6e4d15]
  - @crossmint/common-sdk-base@0.9.12
  - @crossmint/wallets-sdk@0.18.9
  - @crossmint/client-sdk-auth@1.2.41
  - @crossmint/client-sdk-base@1.7.8
  - @crossmint/common-sdk-auth@1.0.63

## 0.7.9

### Patch Changes

- Updated dependencies [affbfc7]
- Updated dependencies [be241bd]
  - @crossmint/wallets-sdk@0.18.8
  - @crossmint/common-sdk-base@0.9.11
  - @crossmint/client-sdk-auth@1.2.40
  - @crossmint/client-sdk-base@1.7.7
  - @crossmint/common-sdk-auth@1.0.62

## 0.7.8

### Patch Changes

- Updated dependencies [a5f64e2]
  - @crossmint/wallets-sdk@0.18.7

## 0.7.7

### Patch Changes

- e973bc2: Added SDK Datadog Logger
- 25ad566: Updates dependencies
- Updated dependencies [e973bc2]
- Updated dependencies [25ad566]
  - @crossmint/common-sdk-base@0.9.10
  - @crossmint/wallets-sdk@0.18.6
  - @crossmint/client-signers@0.1.2
  - @crossmint/client-sdk-window@1.0.7
  - @crossmint/client-sdk-auth@1.2.39
  - @crossmint/client-sdk-base@1.7.6
  - @crossmint/common-sdk-auth@1.0.61

## 0.7.6

### Patch Changes

- 978420c: Updates React to patched version
- Updated dependencies [978420c]
- Updated dependencies [de77241]
  - @crossmint/client-sdk-auth@1.2.38
  - @crossmint/client-sdk-base@1.7.5
  - @crossmint/client-signers@0.1.1
  - @crossmint/client-sdk-window@1.0.6
  - @crossmint/common-sdk-auth@1.0.60
  - @crossmint/common-sdk-base@0.9.9
  - @crossmint/wallets-sdk@0.18.5

## 0.7.5

### Patch Changes

- Updated dependencies [da7fbb1]
- Updated dependencies [9ece4b2]
  - @crossmint/wallets-sdk@0.18.4

## 0.7.4

### Patch Changes

- Updated dependencies [8315976]
- Updated dependencies [dcbfab4]
  - @crossmint/wallets-sdk@0.18.3
  - @crossmint/client-sdk-base@1.7.4
  - @crossmint/common-sdk-base@0.9.8
  - @crossmint/client-sdk-auth@1.2.37
  - @crossmint/common-sdk-auth@1.0.59

## 0.7.3

### Patch Changes

- cc7ffd4: Consolidated UI state within base provider.
- Updated dependencies [9386174]
- Updated dependencies [25fbcf1]
  - @crossmint/client-signers@0.1.0
  - @crossmint/wallets-sdk@0.18.2

## 0.7.2

### Patch Changes

- Updated dependencies [2cae54d]
  - @crossmint/client-sdk-base@1.7.3
  - @crossmint/client-sdk-auth@1.2.36
  - @crossmint/common-sdk-auth@1.0.58
  - @crossmint/wallets-sdk@0.18.1

## 0.7.1

### Patch Changes

- Updated dependencies [8fc9ed9]
- Updated dependencies [28e6fd3]
  - @crossmint/wallets-sdk@0.18.0

## 0.7.0

### Minor Changes

- 4ab93e0: Add wallet aliasing

### Patch Changes

- Updated dependencies [4ab93e0]
  - @crossmint/wallets-sdk@0.17.0

## 0.6.9

### Patch Changes

- Updated dependencies [fb1cfdb]
- Updated dependencies [84d2bfd]
  - @crossmint/common-sdk-base@0.9.7
  - @crossmint/wallets-sdk@0.16.2
  - @crossmint/client-sdk-base@1.7.2
  - @crossmint/client-sdk-auth@1.2.35
  - @crossmint/common-sdk-auth@1.0.57

## 0.6.8

### Patch Changes

- Updated dependencies [a2c15a8]
  - @crossmint/wallets-sdk@0.16.1

## 0.6.7

### Patch Changes

- 5d4ecf6: Do not mutate config for createOnLogin prop

## 0.6.6

### Patch Changes

- Updated dependencies [615b84b]
- Updated dependencies [d09fa2c]
  - @crossmint/wallets-sdk@0.16.0

## 0.6.5

### Patch Changes

- 78711c2: Add optional initializeWebView callback prop to CrossmintWalletBaseProviderProps interface to support conditional WebView initialization
- Updated dependencies [1080158]
- Updated dependencies [758d224]
  - @crossmint/wallets-sdk@0.15.1
  - @crossmint/common-sdk-base@0.9.6
  - @crossmint/client-sdk-auth@1.2.34
  - @crossmint/client-sdk-base@1.7.1
  - @crossmint/common-sdk-auth@1.0.56

## 0.6.4

### Patch Changes

- Updated dependencies [105513c]
  - @crossmint/client-sdk-base@1.7.0
  - @crossmint/client-sdk-auth@1.2.33
  - @crossmint/common-sdk-auth@1.0.55

## 0.6.3

### Patch Changes

- Updated dependencies [9812c0c]
  - @crossmint/wallets-sdk@0.15.0

## 0.6.2

### Patch Changes

- 8179d74: Improve render process by using memoization

## 0.6.1

### Patch Changes

- Updated dependencies [635b217]
  - @crossmint/wallets-sdk@0.14.3

## 0.6.0

### Minor Changes

- fe31db3: Consolidated auth logic into CrossmintAuthBaseProvider and refactored platform packages to extend it.

### Patch Changes

- Updated dependencies [fe31db3]
- Updated dependencies [1034e0f]
  - @crossmint/client-sdk-auth@1.2.32
  - @crossmint/client-sdk-window@1.0.5
  - @crossmint/wallets-sdk@0.14.2
  - @crossmint/client-sdk-base@1.6.4
  - @crossmint/common-sdk-auth@1.0.54

## 0.5.39

### Patch Changes

- Updated dependencies [b9fd4ed]
  - @crossmint/client-sdk-window@1.0.4
  - @crossmint/client-sdk-base@1.6.3
  - @crossmint/wallets-sdk@0.14.1

## 0.5.38

### Patch Changes

- Updated dependencies [c18048b]
  - @crossmint/wallets-sdk@0.14.0

## 0.5.37

### Patch Changes

- 0b915b2: Adds support for delegated signers on wallet creation in EVM + Stellar
- Updated dependencies [0b915b2]
  - @crossmint/wallets-sdk@0.13.1

## 0.5.36

### Patch Changes

- Updated dependencies [9a4fa46]
- Updated dependencies [544c9bd]
  - @crossmint/wallets-sdk@0.13.0

## 0.5.35

### Patch Changes

- Updated dependencies [04c5808]
  - @crossmint/common-sdk-base@0.9.5
  - @crossmint/client-sdk-base@1.6.2
  - @crossmint/wallets-sdk@0.12.5

## 0.5.34

### Patch Changes

- 08c2d57: Pass through delegatedSigners on wallet creation
- Updated dependencies [08c2d57]
- Updated dependencies [08c2d57]
  - @crossmint/wallets-sdk@0.12.4

## 0.5.33

### Patch Changes

- Updated dependencies [7338667]
- Updated dependencies [ecce8c1]
  - @crossmint/client-signers@0.0.20
  - @crossmint/wallets-sdk@0.12.3

## 0.5.32

### Patch Changes

- bae4c29: Deprecated customAuth in favor of setJwt

## 0.5.31

### Patch Changes

- Updated dependencies [d1fa5c0]
  - @crossmint/client-signers@0.0.19
  - @crossmint/wallets-sdk@0.12.2

## 0.5.30

### Patch Changes

- Updated dependencies [f179ab8]
  - @crossmint/wallets-sdk@0.12.1

## 0.5.29

### Patch Changes

- Updated dependencies [96d002e]
  - @crossmint/wallets-sdk@0.12.0

## 0.5.28

### Patch Changes

- Updated dependencies [2be90b6]
- Updated dependencies [3da3b1c]
  - @crossmint/common-sdk-base@0.9.4
  - @crossmint/wallets-sdk@0.11.9
  - @crossmint/client-sdk-base@1.6.1

## 0.5.27

### Patch Changes

- 6546b1b: Add plugins to stellar smart wallets
- Updated dependencies [6546b1b]
  - @crossmint/wallets-sdk@0.11.8

## 0.5.26

### Patch Changes

- Updated dependencies [9a1bc3b]
  - @crossmint/wallets-sdk@0.11.7

## 0.5.25

### Patch Changes

- Updated dependencies [40917df]
  - @crossmint/client-sdk-base@1.6.0

## 0.5.24

### Patch Changes

- Updated dependencies [bd70d30]
  - @crossmint/wallets-sdk@0.11.6

## 0.5.23

### Patch Changes

- Updated dependencies [4728def]
  - @crossmint/wallets-sdk@0.11.5

## 0.5.22

### Patch Changes

- Updated dependencies [6960177]
  - @crossmint/common-sdk-base@0.9.3
  - @crossmint/client-sdk-base@1.5.18
  - @crossmint/wallets-sdk@0.11.4

## 0.5.21

### Patch Changes

- Updated dependencies [6559e0c]
- Updated dependencies [52791f9]
  - @crossmint/wallets-sdk@0.11.3
  - @crossmint/client-sdk-base@1.5.17
  - @crossmint/common-sdk-base@0.9.2

## 0.5.20

### Patch Changes

- 74a6281: Stellar SDK support
- Updated dependencies [74a6281]
  - @crossmint/common-sdk-base@0.9.1
  - @crossmint/wallets-sdk@0.11.2
  - @crossmint/client-sdk-base@1.5.16

## 0.5.19

### Patch Changes

- Updated dependencies [2ee5dd6]
  - @crossmint/wallets-sdk@0.11.1

## 0.5.18

### Patch Changes

- Updated dependencies [bb25455]
- Updated dependencies [bb25455]
  - @crossmint/common-sdk-base@0.9.0
  - @crossmint/wallets-sdk@0.11.0
  - @crossmint/client-sdk-base@1.5.15

## 0.5.17

### Patch Changes

- Updated dependencies [da46b20]
- Updated dependencies [2ad2a06]
  - @crossmint/wallets-sdk@0.10.17
  - @crossmint/client-sdk-window@1.0.3
  - @crossmint/client-sdk-base@1.5.14

## 0.5.16

### Patch Changes

- Updated dependencies [5b2b5bf]
- Updated dependencies [c13d001]
  - @crossmint/wallets-sdk@0.10.16

## 0.5.15

### Patch Changes

- 4ea912c: SMS signer
- Updated dependencies [4ea912c]
- Updated dependencies [4ea912c]
  - @crossmint/common-sdk-base@0.8.5
  - @crossmint/wallets-sdk@0.10.15
  - @crossmint/client-sdk-base@1.5.13

## 0.5.14

### Patch Changes

- Updated dependencies [deff029]
- Updated dependencies [220e9c9]
  - @crossmint/client-sdk-window@1.0.2
  - @crossmint/client-sdk-base@1.5.12
  - @crossmint/wallets-sdk@0.10.14

## 0.5.13

### Patch Changes

- Updated dependencies [99171e9]
- Updated dependencies [689e639]
- Updated dependencies [b573834]
  - @crossmint/client-sdk-window@1.0.1
  - @crossmint/client-sdk-base@1.5.11
  - @crossmint/wallets-sdk@0.10.13

## 0.5.12

### Patch Changes

- Updated dependencies [fa8da3f]
- Updated dependencies [fa12984]
  - @crossmint/common-sdk-base@0.8.4
  - @crossmint/wallets-sdk@0.10.12
  - @crossmint/client-sdk-base@1.5.10

## 0.5.11

### Patch Changes

- Updated dependencies [174d730]
- Updated dependencies [b4fa1ce]
  - @crossmint/client-sdk-base@1.5.9
  - @crossmint/common-sdk-base@0.8.3
  - @crossmint/wallets-sdk@0.10.11

## 0.5.10

### Patch Changes

- 21ed41d: Fix bug in getOrCreateWallet
- Updated dependencies [21ed41d]
  - @crossmint/wallets-sdk@0.10.10

## 0.5.9

### Patch Changes

- Updated dependencies [b791894]
- Updated dependencies [d567616]
  - @crossmint/wallets-sdk@0.10.9

## 0.5.8

### Patch Changes

- 16a6705: Pass owner prop through wallet instance
- Updated dependencies [61d4d7d]
- Updated dependencies [6e2ff2e]
- Updated dependencies [16a6705]
  - @crossmint/wallets-sdk@0.10.8

## 0.5.7

### Patch Changes

- 6a342c4: Move \_handshakeParent from signer to options config and rename to clientTEEConnection
- dabb284: Fix createOnLogin wallet types based on chain
- Updated dependencies [daaf328]
- Updated dependencies [6a342c4]
- Updated dependencies [dabb284]
  - @crossmint/wallets-sdk@0.10.7
  - @crossmint/common-sdk-base@0.8.2
  - @crossmint/client-sdk-base@1.5.8

## 0.5.6

### Patch Changes

- Updated dependencies [583757c]
  - @crossmint/wallets-sdk@0.10.6

## 0.5.5

### Patch Changes

- Updated dependencies [38abd83]
- Updated dependencies [38abd83]
- Updated dependencies [ba8495c]
  - @crossmint/wallets-sdk@0.10.5
  - @crossmint/common-sdk-base@0.8.1
  - @crossmint/client-signers@0.0.18
  - @crossmint/client-sdk-base@1.5.7

## 0.5.4

### Patch Changes

- Updated dependencies [d14b8bc]
  - @crossmint/wallets-sdk@0.10.4

## 0.5.3

### Patch Changes

- Updated dependencies [4bd3d5b]
  - @crossmint/wallets-sdk@0.10.3

## 0.5.2

### Patch Changes

- Updated dependencies [e8e84bd]
  - @crossmint/wallets-sdk@0.10.2

## 0.5.1

### Patch Changes

- Updated dependencies [ffb2d11]
- Updated dependencies [ac903cd]
- Updated dependencies [934aed9]
- Updated dependencies [b5c13a7]
- Updated dependencies [f1653dd]
- Updated dependencies [fe10244]
  - @crossmint/wallets-sdk@0.10.1
  - @crossmint/client-signers@0.0.17

## 0.5.0

### Minor Changes

- 9481d6c: Add consolidated wallet providers and hooks as base implementation

### Patch Changes

- Updated dependencies [9481d6c]
- Updated dependencies [9481d6c]
  - @crossmint/common-sdk-base@0.8.0
  - @crossmint/wallets-sdk@0.10.0
  - @crossmint/client-sdk-base@1.5.6

## 0.4.6

### Patch Changes

- d924fda: Support new extension-id header to run in Browser Extensions
- Updated dependencies [d924fda]
  - @crossmint/common-sdk-base@0.7.2
  - @crossmint/client-sdk-base@1.5.5
  - @crossmint/wallets-sdk@0.9.6

## 0.4.5

### Patch Changes

- Updated dependencies [030c56e]
  - @crossmint/wallets-sdk@0.9.5

## 0.4.4

### Patch Changes

- 039759d: Makes getOrCreateWallet return the wallet instance

## 0.4.3

### Patch Changes

- 34d723f: Updates to crossmint.customAuth and handles logout properly
- Updated dependencies [34d723f]
- Updated dependencies [34d723f]
  - @crossmint/common-sdk-base@0.7.1
  - @crossmint/wallets-sdk@0.9.4
  - @crossmint/client-sdk-base@1.5.4

## 0.4.2

### Patch Changes

- Updated dependencies [bc85816]
  - @crossmint/wallets-sdk@0.9.3

## 0.4.1

### Patch Changes

- f49fba5: Renamed type Permission to DelegatedSigner
- Updated dependencies [ec09eb6]
- Updated dependencies [39b73aa]
- Updated dependencies [bf146b1]
- Updated dependencies [f49fba5]
  - @crossmint/wallets-sdk@0.9.2

## 0.4.0

### Minor Changes

- fc6ed7c: type CreateOnLogin.signer is now marked as a mandatory field

### Patch Changes

- f46d3d7: experimental_setCustomAuth in crossmint instance and use user.email for email signer
- Updated dependencies [f46d3d7]
- Updated dependencies [f46d3d7]
- Updated dependencies [fc6ed7c]
  - @crossmint/common-sdk-base@0.7.0
  - @crossmint/wallets-sdk@0.9.1
  - @crossmint/client-sdk-base@1.5.3

## 0.3.0

### Minor Changes

- d081ac9: Integrated wallet SDK changes for version 2.5 with improved performance and simplified API

### Patch Changes

- Updated dependencies [d081ac9]
- Updated dependencies [d081ac9]
  - @crossmint/wallets-sdk@0.9.0
  - @crossmint/common-sdk-base@0.6.0
  - @crossmint/client-sdk-base@1.5.2

## 0.2.16

### Patch Changes

- Updated dependencies [8e4d900]
  - @crossmint/common-sdk-base@0.5.1
  - @crossmint/client-sdk-base@1.5.1
  - @crossmint/wallets-sdk@0.8.1

## 0.2.15

### Patch Changes

- Updated dependencies [e597884]
  - @crossmint/client-sdk-base@1.5.0
  - @crossmint/common-sdk-base@0.5.0
  - @crossmint/wallets-sdk@0.8.0

## 0.2.14

### Patch Changes

- 6c50129: Avoid updating state unnecessarily

## 0.2.13

### Patch Changes

- Updated dependencies [edc4198]
  - @crossmint/common-sdk-base@0.4.2
  - @crossmint/client-sdk-base@1.4.21
  - @crossmint/wallets-sdk@0.7.7

## 0.2.12

### Patch Changes

- Updated dependencies [150a68a]
- Updated dependencies [150a68a]
  - @crossmint/wallets-sdk@0.7.6
  - @crossmint/common-sdk-base@0.4.1
  - @crossmint/client-sdk-base@1.4.20

## 0.2.11

### Patch Changes

- 1921ada: Refactor to imitate onAuthRequired that will be in wallets sdk
- 1921ada: Expose setState for wallets

## 0.2.10

### Patch Changes

- Updated dependencies [e24643c]
  - @crossmint/client-sdk-base@1.4.19
  - @crossmint/wallets-sdk@0.7.5

## 0.2.9

### Patch Changes

- @crossmint/wallets-sdk@0.7.4

## 0.2.8

### Patch Changes

- @crossmint/client-sdk-base@1.4.18
- @crossmint/wallets-sdk@0.7.3

## 0.2.7

### Patch Changes

- @crossmint/wallets-sdk@0.7.2

## 0.2.6

### Patch Changes

- Updated dependencies [dd64400]
  - @crossmint/wallets-sdk@0.7.1

## 0.2.5

### Patch Changes

- Updated dependencies [487d336]
  - @crossmint/wallets-sdk@0.7.0

## 0.2.4

### Patch Changes

- Updated dependencies [8cb19bf]
  - @crossmint/wallets-sdk@0.6.0

## 0.2.3

### Patch Changes

- Updated dependencies [f729711]
  - @crossmint/wallets-sdk@0.5.3

## 0.2.2

### Patch Changes

- d177723: Fix issue when signing with backpack for solana smart wallets transactions
- Updated dependencies [d177723]
  - @crossmint/wallets-sdk@0.5.2

## 0.2.1

### Patch Changes

- 58b967e: Simplified wallet provider
- Updated dependencies [58b967e]
  - @crossmint/wallets-sdk@0.5.1

## 0.2.0

### Minor Changes

- 89deaad: Add app id to crossmint object

### Patch Changes

- Updated dependencies [89deaad]
- Updated dependencies [fcf3c21]
  - @crossmint/common-sdk-base@0.4.0
  - @crossmint/wallets-sdk@0.5.0
  - @crossmint/client-sdk-base@1.4.17

## 0.1.1

### Patch Changes

- Updated dependencies [30841fa]
  - @crossmint/wallets-sdk@0.4.4

## 0.1.0

### Minor Changes

- 0175422: Initial release

### Patch Changes

- Updated dependencies [0175422]
  - @crossmint/wallets-sdk@0.4.3
