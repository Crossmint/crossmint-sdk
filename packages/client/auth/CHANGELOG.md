# @crossmint/client-sdk-auth

## 1.3.48

### Patch Changes

- Updated dependencies [0f38958]
  - @crossmint/client-sdk-base@5.5.0
  - @crossmint/common-sdk-auth@1.1.46

## 1.3.47

### Patch Changes

- Updated dependencies [2c57e32]
  - @crossmint/common-sdk-base@0.14.0
  - @crossmint/client-sdk-base@5.4.3
  - @crossmint/common-sdk-auth@1.1.45

## 1.3.46

### Patch Changes

- Updated dependencies [cc6549c]
  - @crossmint/common-sdk-base@0.13.8
  - @crossmint/client-sdk-base@5.4.2
  - @crossmint/common-sdk-auth@1.1.44

## 1.3.45

### Patch Changes

- Updated dependencies [e0655ed]
- Updated dependencies [8abf100]
  - @crossmint/common-sdk-base@0.13.7
  - @crossmint/client-sdk-base@5.4.1
  - @crossmint/common-sdk-auth@1.1.43

## 1.3.44

### Patch Changes

- Updated dependencies [2ed80e2]
- Updated dependencies [38e5121]
  - @crossmint/common-sdk-base@0.13.6
  - @crossmint/client-sdk-base@5.4.0
  - @crossmint/common-sdk-auth@1.1.42

## 1.3.43

### Patch Changes

- Updated dependencies [61b5f6b]
  - @crossmint/client-sdk-base@5.3.1
  - @crossmint/common-sdk-auth@1.1.41

## 1.3.42

### Patch Changes

- Updated dependencies [01bd7e4]
  - @crossmint/client-sdk-base@5.3.0
  - @crossmint/common-sdk-auth@1.1.40

## 1.3.41

### Patch Changes

- Updated dependencies [b0c2af7]
  - @crossmint/common-sdk-base@0.13.5
  - @crossmint/client-sdk-base@5.2.2
  - @crossmint/common-sdk-auth@1.1.39

## 1.3.40

### Patch Changes

- Updated dependencies [a089de2]
  - @crossmint/common-sdk-base@0.13.4
  - @crossmint/client-sdk-base@5.2.1
  - @crossmint/common-sdk-auth@1.1.38

## 1.3.39

### Patch Changes

- Updated dependencies [c63b063]
- Updated dependencies [8141911]
  - @crossmint/client-sdk-base@5.2.0
  - @crossmint/common-sdk-auth@1.1.37

## 1.3.38

### Patch Changes

- Updated dependencies [95d83ab]
  - @crossmint/client-sdk-base@5.1.0
  - @crossmint/common-sdk-auth@1.1.36

## 1.3.37

### Patch Changes

- Updated dependencies [e6ad150]
- Updated dependencies [a2181ff]
  - @crossmint/common-sdk-auth@1.1.35

## 1.3.36

### Patch Changes

- 0c053ed: Read and write the project-scoped auth cookies in the server SDK. Since `@crossmint/client-sdk-auth` 1.3.4 the client stores the session as `crossmint-jwt-<projectId>` and `crossmint-refresh-token-<projectId>`, but the server SDK only read and wrote `crossmint-jwt` and `crossmint-refresh-token`, so `getSession(request)` saw no session and a custom refresh route stored cookies the client never read. `getSession(request)`, `handleCustomRefresh` and `logout` now read the scoped names, and the legacy names only when no scoped cookie is present. `storeAuthMaterial` (and so `getSession(request, response)`, `handleCustomRefresh` and `logout`) writes the scoped names; `logout` also expires the legacy ones. New `getAuthCookieNames(projectId)` returns the scoped names, for code with no request object such as a Next.js Server Component; `validateAPIKey` is re-exported so the project ID can be read from the API key. The naming helper `getScopedCookieName` now lives in `@crossmint/common-sdk-auth` and the client uses it.
- Updated dependencies [a55b5e4]
- Updated dependencies [0c053ed]
  - @crossmint/client-sdk-base@5.0.0
  - @crossmint/common-sdk-auth@1.1.34

