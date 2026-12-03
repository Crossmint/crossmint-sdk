---
"@crossmint/client-sdk-base": patch
---

Payment method management, CVC recollection and embedded checkout iframes now receive the host page's origin as `targetOrigin`, so they post events only to that page.
