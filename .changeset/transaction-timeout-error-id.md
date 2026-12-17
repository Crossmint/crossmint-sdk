---
"@crossmint/wallets-sdk": minor
"@crossmint/client-sdk-react-native-ui": minor
"@crossmint/client-sdk-react-ui": minor
---

Export `TransactionConfirmationTimeoutError` with `transactionId` so callers can catch it via `instanceof` and keep polling the pending transaction instead of submitting a duplicate retry.
