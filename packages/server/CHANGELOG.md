# @crossmint/server-sdk

## 1.2.110

### Patch Changes

- @crossmint/common-sdk-auth@1.1.46

## 1.2.109

### Patch Changes

- Updated dependencies [2c57e32]
  - @crossmint/common-sdk-base@0.14.0
  - @crossmint/common-sdk-auth@1.1.45

## 1.2.108

### Patch Changes

- Updated dependencies [cc6549c]
  - @crossmint/common-sdk-base@0.13.8
  - @crossmint/common-sdk-auth@1.1.44

## 1.2.107

### Patch Changes

- Updated dependencies [e0655ed]
  - @crossmint/common-sdk-base@0.13.7
  - @crossmint/common-sdk-auth@1.1.43

## 1.2.106

### Patch Changes

- Updated dependencies [2ed80e2]
  - @crossmint/common-sdk-base@0.13.6
  - @crossmint/common-sdk-auth@1.1.42

## 1.2.105

### Patch Changes

- @crossmint/common-sdk-auth@1.1.41

## 1.2.104

### Patch Changes

- @crossmint/common-sdk-auth@1.1.40

## 1.2.103

### Patch Changes

- Updated dependencies [b0c2af7]
  - @crossmint/common-sdk-base@0.13.5
  - @crossmint/common-sdk-auth@1.1.39

## 1.2.102

### Patch Changes

- Updated dependencies [a089de2]
  - @crossmint/common-sdk-base@0.13.4
  - @crossmint/common-sdk-auth@1.1.38

## 1.2.101

### Patch Changes

- @crossmint/common-sdk-auth@1.1.37

## 1.2.100

### Patch Changes

- @crossmint/common-sdk-auth@1.1.36

## 1.2.99

### Patch Changes

- e6ad150: `CrossmintAuth.getUser` now throws a `CrossmintAuthenticationError` when Crossmint rejects the request, instead of returning the API's error body as if it were the user. The error carries the HTTP `status` and the API's message, which names the missing `users.read` scope when the API key lacks it. `getUser` now returns `SDKExternalUser` instead of `any`, and the server SDK exports `CrossmintAuthenticationError` and `SDKExternalUser`. Failed session refreshes and logouts also report the status and the API's message.
- a2181ff: JWT verification no longer waits for the JWKS to be re-downloaded every 10 minutes: the keys are refreshed in the background while verification keeps using the current ones. If the JWKS endpoint keeps failing, keys stay in use for up to an hour; a token signed with an unknown key still waits for a download, as before.
- a2181ff: `getSession` returns the user (email, phone number, linked accounts) when it had to refresh the session, since the refresh response already carries it. A server that needs the email can skip `getUser` in that case.
- Updated dependencies [e6ad150]
- Updated dependencies [a2181ff]
  - @crossmint/common-sdk-auth@1.1.35

## 1.2.98

### Patch Changes

- 0c053ed: Read and write the project-scoped auth cookies in the server SDK. Since `@crossmint/client-sdk-auth` 1.3.4 the client stores the session as `crossmint-jwt-<projectId>` and `crossmint-refresh-token-<projectId>`, but the server SDK only read and wrote `crossmint-jwt` and `crossmint-refresh-token`, so `getSession(request)` saw no session and a custom refresh route stored cookies the client never read. `getSession(request)`, `handleCustomRefresh` and `logout` now read the scoped names, and the legacy names only when no scoped cookie is present. `storeAuthMaterial` (and so `getSession(request, response)`, `handleCustomRefresh` and `logout`) writes the scoped names; `logout` also expires the legacy ones. New `getAuthCookieNames(projectId)` returns the scoped names, for code with no request object such as a Next.js Server Component; `validateAPIKey` is re-exported so the project ID can be read from the API key. The naming helper `getScopedCookieName` now lives in `@crossmint/common-sdk-auth` and the client uses it.
- Updated dependencies [0c053ed]
  - @crossmint/common-sdk-auth@1.1.34

## 1.2.97

### Patch Changes

