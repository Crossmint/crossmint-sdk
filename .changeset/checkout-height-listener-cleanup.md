---
"@crossmint/client-sdk-react-ui": patch
---

`CrossmintEmbeddedCheckout` removes its `ui:height.changed` listener on unmount. It passed the event name to `off`, which takes the listener id, so the listener stayed.
