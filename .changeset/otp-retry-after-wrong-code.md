---
"@crossmint/wallets-sdk": patch
---

Email and phone signers: a wrong OTP no longer cancels the signature. `verifyOtp` still throws `OtpValidationError`, and the signature stays pending so the user can retry with the right code. If the user gives up (the app calls `reject`, or `onAuthRequired` returns without a correct code), the signature fails with that `OtpValidationError`.