- Updated dependencies [225e9e9]
  - @crossmint/common-sdk-base@0.13.3
  - @crossmint/common-sdk-auth@1.1.33

## 1.2.96

### Patch Changes

- Updated dependencies [d3b62df]
  - @crossmint/common-sdk-auth@1.1.32
  - @crossmint/common-sdk-base@0.13.2

## 1.2.95

### Patch Changes

- Updated dependencies [77b8398]
- Updated dependencies [d170b2d]
  - @crossmint/common-sdk-base@0.13.1
  - @crossmint/common-sdk-auth@1.1.31

## 1.2.94

### Patch Changes

- @crossmint/common-sdk-auth@1.1.30

## 1.2.93

### Patch Changes

- @crossmint/common-sdk-auth@1.1.29

## 1.2.92

### Patch Changes

- @crossmint/common-sdk-auth@1.1.28

## 1.2.91

### Patch Changes

- Updated dependencies [0ee57ff]
- Updated dependencies [3b7b27b]
  - @crossmint/common-sdk-base@0.13.0
  - @crossmint/common-sdk-auth@1.1.27

## 1.2.90

### Patch Changes

- 74b5507: `verifyCrossmintJwt` now requires an `audience` option.

  Pass your project ID when you call the standalone function: `verifyCrossmintJwt(token, jwks, { audience: projectId })`. The function throws if `audience` is missing. It also requires the `exp`, `sub` and `aud` claims and accepts only RS256 signatures. `CrossmintAuth#verifyCrossmintJwt` and `getSession` already pass the project ID, so no change is needed there.

- 6dc366a: `CrossmintAuth.getSession` and `handleCustomRefresh` now verify refreshed session JWTs against Crossmint's JWKS and take the user ID from the verified JWT `sub` claim. `refreshRoute` should be a static absolute URL.
- Updated dependencies [6dc366a]
  - @crossmint/common-sdk-auth@1.1.26

## 1.2.89

### Patch Changes

- Updated dependencies [773ce20]
  - @crossmint/common-sdk-base@0.12.5
  - @crossmint/common-sdk-auth@1.1.25

## 1.2.88

### Patch Changes

- 3ef10b3: Security fix: `CrossmintAuth.getSession`, `handleCustomRefresh` and `verifyCrossmintJwt` now reject Crossmint session JWTs that were issued for a different project.

  Before this fix, any valid Crossmint session JWT was accepted no matter which project it was issued for, so a token from another Crossmint-auth app could authenticate its user in yours. The SDK now requires the JWT `aud` claim to match the project ID of your API key, on both the JWT and the token-refresh paths. Sessions from another project fail with `CrossmintAuthenticationError` and their auth cookies are cleared.

  Upgrade to this version if you use `@crossmint/server-sdk` to authenticate users.

- Updated dependencies [523fa26]
  - @crossmint/common-sdk-base@0.12.4
  - @crossmint/common-sdk-auth@1.1.24

## 1.2.87

### Patch Changes

- Updated dependencies [bc9f0b4]
  - @crossmint/common-sdk-base@0.12.3
  - @crossmint/common-sdk-auth@1.1.23

## 1.2.86

### Patch Changes

- Updated dependencies [07b7a8c]
  - @crossmint/common-sdk-base@0.12.2
  - @crossmint/common-sdk-auth@1.1.22

## 1.2.85

### Patch Changes

- Updated dependencies [6f5e26e]
  - @crossmint/common-sdk-base@0.12.1
  - @crossmint/common-sdk-auth@1.1.21

## 1.2.84

### Patch Changes

- Updated dependencies [0db7d3f]
  - @crossmint/common-sdk-base@0.12.0
  - @crossmint/common-sdk-auth@1.1.20

## 1.2.83

### Patch Changes

- @crossmint/common-sdk-auth@1.1.19

## 1.2.82

### Patch Changes

- @crossmint/common-sdk-auth@1.1.18

## 1.2.81

### Patch Changes

- @crossmint/common-sdk-auth@1.1.17