## 1.3.35

### Patch Changes

- Updated dependencies [225e9e9]
- Updated dependencies [cd18fde]
  - @crossmint/common-sdk-base@0.13.3
  - @crossmint/client-sdk-base@4.8.0
  - @crossmint/common-sdk-auth@1.1.33

## 1.3.34

### Patch Changes

- d3b62df: OAuth login in the React Native SDK now uses PKCE. The SDK sends a code challenge when the login starts and the matching verifier when it redeems the one-time secret.
- Updated dependencies [d3b62df]
  - @crossmint/common-sdk-auth@1.1.32
  - @crossmint/common-sdk-base@0.13.2
  - @crossmint/client-sdk-base@4.7.2

## 1.3.33

### Patch Changes

- Updated dependencies [77b8398]
- Updated dependencies [9b0c0cc]
- Updated dependencies [d170b2d]
  - @crossmint/common-sdk-base@0.13.1
  - @crossmint/client-sdk-base@4.7.1
  - @crossmint/common-sdk-auth@1.1.31

## 1.3.32

### Patch Changes

- Updated dependencies [7c5ece0]
- Updated dependencies [712a06a]
- Updated dependencies [754047d]
- Updated dependencies [ac38a8a]
  - @crossmint/client-sdk-base@4.7.0
  - @crossmint/common-sdk-auth@1.1.30

## 1.3.31

### Patch Changes

- Updated dependencies [9705007]
  - @crossmint/client-sdk-base@4.6.1
  - @crossmint/common-sdk-auth@1.1.29

## 1.3.30

### Patch Changes

- Updated dependencies [0be2c42]
  - @crossmint/client-sdk-base@4.6.0
  - @crossmint/common-sdk-auth@1.1.28

## 1.3.29

### Patch Changes

- Updated dependencies [0ee57ff]
- Updated dependencies [8441595]
- Updated dependencies [3b7b27b]
  - @crossmint/common-sdk-base@0.13.0
  - @crossmint/client-sdk-base@4.5.0
  - @crossmint/common-sdk-auth@1.1.27

## 1.3.28

### Patch Changes

- Updated dependencies [6dc366a]
  - @crossmint/common-sdk-auth@1.1.26

## 1.3.27

### Patch Changes

- Updated dependencies [773ce20]
- Updated dependencies [2ed2e02]
  - @crossmint/common-sdk-base@0.12.5
  - @crossmint/client-sdk-base@4.4.0
  - @crossmint/common-sdk-auth@1.1.25

## 1.3.26

### Patch Changes

- Updated dependencies [4ab8408]
- Updated dependencies [523fa26]
  - @crossmint/client-sdk-base@4.3.0
  - @crossmint/common-sdk-base@0.12.4
  - @crossmint/common-sdk-auth@1.1.24

## 1.3.25

### Patch Changes

- Updated dependencies [bc9f0b4]
- Updated dependencies [e7905a8]
  - @crossmint/common-sdk-base@0.12.3
  - @crossmint/client-sdk-base@4.2.0
  - @crossmint/common-sdk-auth@1.1.23

## 1.3.24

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
  - @crossmint/common-sdk-auth@1.1.22

## 1.3.23

### Patch Changes

- Updated dependencies [ddd0089]
- Updated dependencies [6f5e26e]
  - @crossmint/client-sdk-base@4.0.0
  - @crossmint/common-sdk-base@0.12.1
  - @crossmint/common-sdk-auth@1.1.21

## 1.3.22

### Patch Changes

- Updated dependencies [0db7d3f]
  - @crossmint/common-sdk-base@0.12.0
  - @crossmint/client-sdk-base@3.0.1
  - @crossmint/common-sdk-auth@1.1.20

## 1.3.21

### Patch Changes

- Updated dependencies [ac0d6ad]
  - @crossmint/client-sdk-base@3.0.0
  - @crossmint/common-sdk-auth@1.1.19

