# @crossmint/client-sdk-smart-wallet

## 0.3.98

### Patch Changes

- Updated dependencies [0f38958]
  - @crossmint/client-sdk-base@5.5.0

## 0.3.97

### Patch Changes

- Updated dependencies [2c57e32]
  - @crossmint/common-sdk-base@0.14.0
  - @crossmint/client-sdk-base@5.4.3

## 0.3.96

### Patch Changes

- Updated dependencies [cc6549c]
  - @crossmint/common-sdk-base@0.13.8
  - @crossmint/client-sdk-base@5.4.2

## 0.3.95

### Patch Changes

- Updated dependencies [e0655ed]
- Updated dependencies [8abf100]
  - @crossmint/common-sdk-base@0.13.7
  - @crossmint/client-sdk-base@5.4.1

## 0.3.94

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
  - @crossmint/client-sdk-base@5.4.0

## 0.3.93

### Patch Changes

- Updated dependencies [61b5f6b]
  - @crossmint/client-sdk-base@5.3.1

## 0.3.92

### Patch Changes

- Updated dependencies [01bd7e4]
  - @crossmint/client-sdk-base@5.3.0

## 0.3.91

### Patch Changes

- Updated dependencies [b0c2af7]
  - @crossmint/common-sdk-base@0.13.5
  - @crossmint/client-sdk-base@5.2.2

## 0.3.90

### Patch Changes

- Updated dependencies [a089de2]
  - @crossmint/common-sdk-base@0.13.4
  - @crossmint/client-sdk-base@5.2.1

## 0.3.89

### Patch Changes

- Updated dependencies [c63b063]
- Updated dependencies [8141911]
  - @crossmint/client-sdk-base@5.2.0

## 0.3.88

### Patch Changes

- Updated dependencies [95d83ab]
  - @crossmint/client-sdk-base@5.1.0

## 0.3.87

### Patch Changes

- Updated dependencies [a55b5e4]
  - @crossmint/client-sdk-base@5.0.0

## 0.3.86

### Patch Changes

- Updated dependencies [225e9e9]
- Updated dependencies [cd18fde]
  - @crossmint/common-sdk-base@0.13.3
  - @crossmint/client-sdk-base@4.8.0

## 0.3.85

### Patch Changes

- Updated dependencies [d3b62df]
  - @crossmint/common-sdk-base@0.13.2
  - @crossmint/client-sdk-base@4.7.2

## 0.3.84

### Patch Changes

- Updated dependencies [77b8398]
- Updated dependencies [9b0c0cc]
- Updated dependencies [d170b2d]
  - @crossmint/common-sdk-base@0.13.1
  - @crossmint/client-sdk-base@4.7.1

## 0.3.83

### Patch Changes

- c138095: `signTypedData` no longer sends `isSmartWalletSignature: false`, which the signatures API now rejects. It returns the wallet's output signature, an ERC-6492 smart wallet signature, instead of the admin signer's raw signature.
- Updated dependencies [7c5ece0]
- Updated dependencies [712a06a]
- Updated dependencies [754047d]
- Updated dependencies [ac38a8a]
  - @crossmint/client-sdk-base@4.7.0

## 0.3.82

### Patch Changes

- Updated dependencies [9705007]
  - @crossmint/client-sdk-base@4.6.1

## 0.3.81

### Patch Changes

- Updated dependencies [0be2c42]
  - @crossmint/client-sdk-base@4.6.0

## 0.3.80

### Patch Changes

- Updated dependencies [0ee57ff]
- Updated dependencies [8441595]
- Updated dependencies [3b7b27b]
  - @crossmint/common-sdk-base@0.13.0
  - @crossmint/client-sdk-base@4.5.0

## 0.3.79

### Patch Changes

- 773ce20: Update the React checkout wallet connectors and chain dependencies to reduce vulnerable transitive dependencies in consumer installations. Upgrade Dynamic to the version 4 LTS security update, Sui within version 1, and viem within version 2 without changing the SDK's public API.
- Updated dependencies [773ce20]
- Updated dependencies [2ed2e02]
  - @crossmint/common-sdk-base@0.12.5
  - @crossmint/client-sdk-base@4.4.0