## 1.2.80

### Patch Changes

- @crossmint/common-sdk-auth@1.1.16

## 1.2.79

### Patch Changes

- @crossmint/common-sdk-auth@1.1.15

## 1.2.78

### Patch Changes

- Updated dependencies [e3f04e6]
- Updated dependencies [9604fec]
  - @crossmint/common-sdk-base@0.11.0
  - @crossmint/common-sdk-auth@1.1.14

## 1.2.77

### Patch Changes

- a92a335: Add SDK reference docs generation (TypeDoc) and JSDoc comments for the auth API. Also export the `CrossmintAuthServerOptions`, `GenericRequest`, and `GenericResponse` types.

## 1.2.76

### Patch Changes

- @crossmint/common-sdk-auth@1.1.13

## 1.2.75

### Patch Changes

- Updated dependencies [8589cc6]
  - @crossmint/common-sdk-base@0.10.2
  - @crossmint/common-sdk-auth@1.1.12

## 1.2.74

### Patch Changes

- @crossmint/common-sdk-auth@1.1.11

## 1.2.73

### Patch Changes

- @crossmint/common-sdk-auth@1.1.10

## 1.2.72

### Patch Changes

- Updated dependencies [dd7bc0c]
  - @crossmint/common-sdk-base@0.10.1
  - @crossmint/common-sdk-auth@1.1.9

## 1.2.71

### Patch Changes

- @crossmint/common-sdk-auth@1.1.8

## 1.2.70

### Patch Changes

- @crossmint/common-sdk-auth@1.1.7

## 1.2.69

### Patch Changes

- @crossmint/common-sdk-auth@1.1.6

## 1.2.68

### Patch Changes

- @crossmint/common-sdk-auth@1.1.5

## 1.2.67

### Patch Changes

- @crossmint/common-sdk-auth@1.1.4

## 1.2.66

### Patch Changes

- fc14bbf: Include README.md in published npm packages

  The `files` field in package.json was missing `README.md`, which prevented READMEs from appearing on npm package pages.

- Updated dependencies [fc14bbf]
  - @crossmint/common-sdk-auth@1.1.3

## 1.2.65

### Patch Changes

- @crossmint/common-sdk-auth@1.1.2

## 1.2.64

### Patch Changes

- @crossmint/common-sdk-auth@1.1.1

## 1.2.63

### Patch Changes

- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
- Updated dependencies [02ac7bc]
  - @crossmint/common-sdk-base@0.10.0
  - @crossmint/common-sdk-auth@1.1.0

## 1.2.63-beta.1

### Patch Changes

- Updated dependencies [4e5bc75]
  - @crossmint/common-sdk-base@0.10.0-beta.1
  - @crossmint/common-sdk-auth@1.1.0-beta.1

## 1.2.63-beta.0

### Patch Changes

- Updated dependencies [9b9f9db]
- Updated dependencies [bf792d2]
  - @crossmint/common-sdk-base@0.10.0-beta.0
  - @crossmint/common-sdk-auth@1.1.0-beta.0

## 1.2.63

### Patch Changes

- @crossmint/common-sdk-auth@1.0.73

## 1.2.62

### Patch Changes

- Updated dependencies [d5ce427]
- Updated dependencies [ec44b25]
  - @crossmint/common-sdk-auth@1.0.72
  - @crossmint/common-sdk-base@0.9.20

## 1.2.61

### Patch Changes

- Updated dependencies [803e351]
  - @crossmint/common-sdk-base@0.9.19
  - @crossmint/common-sdk-auth@1.0.71

## 1.2.60

### Patch Changes

- Updated dependencies [f5bcec1]
  - @crossmint/common-sdk-base@0.9.18
  - @crossmint/common-sdk-auth@1.0.70

## 1.2.59

### Patch Changes

- Updated dependencies [27194e5]
- Updated dependencies [4dc0dbf]
  - @crossmint/common-sdk-base@0.9.17
  - @crossmint/common-sdk-auth@1.0.69

## 1.2.58