## 1.3.20

### Patch Changes

- Updated dependencies [65841c5]
  - @crossmint/client-sdk-base@2.9.0
  - @crossmint/common-sdk-auth@1.1.18

## 1.3.19

### Patch Changes

- Updated dependencies [cfa9710]
- Updated dependencies [a8b6b60]
  - @crossmint/client-sdk-base@2.8.0
  - @crossmint/common-sdk-auth@1.1.17

## 1.3.18

### Patch Changes

- Updated dependencies [74f6176]
  - @crossmint/client-sdk-base@2.7.0
  - @crossmint/common-sdk-auth@1.1.16

## 1.3.17

### Patch Changes

- Updated dependencies [4028c8b]
  - @crossmint/client-sdk-base@2.6.0
  - @crossmint/common-sdk-auth@1.1.15

## 1.3.16

### Patch Changes

- Updated dependencies [e3f04e6]
- Updated dependencies [9604fec]
  - @crossmint/common-sdk-base@0.11.0
  - @crossmint/client-sdk-base@2.5.1
  - @crossmint/common-sdk-auth@1.1.14

## 1.3.15

### Patch Changes

- Updated dependencies [02b275e]
  - @crossmint/client-sdk-base@2.5.0
  - @crossmint/common-sdk-auth@1.1.13

## 1.3.14

### Patch Changes

- Updated dependencies [8589cc6]
  - @crossmint/common-sdk-base@0.10.2
  - @crossmint/client-sdk-base@2.4.2
  - @crossmint/common-sdk-auth@1.1.12

## 1.3.13

### Patch Changes

- Updated dependencies [4be967b]
  - @crossmint/client-sdk-base@2.4.1
  - @crossmint/common-sdk-auth@1.1.11

## 1.3.12

### Patch Changes

- Updated dependencies [37d0cce]
  - @crossmint/client-sdk-base@2.4.0
  - @crossmint/common-sdk-auth@1.1.10

## 1.3.11

### Patch Changes

- Updated dependencies [dd7bc0c]
  - @crossmint/common-sdk-base@0.10.1
  - @crossmint/client-sdk-base@2.3.5
  - @crossmint/common-sdk-auth@1.1.9

## 1.3.10

### Patch Changes

- @crossmint/client-sdk-base@2.3.4
- @crossmint/common-sdk-auth@1.1.8

## 1.3.9

### Patch Changes

- Updated dependencies [66afdd1]
  - @crossmint/client-sdk-base@2.3.3
  - @crossmint/common-sdk-auth@1.1.7

## 1.3.8

### Patch Changes

- Updated dependencies [c5de4b9]
  - @crossmint/client-sdk-base@2.3.2
  - @crossmint/common-sdk-auth@1.1.6

## 1.3.7

### Patch Changes

- Updated dependencies [79d0e8f]
  - @crossmint/client-sdk-base@2.3.1
  - @crossmint/common-sdk-auth@1.1.5

## 1.3.6

### Patch Changes

- Updated dependencies [11f2089]
  - @crossmint/client-sdk-base@2.3.0
  - @crossmint/common-sdk-auth@1.1.4

## 1.3.5

### Patch Changes

- 0535c3a: Fix legacy cookie fallback causing cross-project token usage. Legacy unscoped cookies are now migrated to scoped cookies on first use and then deleted, preventing a different project on the same domain from picking them up.

## 1.3.4

### Patch Changes

- 3a91c39: Moved JWT cookie scoping to allow for multiple project cookies in the same domain, and prevent issues of cookie mismatch during development.

## 1.3.3

### Patch Changes

- fc14bbf: Include README.md in published npm packages

  The `files` field in package.json was missing `README.md`, which prevented READMEs from appearing on npm package pages.

- Updated dependencies [fc14bbf]
  - @crossmint/common-sdk-auth@1.1.3

## 1.3.2

### Patch Changes

- Updated dependencies [76099c7]
  - @crossmint/client-sdk-base@2.2.0
  - @crossmint/common-sdk-auth@1.1.2

