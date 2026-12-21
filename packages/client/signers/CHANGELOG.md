# @crossmint/client-signers

## 0.3.2

### Patch Changes

- 8abf100: Upgrade zod from 3.22.4 to 4.6.7 (GHSA-mrhx-c7xc-m3w5).

## 0.3.1

### Patch Changes

- 0ec6bcd: Tell the signer frame which recovery method a request is for.

  The signer frame stores one key per device and user. After onboarding a phone recovery method, selecting an
  email recovery method on the same device made the frame report `ready`, skip the OTP, and sign with the
  phone-derived key, which the API rejected with `Invalid signature for signer email:...`.

  `@crossmint/wallets-sdk` now sends the selected recovery method's `authId` on `get-status` and `sign`, so a
  frame that tracks the recovery method per device can request onboarding for the selected one instead of
  signing with another method's key.

  `@crossmint/client-signers` adds the optional `authId` to the `get-status` and `sign` request payloads.

## 0.3.0

### Minor Changes

- 08b4f7b: Added a `channel` option to the phone signer `start-onboarding` flow so OTPs can be delivered via WhatsApp as well as SMS.

## 0.2.1

### Patch Changes

- d224bb0: Add fields needed for our export flow

## 0.2.0

### Minor Changes

- 709cbd4: Add key export event reporting: new `onExport` callback prop on `ExportPrivateKeyButton` (React and React Native), `event:key-exported` outbound event schema, and listener wiring in NCS signer.

## 0.1.2

### Patch Changes

- 25ad566: Updates dependencies

## 0.1.1

### Patch Changes

- 978420c: Updates React to patched version

## 0.1.0

### Minor Changes

- 25fbcf1: Removes unused get-attestation event

### Patch Changes

- 9386174: Add IndexedDB fatal error recovery with automatic WebView reload and retry. Implements typed error codes (SignerErrorCode.IndexedDbFatal) and opt-in recovery options in WebViewParent for handling fatal IndexedDB errors.

## 0.0.20

### Patch Changes

- 7338667: Separates export-signer event so it can be used in a separate frame page

## 0.0.19

### Patch Changes

- d1fa5c0: Adds export-signer event for export frame

## 0.0.18

### Patch Changes

- ba8495c: Fixed iframe url mapper for local development

## 0.0.17

### Patch Changes

- fe10244: Production and staging signer urls

## 0.0.16

### Patch Changes

- f27237a: NCS: add export-keys event

## 0.0.15

### Patch Changes

- 660e538: Adapt event interface (NCS)

## 0.0.14

### Patch Changes

- 73cbe5b: NCS: Rename events

## 0.0.13

### Patch Changes

- 1586365: NCS: Add Hex as encoding

## 0.0.12

### Patch Changes

- e457da9: Minor type fix

## 0.0.11

### Patch Changes

- db41c76: Adapting events payloads

## 0.0.10

### Patch Changes

- e25ed59: Schema update

## 0.0.9

### Patch Changes

- 01dd7af: Add get status event

## 0.0.8

### Patch Changes

- dc5d24d: Unifying Solana NCS signatures

## 0.0.7

### Patch Changes

- 99bfc83: Add new sign event

## 0.0.6

### Patch Changes

- 953df23: Adapting events
- 953df23: Small fix

## 0.0.5

### Patch Changes

- 8ea8875: Adapting events

## 0.0.4

### Patch Changes

- db1fca8: Remove device from iframe payload

## 0.0.3

### Patch Changes

- 82d4f4c: Events

## 0.0.2

### Patch Changes

- 183a220: Tweak events

## 0.0.1

### Patch Changes

- 0b3671c: Starting package and adding events schemas