### Patch Changes

- Updated dependencies [4eb0dc6]
  - @crossmint/common-sdk-base@0.9.16
  - @crossmint/common-sdk-auth@1.0.68

## 1.2.57

### Patch Changes

- Updated dependencies [944f239]
  - @crossmint/common-sdk-base@0.9.15
  - @crossmint/common-sdk-auth@1.0.67

## 1.2.56

### Patch Changes

- Updated dependencies [e8e63c0]
  - @crossmint/common-sdk-base@0.9.14
  - @crossmint/common-sdk-auth@1.0.66

## 1.2.55

### Patch Changes

- @crossmint/common-sdk-auth@1.0.65

## 1.2.54

### Patch Changes

- Updated dependencies [a4dee5e]
  - @crossmint/common-sdk-base@0.9.13
  - @crossmint/common-sdk-auth@1.0.64

## 1.2.53

### Patch Changes

- Updated dependencies [b6e4d15]
  - @crossmint/common-sdk-base@0.9.12
  - @crossmint/common-sdk-auth@1.0.63

## 1.2.52

### Patch Changes

- Updated dependencies [be241bd]
  - @crossmint/common-sdk-base@0.9.11
  - @crossmint/common-sdk-auth@1.0.62

## 1.2.51

### Patch Changes

- 25ad566: Updates dependencies
- Updated dependencies [e973bc2]
- Updated dependencies [25ad566]
  - @crossmint/common-sdk-base@0.9.10
  - @crossmint/common-sdk-auth@1.0.61

## 1.2.50

### Patch Changes

- 978420c: Updates React to patched version
- Updated dependencies [978420c]
  - @crossmint/common-sdk-auth@1.0.60
  - @crossmint/common-sdk-base@0.9.9

## 1.2.49

### Patch Changes

- Updated dependencies [dcbfab4]
  - @crossmint/common-sdk-base@0.9.8
  - @crossmint/common-sdk-auth@1.0.59

## 1.2.48

### Patch Changes

- @crossmint/common-sdk-auth@1.0.58

## 1.2.47

### Patch Changes

- Updated dependencies [fb1cfdb]
  - @crossmint/common-sdk-base@0.9.7
  - @crossmint/common-sdk-auth@1.0.57

## 1.2.46

### Patch Changes

- Updated dependencies [1080158]
  - @crossmint/common-sdk-base@0.9.6
  - @crossmint/common-sdk-auth@1.0.56

## 1.2.45

### Patch Changes

- @crossmint/common-sdk-auth@1.0.55

## 1.2.44

### Patch Changes

- @crossmint/common-sdk-auth@1.0.54

## 1.2.43

### Patch Changes

- @crossmint/common-sdk-auth@1.0.53

## 1.2.42

### Patch Changes

- Updated dependencies [04c5808]
  - @crossmint/common-sdk-base@0.9.5
  - @crossmint/common-sdk-auth@1.0.52

## 1.2.41

### Patch Changes

- Updated dependencies [2be90b6]
  - @crossmint/common-sdk-base@0.9.4
  - @crossmint/common-sdk-auth@1.0.51

## 1.2.40

### Patch Changes

- @crossmint/common-sdk-auth@1.0.50

## 1.2.39

### Patch Changes

- Updated dependencies [6960177]
  - @crossmint/common-sdk-base@0.9.3
  - @crossmint/common-sdk-auth@1.0.49

## 1.2.38

### Patch Changes

- Updated dependencies [52791f9]
  - @crossmint/common-sdk-base@0.9.2
  - @crossmint/common-sdk-auth@1.0.48

## 1.2.37

### Patch Changes

- Updated dependencies [74a6281]
  - @crossmint/common-sdk-base@0.9.1
  - @crossmint/common-sdk-auth@1.0.47

## 1.2.36

### Patch Changes

- Updated dependencies [bb25455]
- Updated dependencies [bb25455]
  - @crossmint/common-sdk-base@0.9.0
  - @crossmint/common-sdk-auth@1.0.46