## 1.3.1

### Patch Changes

- Updated dependencies [2a63ea6]
  - @crossmint/client-sdk-base@2.1.0
  - @crossmint/common-sdk-auth@1.1.1

## 1.3.0

### Minor Changes

- 02ac7bc: Remove Farcaster authentication. All Farcaster-related types, components, methods, and dependencies have been removed. The `signInWithFarcaster` method, `FarcasterSignIn` component, `FarcasterProvider`, `FarcasterMetadata` type, and `"farcaster"` login method are no longer available.

### Patch Changes

- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
  - @crossmint/common-sdk-base@0.10.0
  - @crossmint/common-sdk-auth@1.1.0
  - @crossmint/client-sdk-base@2.0.3

## 1.3.0-beta.1

### Patch Changes

- Updated dependencies [4e5bc75]
  - @crossmint/common-sdk-base@0.10.0-beta.1
  - @crossmint/client-sdk-base@2.0.3-beta.1
  - @crossmint/common-sdk-auth@1.1.0-beta.1

## 1.3.0-beta.0

### Minor Changes

- bf792d2: Remove Farcaster authentication. All Farcaster-related types, components, methods, and dependencies have been removed. The `signInWithFarcaster` method, `FarcasterSignIn` component, `FarcasterProvider`, `FarcasterMetadata` type, and `"farcaster"` login method are no longer available.

### Patch Changes

- Updated dependencies [9b9f9db]
- Updated dependencies [bf792d2]
  - @crossmint/common-sdk-base@0.10.0-beta.0
  - @crossmint/common-sdk-auth@1.1.0-beta.0
  - @crossmint/client-sdk-base@2.0.3-beta.0

## 1.2.51

### Patch Changes

- Updated dependencies [402001f]
  - @crossmint/client-sdk-base@2.1.0
  - @crossmint/common-sdk-auth@1.0.73

## 1.2.50

### Patch Changes

- d5ce427: Deprecate Farcaster authentication. All Farcaster-related types, components, and methods are now marked as `@deprecated` and will emit console warnings when used. Farcaster login will be removed in a future release.
- Updated dependencies [d5ce427]
- Updated dependencies [ec44b25]
  - @crossmint/common-sdk-auth@1.0.72
  - @crossmint/common-sdk-base@0.9.20
  - @crossmint/client-sdk-base@2.0.2

## 1.2.49

### Patch Changes

- Updated dependencies [803e351]
  - @crossmint/common-sdk-base@0.9.19
  - @crossmint/client-sdk-base@2.0.1
  - @crossmint/common-sdk-auth@1.0.71

## 1.2.48

### Patch Changes

- Updated dependencies [25e989f]
- Updated dependencies [f5bcec1]
  - @crossmint/client-sdk-base@2.0.0
  - @crossmint/common-sdk-base@0.9.18
  - @crossmint/common-sdk-auth@1.0.70

## 1.2.47

### Patch Changes

- Updated dependencies [27194e5]
- Updated dependencies [4dc0dbf]
  - @crossmint/common-sdk-base@0.9.17
  - @crossmint/client-sdk-base@1.7.14
  - @crossmint/common-sdk-auth@1.0.69

## 1.2.46

### Patch Changes

- Updated dependencies [4eb0dc6]
  - @crossmint/common-sdk-base@0.9.16
  - @crossmint/client-sdk-base@1.7.13
  - @crossmint/common-sdk-auth@1.0.68

## 1.2.45

### Patch Changes

- Updated dependencies [944f239]
  - @crossmint/common-sdk-base@0.9.15
  - @crossmint/client-sdk-base@1.7.12
  - @crossmint/common-sdk-auth@1.0.67

## 1.2.44

### Patch Changes

- Updated dependencies [e8e63c0]
  - @crossmint/common-sdk-base@0.9.14
  - @crossmint/client-sdk-base@1.7.11
  - @crossmint/common-sdk-auth@1.0.66

## 1.2.43

### Patch Changes

