---
"@crossmint/wallets-sdk": minor
---

Include `transactionId` on `TransactionConfirmationTimeoutError` so callers can keep polling the pending transaction instead of submitting a duplicate retry.