## 1.2.35

### Patch Changes

- @crossmint/common-sdk-auth@1.0.45

## 1.2.34

### Patch Changes

- Updated dependencies [4ea912c]
  - @crossmint/common-sdk-base@0.8.5
  - @crossmint/common-sdk-auth@1.0.44

## 1.2.33

### Patch Changes

- @crossmint/common-sdk-auth@1.0.43

## 1.2.32

### Patch Changes

- @crossmint/common-sdk-auth@1.0.42

## 1.2.31

### Patch Changes

- Updated dependencies [fa8da3f]
  - @crossmint/common-sdk-base@0.8.4
  - @crossmint/common-sdk-auth@1.0.41

## 1.2.30

### Patch Changes

- Updated dependencies [174d730]
  - @crossmint/common-sdk-base@0.8.3
  - @crossmint/common-sdk-auth@1.0.40

## 1.2.29

### Patch Changes

- Updated dependencies [dabb284]
  - @crossmint/common-sdk-base@0.8.2
  - @crossmint/common-sdk-auth@1.0.39

## 1.2.28

### Patch Changes

- Updated dependencies [38abd83]
  - @crossmint/common-sdk-base@0.8.1
  - @crossmint/common-sdk-auth@1.0.38

## 1.2.27

### Patch Changes

- Updated dependencies [9481d6c]
  - @crossmint/common-sdk-base@0.8.0
  - @crossmint/common-sdk-auth@1.0.37

## 1.2.26

### Patch Changes

- Updated dependencies [d924fda]
  - @crossmint/common-sdk-base@0.7.2
  - @crossmint/common-sdk-auth@1.0.36

## 1.2.25

### Patch Changes

- Updated dependencies [34d723f]
  - @crossmint/common-sdk-base@0.7.1
  - @crossmint/common-sdk-auth@1.0.35

## 1.2.24

### Patch Changes

- Updated dependencies [f46d3d7]
  - @crossmint/common-sdk-base@0.7.0
  - @crossmint/common-sdk-auth@1.0.34

## 1.2.23

### Patch Changes

- Updated dependencies [d081ac9]
  - @crossmint/common-sdk-base@0.6.0
  - @crossmint/common-sdk-auth@1.0.33

## 1.2.22

### Patch Changes

- Updated dependencies [8e4d900]
  - @crossmint/common-sdk-base@0.5.1
  - @crossmint/common-sdk-auth@1.0.32

## 1.2.21

### Patch Changes

- Updated dependencies [e597884]
  - @crossmint/common-sdk-base@0.5.0
  - @crossmint/common-sdk-auth@1.0.31

## 1.2.20

### Patch Changes

- Updated dependencies [edc4198]
  - @crossmint/common-sdk-base@0.4.2
  - @crossmint/common-sdk-auth@1.0.30

## 1.2.19

### Patch Changes

- Updated dependencies [150a68a]
  - @crossmint/common-sdk-base@0.4.1
  - @crossmint/common-sdk-auth@1.0.29

## 1.2.18

### Patch Changes

- @crossmint/common-sdk-auth@1.0.28

## 1.2.17

### Patch Changes

- Updated dependencies [27ed2c2]
  - @crossmint/common-sdk-auth@1.0.27

## 1.2.16

### Patch Changes

- @crossmint/common-sdk-auth@1.0.26

## 1.2.15

### Patch Changes

- Updated dependencies [1c71b43]
  - @crossmint/common-sdk-auth@1.0.25

## 1.2.14

### Patch Changes

- Updated dependencies [89deaad]
  - @crossmint/common-sdk-base@0.4.0
  - @crossmint/common-sdk-auth@1.0.24

## 1.2.13

### Patch Changes

- @crossmint/common-sdk-auth@1.0.23

## 1.2.12

### Patch Changes

- Updated dependencies [952630a]
  - @crossmint/common-sdk-base@0.3.4
  - @crossmint/common-sdk-auth@1.0.22

## 1.2.11

### Patch Changes