- Updated dependencies [74009b1]
  - @crossmint/client-sdk-base@1.7.10
  - @crossmint/common-sdk-auth@1.0.65

## 1.2.42

### Patch Changes

- Updated dependencies [a4dee5e]
  - @crossmint/common-sdk-base@0.9.13
  - @crossmint/client-sdk-base@1.7.9
  - @crossmint/common-sdk-auth@1.0.64

## 1.2.41

### Patch Changes

- Updated dependencies [b6e4d15]
  - @crossmint/common-sdk-base@0.9.12
  - @crossmint/client-sdk-base@1.7.8
  - @crossmint/common-sdk-auth@1.0.63

## 1.2.40

### Patch Changes

- Updated dependencies [be241bd]
  - @crossmint/common-sdk-base@0.9.11
  - @crossmint/client-sdk-base@1.7.7
  - @crossmint/common-sdk-auth@1.0.62

## 1.2.39

### Patch Changes

- 25ad566: Updates dependencies
- Updated dependencies [e973bc2]
- Updated dependencies [25ad566]
  - @crossmint/common-sdk-base@0.9.10
  - @crossmint/client-sdk-base@1.7.6
  - @crossmint/common-sdk-auth@1.0.61

## 1.2.38

### Patch Changes

- 978420c: Updates React to patched version
- Updated dependencies [978420c]
  - @crossmint/client-sdk-base@1.7.5
  - @crossmint/common-sdk-auth@1.0.60
  - @crossmint/common-sdk-base@0.9.9

## 1.2.37

### Patch Changes

- Updated dependencies [dcbfab4]
  - @crossmint/client-sdk-base@1.7.4
  - @crossmint/common-sdk-base@0.9.8
  - @crossmint/common-sdk-auth@1.0.59

## 1.2.36

### Patch Changes

- Updated dependencies [2cae54d]
  - @crossmint/client-sdk-base@1.7.3
  - @crossmint/common-sdk-auth@1.0.58

## 1.2.35

### Patch Changes

- Updated dependencies [fb1cfdb]
- Updated dependencies [84d2bfd]
  - @crossmint/common-sdk-base@0.9.7
  - @crossmint/client-sdk-base@1.7.2
  - @crossmint/common-sdk-auth@1.0.57

## 1.2.34

### Patch Changes

- Updated dependencies [1080158]
  - @crossmint/common-sdk-base@0.9.6
  - @crossmint/client-sdk-base@1.7.1
  - @crossmint/common-sdk-auth@1.0.56

## 1.2.33

### Patch Changes

- Updated dependencies [105513c]
  - @crossmint/client-sdk-base@1.7.0
  - @crossmint/common-sdk-auth@1.0.55

## 1.2.32

### Patch Changes

- fe31db3: Fixed issue with double auth api requests in react strict mode
  - @crossmint/client-sdk-base@1.6.4
  - @crossmint/common-sdk-auth@1.0.54

## 1.2.31

### Patch Changes

- @crossmint/client-sdk-base@1.6.3
- @crossmint/common-sdk-auth@1.0.53

## 1.2.30

### Patch Changes

- Updated dependencies [04c5808]
  - @crossmint/common-sdk-base@0.9.5
  - @crossmint/client-sdk-base@1.6.2
  - @crossmint/common-sdk-auth@1.0.52

## 1.2.29

### Patch Changes

- Updated dependencies [2be90b6]
  - @crossmint/common-sdk-base@0.9.4
  - @crossmint/client-sdk-base@1.6.1
  - @crossmint/common-sdk-auth@1.0.51

## 1.2.28

### Patch Changes

- Updated dependencies [40917df]
  - @crossmint/client-sdk-base@1.6.0
  - @crossmint/common-sdk-auth@1.0.50

## 1.2.27

### Patch Changes

- Updated dependencies [6960177]
  - @crossmint/common-sdk-base@0.9.3
  - @crossmint/client-sdk-base@1.5.18
  - @crossmint/common-sdk-auth@1.0.49