## 0.3.78

### Patch Changes

- Updated dependencies [4ab8408]
- Updated dependencies [523fa26]
  - @crossmint/client-sdk-base@4.3.0
  - @crossmint/common-sdk-base@0.12.4

## 0.3.77

### Patch Changes

- Updated dependencies [bc9f0b4]
- Updated dependencies [e7905a8]
  - @crossmint/common-sdk-base@0.12.3
  - @crossmint/client-sdk-base@4.2.0

## 0.3.76

### Patch Changes

- Updated dependencies [003bee1]
- Updated dependencies [bb9ccf4]
- Updated dependencies [2bdb870]
- Updated dependencies [74249cc]
- Updated dependencies [b357d97]
- Updated dependencies [07b7a8c]
- Updated dependencies [3cecef1]
  - @crossmint/client-sdk-base@4.1.0
  - @crossmint/common-sdk-base@0.12.2

## 0.3.75

### Patch Changes

- Updated dependencies [ddd0089]
- Updated dependencies [6f5e26e]
  - @crossmint/client-sdk-base@4.0.0
  - @crossmint/common-sdk-base@0.12.1

## 0.3.74

### Patch Changes

- Updated dependencies [0db7d3f]
  - @crossmint/common-sdk-base@0.12.0
  - @crossmint/client-sdk-base@3.0.1

## 0.3.73

### Patch Changes

- Updated dependencies [ac0d6ad]
  - @crossmint/client-sdk-base@3.0.0

## 0.3.72

### Patch Changes

- Updated dependencies [65841c5]
  - @crossmint/client-sdk-base@2.9.0

## 0.3.71

### Patch Changes

- Updated dependencies [cfa9710]
- Updated dependencies [a8b6b60]
  - @crossmint/client-sdk-base@2.8.0

## 0.3.70

### Patch Changes

- Updated dependencies [74f6176]
  - @crossmint/client-sdk-base@2.7.0

## 0.3.69

### Patch Changes

- Updated dependencies [4028c8b]
  - @crossmint/client-sdk-base@2.6.0

## 0.3.68

### Patch Changes

- Updated dependencies [e3f04e6]
- Updated dependencies [9604fec]
  - @crossmint/common-sdk-base@0.11.0
  - @crossmint/client-sdk-base@2.5.1

## 0.3.67

### Patch Changes

- Updated dependencies [02b275e]
  - @crossmint/client-sdk-base@2.5.0

## 0.3.66

### Patch Changes

- Updated dependencies [8589cc6]
  - @crossmint/common-sdk-base@0.10.2
  - @crossmint/client-sdk-base@2.4.2

## 0.3.65

### Patch Changes

- Updated dependencies [4be967b]
  - @crossmint/client-sdk-base@2.4.1

## 0.3.64

### Patch Changes

- Updated dependencies [37d0cce]
  - @crossmint/client-sdk-base@2.4.0

## 0.3.63

### Patch Changes

- Updated dependencies [dd7bc0c]
  - @crossmint/common-sdk-base@0.10.1
  - @crossmint/client-sdk-base@2.3.5

## 0.3.62

### Patch Changes

- @crossmint/client-sdk-base@2.3.4

## 0.3.61

### Patch Changes

- Updated dependencies [66afdd1]
  - @crossmint/client-sdk-base@2.3.3

## 0.3.60

### Patch Changes

- Updated dependencies [c5de4b9]
  - @crossmint/client-sdk-base@2.3.2

## 0.3.59

### Patch Changes

- Updated dependencies [79d0e8f]
  - @crossmint/client-sdk-base@2.3.1

## 0.3.58

### Patch Changes

- Updated dependencies [11f2089]
  - @crossmint/client-sdk-base@2.3.0

## 0.3.57

### Patch Changes

- fc14bbf: Include README.md in published npm packages

  The `files` field in package.json was missing `README.md`, which prevented READMEs from appearing on npm package pages.

