---
"@crossmint/client-sdk-base": minor
"@crossmint/client-sdk-react-ui": minor
---

Payment method management: `ref.submit({ billingDetails: { address } })` saves a new card with a billing address collected by the host, for forms mounted with `fields.billingDetails.address: false`. The buyer can change the address without reloading the iframe until the card is saved. An address that does not match `PaymentMethodSubmitBillingAddress` resolves `invalid` / `invalid_billing_address` instead of timing out.