## 1.2.26

### Patch Changes

- Updated dependencies [52791f9]
  - @crossmint/client-sdk-base@1.5.17
  - @crossmint/common-sdk-base@0.9.2
  - @crossmint/common-sdk-auth@1.0.48

## 1.2.25

### Patch Changes

- Updated dependencies [74a6281]
  - @crossmint/common-sdk-base@0.9.1
  - @crossmint/client-sdk-base@1.5.16
  - @crossmint/common-sdk-auth@1.0.47

## 1.2.24

### Patch Changes

- Updated dependencies [bb25455]
- Updated dependencies [bb25455]
  - @crossmint/common-sdk-base@0.9.0
  - @crossmint/client-sdk-base@1.5.15
  - @crossmint/common-sdk-auth@1.0.46

## 1.2.23

### Patch Changes

- @crossmint/client-sdk-base@1.5.14
- @crossmint/common-sdk-auth@1.0.45

## 1.2.22

### Patch Changes

- Updated dependencies [4ea912c]
  - @crossmint/common-sdk-base@0.8.5
  - @crossmint/client-sdk-base@1.5.13
  - @crossmint/common-sdk-auth@1.0.44

## 1.2.21

### Patch Changes

- @crossmint/client-sdk-base@1.5.12
- @crossmint/common-sdk-auth@1.0.43

## 1.2.20

### Patch Changes

- @crossmint/client-sdk-base@1.5.11
- @crossmint/common-sdk-auth@1.0.42

## 1.2.19

### Patch Changes

- Updated dependencies [fa8da3f]
  - @crossmint/common-sdk-base@0.8.4
  - @crossmint/client-sdk-base@1.5.10
  - @crossmint/common-sdk-auth@1.0.41

## 1.2.18

### Patch Changes

- Updated dependencies [174d730]
  - @crossmint/client-sdk-base@1.5.9
  - @crossmint/common-sdk-base@0.8.3
  - @crossmint/common-sdk-auth@1.0.40

## 1.2.17

### Patch Changes

- Updated dependencies [dabb284]
  - @crossmint/common-sdk-base@0.8.2
  - @crossmint/client-sdk-base@1.5.8
  - @crossmint/common-sdk-auth@1.0.39

## 1.2.16

### Patch Changes

- Updated dependencies [38abd83]
  - @crossmint/common-sdk-base@0.8.1
  - @crossmint/client-sdk-base@1.5.7
  - @crossmint/common-sdk-auth@1.0.38

## 1.2.15

### Patch Changes

- 7bf848c: Fixed issue with stale session using Crossmint Auth

## 1.2.14

### Patch Changes

- Updated dependencies [9481d6c]
  - @crossmint/common-sdk-base@0.8.0
  - @crossmint/client-sdk-base@1.5.6
  - @crossmint/common-sdk-auth@1.0.37

## 1.2.13

### Patch Changes

- Updated dependencies [d924fda]
  - @crossmint/common-sdk-base@0.7.2
  - @crossmint/client-sdk-base@1.5.5
  - @crossmint/common-sdk-auth@1.0.36

## 1.2.12

### Patch Changes

- Updated dependencies [34d723f]
  - @crossmint/common-sdk-base@0.7.1
  - @crossmint/client-sdk-base@1.5.4
  - @crossmint/common-sdk-auth@1.0.35

## 1.2.11

### Patch Changes

- Updated dependencies [f46d3d7]
  - @crossmint/common-sdk-base@0.7.0
  - @crossmint/client-sdk-base@1.5.3
  - @crossmint/common-sdk-auth@1.0.34

## 1.2.10

### Patch Changes

- Updated dependencies [d081ac9]
  - @crossmint/common-sdk-base@0.6.0
  - @crossmint/client-sdk-base@1.5.2
  - @crossmint/common-sdk-auth@1.0.33

## 1.2.9

### Patch Changes

- Updated dependencies [8e4d900]
  - @crossmint/common-sdk-base@0.5.1
  - @crossmint/client-sdk-base@1.5.1
  - @crossmint/common-sdk-auth@1.0.32