## 0.3.56

### Patch Changes

- Updated dependencies [76099c7]
  - @crossmint/client-sdk-base@2.2.0

## 0.3.55

### Patch Changes

- Updated dependencies [2a63ea6]
  - @crossmint/client-sdk-base@2.1.0

## 0.3.54

### Patch Changes

- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
  - @crossmint/common-sdk-base@0.10.0
  - @crossmint/client-sdk-base@2.0.3

## 0.3.54-beta.1

### Patch Changes

- Updated dependencies [4e5bc75]
  - @crossmint/common-sdk-base@0.10.0-beta.1
  - @crossmint/client-sdk-base@2.0.3-beta.1

## 0.3.54-beta.0

### Patch Changes

- Updated dependencies [9b9f9db]
  - @crossmint/common-sdk-base@0.10.0-beta.0
  - @crossmint/client-sdk-base@2.0.3-beta.0

## 0.3.54

### Patch Changes

- Updated dependencies [402001f]
  - @crossmint/client-sdk-base@2.1.0

## 0.3.53

### Patch Changes

- Updated dependencies [ec44b25]
  - @crossmint/common-sdk-base@0.9.20
  - @crossmint/client-sdk-base@2.0.2

## 0.3.52

### Patch Changes

- Updated dependencies [803e351]
  - @crossmint/common-sdk-base@0.9.19
  - @crossmint/client-sdk-base@2.0.1

## 0.3.51

### Patch Changes

- Updated dependencies [25e989f]
- Updated dependencies [f5bcec1]
  - @crossmint/client-sdk-base@2.0.0
  - @crossmint/common-sdk-base@0.9.18

## 0.3.50

### Patch Changes

- Updated dependencies [27194e5]
- Updated dependencies [4dc0dbf]
  - @crossmint/common-sdk-base@0.9.17
  - @crossmint/client-sdk-base@1.7.14

## 0.3.49

### Patch Changes

- Updated dependencies [4eb0dc6]
  - @crossmint/common-sdk-base@0.9.16
  - @crossmint/client-sdk-base@1.7.13

## 0.3.48

### Patch Changes

- Updated dependencies [944f239]
  - @crossmint/common-sdk-base@0.9.15
  - @crossmint/client-sdk-base@1.7.12

## 0.3.47

### Patch Changes

- Updated dependencies [e8e63c0]
  - @crossmint/common-sdk-base@0.9.14
  - @crossmint/client-sdk-base@1.7.11

## 0.3.46

### Patch Changes

- Updated dependencies [74009b1]
  - @crossmint/client-sdk-base@1.7.10

## 0.3.45

### Patch Changes

- Updated dependencies [a4dee5e]
  - @crossmint/common-sdk-base@0.9.13
  - @crossmint/client-sdk-base@1.7.9

## 0.3.44

### Patch Changes

- Updated dependencies [b6e4d15]
  - @crossmint/common-sdk-base@0.9.12
  - @crossmint/client-sdk-base@1.7.8

## 0.3.43

### Patch Changes

- Updated dependencies [be241bd]
  - @crossmint/common-sdk-base@0.9.11
  - @crossmint/client-sdk-base@1.7.7

## 0.3.42

### Patch Changes

- 25ad566: Updates dependencies
- Updated dependencies [e973bc2]
- Updated dependencies [25ad566]
  - @crossmint/common-sdk-base@0.9.10
  - @crossmint/client-sdk-base@1.7.6

## 0.3.41

### Patch Changes

- 978420c: Updates React to patched version
- Updated dependencies [978420c]
  - @crossmint/client-sdk-base@1.7.5
  - @crossmint/common-sdk-base@0.9.9

## 0.3.40

### Patch Changes

- Updated dependencies [dcbfab4]
  - @crossmint/client-sdk-base@1.7.4
  - @crossmint/common-sdk-base@0.9.8

## 0.3.39

### Patch Changes

- Updated dependencies [2cae54d]
  - @crossmint/client-sdk-base@1.7.3

## 0.3.38

