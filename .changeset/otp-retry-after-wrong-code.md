---
"@crossmint/wallets-sdk": patch
---

Email and phone signers with a custom `onAuthRequired` OTP screen: a wrong OTP no longer cancels the signature. `verifyOtp` still throws `OtpValidationError`, and the signature stays pending so the user can retry with the right code. A code rejected because the session expired still fails the signature right away. If the user gives up (the app calls `reject`, or `onAuthRequired` returns without a correct code), the signature fails with that `OtpValidationError`.