## 1.2.8

### Patch Changes

- Updated dependencies [e597884]
  - @crossmint/client-sdk-base@1.5.0
  - @crossmint/common-sdk-base@0.5.0
  - @crossmint/common-sdk-auth@1.0.31

## 1.2.7

### Patch Changes

- Updated dependencies [edc4198]
  - @crossmint/common-sdk-base@0.4.2
  - @crossmint/client-sdk-base@1.4.21
  - @crossmint/common-sdk-auth@1.0.30

## 1.2.6

### Patch Changes

- Updated dependencies [150a68a]
  - @crossmint/common-sdk-base@0.4.1
  - @crossmint/client-sdk-base@1.4.20
  - @crossmint/common-sdk-auth@1.0.29

## 1.2.5

### Patch Changes

- Updated dependencies [e24643c]
  - @crossmint/client-sdk-base@1.4.19
  - @crossmint/common-sdk-auth@1.0.28

## 1.2.4

### Patch Changes

- Updated dependencies [27ed2c2]
  - @crossmint/common-sdk-auth@1.0.27

## 1.2.3

### Patch Changes

- @crossmint/client-sdk-base@1.4.18
- @crossmint/common-sdk-auth@1.0.26

## 1.2.2

### Patch Changes

- Updated dependencies [1c71b43]
  - @crossmint/common-sdk-auth@1.0.25

## 1.2.1

### Patch Changes

- 5505a43: Adds appSchema query param to getOAuthUrl for deeplinks after oauth

## 1.2.0

### Minor Changes

- 615a8c1: Supports custom storage options

### Patch Changes

- Updated dependencies [89deaad]
  - @crossmint/common-sdk-base@0.4.0
  - @crossmint/client-sdk-base@1.4.17
  - @crossmint/common-sdk-auth@1.0.24

## 1.1.26

### Patch Changes

- 648ad21: added wallet type param to auth endpoints

## 1.1.25

### Patch Changes

- Updated dependencies [b9bf059]
  - @crossmint/client-sdk-base@1.4.16
  - @crossmint/common-sdk-auth@1.0.23

## 1.1.24

### Patch Changes

- Updated dependencies [952630a]
  - @crossmint/common-sdk-base@0.3.4
  - @crossmint/client-sdk-base@1.4.15
  - @crossmint/common-sdk-auth@1.0.22

## 1.1.23

### Patch Changes

- Updated dependencies [4702bda]
  - @crossmint/common-sdk-base@0.3.3
  - @crossmint/client-sdk-base@1.4.14
  - @crossmint/common-sdk-auth@1.0.21

## 1.1.22

### Patch Changes

- Updated dependencies [3f9d7bc]
  - @crossmint/client-sdk-base@1.4.13
  - @crossmint/common-sdk-auth@1.0.20

## 1.1.21

### Patch Changes

- Updated dependencies [063ae65]
  - @crossmint/client-sdk-base@1.4.12
  - @crossmint/common-sdk-auth@1.0.19

## 1.1.20

### Patch Changes

- @crossmint/client-sdk-base@1.4.11
- @crossmint/common-sdk-auth@1.0.18

## 1.1.19

### Patch Changes

- Updated dependencies [c83894c]
  - @crossmint/client-sdk-base@1.4.10
  - @crossmint/common-sdk-auth@1.0.17

## 1.1.18

### Patch Changes

- Updated dependencies [5cf34dd]
  - @crossmint/client-sdk-base@1.4.9
  - @crossmint/common-sdk-auth@1.0.16

## 1.1.17

### Patch Changes

- Updated dependencies [87b10d1]
  - @crossmint/common-sdk-auth@1.0.15

## 1.1.16

### Patch Changes

- Updated dependencies [940add8]
  - @crossmint/common-sdk-base@0.3.2
  - @crossmint/client-sdk-base@1.4.8
  - @crossmint/common-sdk-auth@1.0.14

## 1.1.15

### Patch Changes