### Patch Changes

- Updated dependencies [fb1cfdb]
- Updated dependencies [84d2bfd]
  - @crossmint/common-sdk-base@0.9.7
  - @crossmint/client-sdk-base@1.7.2

## 0.3.37

### Patch Changes

- Updated dependencies [1080158]
  - @crossmint/common-sdk-base@0.9.6
  - @crossmint/client-sdk-base@1.7.1

## 0.3.36

### Patch Changes

- Updated dependencies [105513c]
  - @crossmint/client-sdk-base@1.7.0

## 0.3.35

### Patch Changes

- @crossmint/client-sdk-base@1.6.4

## 0.3.34

### Patch Changes

- @crossmint/client-sdk-base@1.6.3

## 0.3.33

### Patch Changes

- Updated dependencies [04c5808]
  - @crossmint/common-sdk-base@0.9.5
  - @crossmint/client-sdk-base@1.6.2

## 0.3.32

### Patch Changes

- Updated dependencies [2be90b6]
  - @crossmint/common-sdk-base@0.9.4
  - @crossmint/client-sdk-base@1.6.1

## 0.3.31

### Patch Changes

- Updated dependencies [40917df]
  - @crossmint/client-sdk-base@1.6.0

## 0.3.30

### Patch Changes

- Updated dependencies [6960177]
  - @crossmint/common-sdk-base@0.9.3
  - @crossmint/client-sdk-base@1.5.18

## 0.3.29

### Patch Changes

- Updated dependencies [52791f9]
  - @crossmint/client-sdk-base@1.5.17
  - @crossmint/common-sdk-base@0.9.2

## 0.3.28

### Patch Changes

- 74a6281: Stellar SDK support
- Updated dependencies [74a6281]
  - @crossmint/common-sdk-base@0.9.1
  - @crossmint/client-sdk-base@1.5.16

## 0.3.27

### Patch Changes

- Updated dependencies [bb25455]
- Updated dependencies [bb25455]
  - @crossmint/common-sdk-base@0.9.0
  - @crossmint/client-sdk-base@1.5.15

## 0.3.26

### Patch Changes

- @crossmint/client-sdk-base@1.5.14

## 0.3.25

### Patch Changes

- Updated dependencies [4ea912c]
  - @crossmint/common-sdk-base@0.8.5
  - @crossmint/client-sdk-base@1.5.13

## 0.3.24

### Patch Changes

- @crossmint/client-sdk-base@1.5.12

## 0.3.23

### Patch Changes

- @crossmint/client-sdk-base@1.5.11

## 0.3.22

### Patch Changes

- Updated dependencies [fa8da3f]
  - @crossmint/common-sdk-base@0.8.4
  - @crossmint/client-sdk-base@1.5.10

## 0.3.21

### Patch Changes

- Updated dependencies [174d730]
  - @crossmint/client-sdk-base@1.5.9
  - @crossmint/common-sdk-base@0.8.3

## 0.3.20

### Patch Changes

- Updated dependencies [dabb284]
  - @crossmint/common-sdk-base@0.8.2
  - @crossmint/client-sdk-base@1.5.8

## 0.3.19

### Patch Changes

- Updated dependencies [38abd83]
  - @crossmint/common-sdk-base@0.8.1
  - @crossmint/client-sdk-base@1.5.7

## 0.3.18

### Patch Changes

- Updated dependencies [9481d6c]
  - @crossmint/common-sdk-base@0.8.0
  - @crossmint/client-sdk-base@1.5.6

## 0.3.17

### Patch Changes

- Updated dependencies [d924fda]
  - @crossmint/common-sdk-base@0.7.2
  - @crossmint/client-sdk-base@1.5.5

## 0.3.16

### Patch Changes

- Updated dependencies [34d723f]
  - @crossmint/common-sdk-base@0.7.1
  - @crossmint/client-sdk-base@1.5.4

## 0.3.15

### Patch Changes

- f46d3d7: Uses createCrossmint to create the crossmint instance
- Updated dependencies [f46d3d7]
  - @crossmint/common-sdk-base@0.7.0
  - @crossmint/client-sdk-base@1.5.3