- Updated dependencies [4702bda]
  - @crossmint/common-sdk-base@0.3.3
  - @crossmint/common-sdk-auth@1.0.21

## 1.2.10

### Patch Changes

- @crossmint/common-sdk-auth@1.0.20

## 1.2.9

### Patch Changes

- @crossmint/common-sdk-auth@1.0.19

## 1.2.8

### Patch Changes

- @crossmint/common-sdk-auth@1.0.18

## 1.2.7

### Patch Changes

- @crossmint/common-sdk-auth@1.0.17

## 1.2.6

### Patch Changes

- a759020: auth: allow local jwks

## 1.2.5

### Patch Changes

- @crossmint/common-sdk-auth@1.0.16

## 1.2.4

### Patch Changes

- 87b10d1: Custom error handling for fetching cookies
- Updated dependencies [87b10d1]
  - @crossmint/common-sdk-auth@1.0.15

## 1.2.3

### Patch Changes

- Updated dependencies [940add8]
  - @crossmint/common-sdk-base@0.3.2
  - @crossmint/common-sdk-auth@1.0.14

## 1.2.2

### Patch Changes

- @crossmint/common-sdk-auth@1.0.13

## 1.2.1

### Patch Changes

- @crossmint/common-sdk-auth@1.0.12

## 1.2.0

### Minor Changes

- 77deb0b: Changes jwt verification dependencies to work on all JS environments

### Patch Changes

- Updated dependencies [cef1981]
  - @crossmint/common-sdk-auth@1.0.11

## 1.1.10

### Patch Changes

- @crossmint/common-sdk-auth@1.0.10

## 1.1.9

### Patch Changes

- Updated dependencies [cc64066]
  - @crossmint/common-sdk-auth@1.0.9

## 1.1.8

### Patch Changes

- @crossmint/common-sdk-auth@1.0.8

## 1.1.7

### Patch Changes

- @crossmint/common-sdk-auth@1.0.7

## 1.1.6

### Patch Changes

- @crossmint/common-sdk-auth@1.0.6

## 1.1.5

### Patch Changes

- e267c9f: chore: remove source maps
- Updated dependencies [e267c9f]
  - @crossmint/common-sdk-auth@1.0.5
  - @crossmint/common-sdk-base@0.3.1

## 1.1.4

### Patch Changes

- @crossmint/common-sdk-auth@1.0.4

## 1.1.3

### Patch Changes

- @crossmint/common-sdk-auth@1.0.3

## 1.1.2

### Patch Changes

- @crossmint/common-sdk-auth@1.0.2

## 1.1.1

### Patch Changes

- Updated dependencies [92b5abc]
  - @crossmint/common-sdk-auth@1.0.1

## 1.1.0

### Minor Changes

- 8f738d0: Abstracts common elements to commond-sdk-auth
- b924ded: Adds support for custom refresh route for secure auth with httponly cookies

### Patch Changes

- Updated dependencies [b924ded]
- Updated dependencies [8f738d0]
- Updated dependencies [8f738d0]
  - @crossmint/common-sdk-auth@1.0.0
  - @crossmint/common-sdk-base@0.3.0

## 1.0.2

### Patch Changes

- @crossmint/common-sdk-auth@0.2.3

## 1.0.1

### Patch Changes

- Updated dependencies [2bb838a]
  - @crossmint/common-sdk-auth@0.2.2

## 1.0.0

### Major Changes

- cd15716: Implements getSession to manage authentication server-side for SSR

### Minor Changes

- fe06a3e: Adds storeAuthMaterial to store auth material in cookies and does so in getSession

### Patch Changes

- Updated dependencies [fe06a3e]
- Updated dependencies [cd15716]
  - @crossmint/common-sdk-auth@0.2.1

## 0.3.0

### Minor Changes

- 60b4788: Add getUser function

## 0.2.0

### Minor Changes

- 2c38b6c: Initial version of the server-sdk

### Patch Changes

- Updated dependencies [127ccc6]
  - @crossmint/common-sdk-auth@0.2.0