- Updated dependencies [5b05a67]
  - @crossmint/client-sdk-base@1.4.7
  - @crossmint/common-sdk-auth@1.0.13

## 1.1.14

### Patch Changes

- Updated dependencies [9c244a3]
  - @crossmint/client-sdk-base@1.4.6
  - @crossmint/common-sdk-auth@1.0.12

## 1.1.13

### Patch Changes

- Updated dependencies [cef1981]
  - @crossmint/common-sdk-auth@1.0.11

## 1.1.12

### Patch Changes

- Updated dependencies [345cdc3]
  - @crossmint/client-sdk-base@1.4.5
  - @crossmint/common-sdk-auth@1.0.10

## 1.1.11

### Patch Changes

- 574f85e: Improved error throwing

## 1.1.10

### Patch Changes

- Updated dependencies [cc64066]
  - @crossmint/common-sdk-auth@1.0.9

## 1.1.9

### Patch Changes

- Updated dependencies [75f80cf]
  - @crossmint/client-sdk-base@1.4.4
  - @crossmint/common-sdk-auth@1.0.8

## 1.1.8

### Patch Changes

- Updated dependencies [b9041e2]
  - @crossmint/client-sdk-base@1.4.3
  - @crossmint/common-sdk-auth@1.0.7

## 1.1.7

### Patch Changes

- Updated dependencies [32e9c60]
  - @crossmint/client-sdk-base@1.4.2
  - @crossmint/common-sdk-auth@1.0.6

## 1.1.6

### Patch Changes

- 92dc9ea: fixed issue with code being deprecated too soon

## 1.1.5

### Patch Changes

- e267c9f: chore: remove source maps
- Updated dependencies [e267c9f]
  - @crossmint/client-sdk-base@1.4.1
  - @crossmint/common-sdk-auth@1.0.5
  - @crossmint/common-sdk-base@0.3.1

## 1.1.4

### Patch Changes

- Updated dependencies [548c4d9]
  - @crossmint/client-sdk-base@1.4.0
  - @crossmint/common-sdk-auth@1.0.4

## 1.1.3

### Patch Changes

- Updated dependencies [d072a64]
  - @crossmint/client-sdk-base@1.3.4
  - @crossmint/common-sdk-auth@1.0.3

## 1.1.2

### Patch Changes

- cb9a149: added callback url to smart wallet call to fix error"
- Updated dependencies [6ab0ac1]
  - @crossmint/client-sdk-base@1.3.3
  - @crossmint/common-sdk-auth@1.0.2

## 1.1.1

### Patch Changes

- 67c82a1: Makes it impossible to call refresh twice

## 1.1.0

### Minor Changes

- 92b5abc: improve error handling for all endpoints

### Patch Changes

- Updated dependencies [92b5abc]
  - @crossmint/common-sdk-auth@1.0.1

## 1.0.0

### Major Changes

- 8f738d0: Creates CrossmintAuth client with all supported functionality

### Minor Changes

- b924ded: Adds support for custom refresh route for secure auth with httponly cookies

### Patch Changes

- 8951068: Added smart wallet endpoint requests
- Updated dependencies [b924ded]
- Updated dependencies [e30569f]
- Updated dependencies [ea8ce4d]
- Updated dependencies [8f738d0]
- Updated dependencies [8f738d0]
  - @crossmint/common-sdk-auth@1.0.0
  - @crossmint/client-sdk-base@1.3.2
  - @crossmint/common-sdk-base@0.3.0

## 0.2.3

### Patch Changes

- @crossmint/common-sdk-auth@0.2.3

## 0.2.2

### Patch Changes

- Updated dependencies [2bb838a]
  - @crossmint/common-sdk-auth@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies [fe06a3e]
- Updated dependencies [cd15716]
  - @crossmint/common-sdk-auth@0.2.1

## 0.2.0

### Minor Changes

- 127ccc6: Initial release

### Patch Changes

- Updated dependencies [127ccc6]
  - @crossmint/common-sdk-auth@0.2.0