## 0.3.14

### Patch Changes

- Updated dependencies [d081ac9]
  - @crossmint/common-sdk-base@0.6.0
  - @crossmint/client-sdk-base@1.5.2

## 0.3.13

### Patch Changes

- Updated dependencies [8e4d900]
  - @crossmint/common-sdk-base@0.5.1
  - @crossmint/client-sdk-base@1.5.1

## 0.3.12

### Patch Changes

- Updated dependencies [e597884]
  - @crossmint/client-sdk-base@1.5.0
  - @crossmint/common-sdk-base@0.5.0

## 0.3.11

### Patch Changes

- Updated dependencies [edc4198]
  - @crossmint/common-sdk-base@0.4.2
  - @crossmint/client-sdk-base@1.4.21

## 0.3.10

### Patch Changes

- Updated dependencies [150a68a]
  - @crossmint/common-sdk-base@0.4.1
  - @crossmint/client-sdk-base@1.4.20

## 0.3.9

### Patch Changes

- Updated dependencies [e24643c]
  - @crossmint/client-sdk-base@1.4.19

## 0.3.8

### Patch Changes

- @crossmint/client-sdk-base@1.4.18

## 0.3.7

### Patch Changes

- 2e43147: Use public RPCs

## 0.3.6

### Patch Changes

- Updated dependencies [89deaad]
  - @crossmint/common-sdk-base@0.4.0
  - @crossmint/client-sdk-base@1.4.17

## 0.3.5

### Patch Changes

- Updated dependencies [b9bf059]
  - @crossmint/client-sdk-base@1.4.16

## 0.3.4

### Patch Changes

- Updated dependencies [952630a]
  - @crossmint/common-sdk-base@0.3.4
  - @crossmint/client-sdk-base@1.4.15

## 0.3.3

### Patch Changes

- Updated dependencies [4702bda]
  - @crossmint/common-sdk-base@0.3.3
  - @crossmint/client-sdk-base@1.4.14

## 0.3.2

### Patch Changes

- Updated dependencies [3f9d7bc]
  - @crossmint/client-sdk-base@1.4.13

## 0.3.1

### Patch Changes

- 063ae65: Upgrade dynamic to v4
- Updated dependencies [063ae65]
  - @crossmint/client-sdk-base@1.4.12

## 0.3.0

### Minor Changes

- 27f230f: fixed passkey prompts and wallet persistence

## 0.2.0

### Minor Changes

- 98d8197: - use Wallet API internally
  - passkey credential generation
  - custom errors

## 0.1.36

### Patch Changes

- @crossmint/client-sdk-base@1.4.11

## 0.1.35

### Patch Changes

- Updated dependencies [c83894c]
  - @crossmint/client-sdk-base@1.4.10

## 0.1.34

### Patch Changes

- Updated dependencies [5cf34dd]
  - @crossmint/client-sdk-base@1.4.9

## 0.1.33

### Patch Changes

- Updated dependencies [940add8]
  - @crossmint/common-sdk-base@0.3.2
  - @crossmint/client-sdk-base@1.4.8

## 0.1.32

### Patch Changes

- Updated dependencies [5b05a67]
  - @crossmint/client-sdk-base@1.4.7

## 0.1.31

### Patch Changes

- Updated dependencies [9c244a3]
  - @crossmint/client-sdk-base@1.4.6

## 0.1.30

### Patch Changes

- Updated dependencies [345cdc3]
  - @crossmint/client-sdk-base@1.4.5

## 0.1.29

### Patch Changes

- 75f80cf: revert: pnpm catalog
- Updated dependencies [75f80cf]
  - @crossmint/client-sdk-base@1.4.4

## 0.1.28

### Patch Changes

- Updated dependencies [b9041e2]
  - @crossmint/client-sdk-base@1.4.3

## 0.1.27

### Patch Changes

- Updated dependencies [32e9c60]
  - @crossmint/client-sdk-base@1.4.2

## 0.1.26

### Patch Changes

- e267c9f: chore: remove source maps
- Updated dependencies [e267c9f]
  - @crossmint/client-sdk-base@1.4.1
  - @crossmint/common-sdk-base@0.3.1

## 0.1.25

### Patch Changes

- Updated dependencies [548c4d9]
  - @crossmint/client-sdk-base@1.4.0

## 0.1.24

### Patch Changes

- Updated dependencies [d072a64]
  - @crossmint/client-sdk-base@1.3.4

## 0.1.23

### Patch Changes

- Updated dependencies [6ab0ac1]
  - @crossmint/client-sdk-base@1.3.3

## 0.1.22

### Patch Changes

- Updated dependencies [e30569f]
- Updated dependencies [ea8ce4d]
- Updated dependencies [8f738d0]
  - @crossmint/client-sdk-base@1.3.2
  - @crossmint/common-sdk-base@0.3.0

## 0.1.21

### Patch Changes

- Updated dependencies [2c7561c]
  - @crossmint/client-sdk-base@1.3.1

## 0.1.20

### Patch Changes

- Updated dependencies [88a801d]
  - @crossmint/client-sdk-base@1.3.0

## 0.1.19

### Patch Changes

- eff943c: Added wallet passkey prompts

## 0.1.18

### Patch Changes

- Updated dependencies [584cd20]
  - @crossmint/common-sdk-base@0.2.0
  - @crossmint/client-sdk-base@1.2.8

## 0.1.17

### Patch Changes

- e8a4dec: grab package version dynamically

## 0.1.16

### Patch Changes

- 08177a6: Strip transferToken function
- Updated dependencies [08177a6]
  - @crossmint/client-sdk-base@1.2.7

## 0.1.15

### Patch Changes

- df3b150: rename `EOASigner` => `ExternalSigner`

## 0.1.14

### Patch Changes

- 77d1846: Export `executeContract` errors

## 0.1.13

### Patch Changes

- f80e488: allow auth and wallet providers to use all smart wallet supported chains. Rename smart wallet SDK chain export.
- d69cf70: Added chain <> env validation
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

- 910403e: - **@crossmint/client-sdk-smart-wallet**: Fixed an issue where checking if running on the client was done too early, causing issues with Next.js. Moved the check to a function call instead.
  - **@crossmint/client-sdk-react-ui**: Updated React version to ^18.3.0.
  - **@crossmint/client-sdk-auth-core**: Updated React version to ^18.3.0. Fixed a hydration error when rendering the auth modal.
- Updated dependencies [30f42da]
- Updated dependencies [456daec]
  - @crossmint/client-sdk-base@1.2.6
  - @crossmint/common-sdk-base@0.1.4

## 0.1.12

### Patch Changes

- Updated dependencies [3865983]
  - @crossmint/common-sdk-base@0.1.3
  - @crossmint/client-sdk-base@1.2.5

## 0.1.11

### Patch Changes

- Updated dependencies [f8f0c66]
  - @crossmint/client-sdk-base@1.2.4

## 0.1.10

### Patch Changes

- 4c5d88b: Added executeContract method to EVMSmartWallet

## 0.1.9

### Patch Changes

- 171924e: Add CrossmintWalletProvider and improve speed

## 0.1.8

### Patch Changes

- a124584: performance monitoring enhancement

## 0.1.7

### Patch Changes

- 691f8f8: passkey registration fix

## 0.1.6

### Patch Changes

- Updated dependencies [8f56ddf]
  - @crossmint/common-sdk-base@0.1.2
  - @crossmint/client-sdk-base@1.2.3

## 0.1.5

### Patch Changes

- 443372b: Speed improvements

## 0.1.4

### Patch Changes

- Updated dependencies [12b5eac]
  - @crossmint/client-sdk-base@1.2.2
  - @crossmint/common-sdk-base@0.1.1

## 0.1.3

### Patch Changes

- 7bdb67f: Improve errors and logging

## 0.1.2

### Patch Changes

- 12acac2: Updated name for exported chains.
