import { IFRAME_AUTH_EVENTS } from "@crossmint/client-sdk-window";
import { z } from "zod";

// Every address field is optional: send() drops a message that fails this schema, so an incomplete address from an
// untyped host would end in a timeout instead of the iframe's `invalid_billing_address`.
const submitBillingAddressSchema = z.object({
    country: z.string().nullish(),
    line1: z.string().nullish(),
    line2: z.string().nullish(),
    city: z.string().nullish(),
    stateOrRegion: z.string().nullish(),
    postalCode: z.string().nullish(),
});

export const paymentMethodManagementOutgoingEvents = {
    ...IFRAME_AUTH_EVENTS.fromParent,
    // The host's own submit button: the component resolves what is on screen (the selected
    // saved method, or the add-new form) and answers with `payment-method:result` carrying
    // the same requestId.
    "payment-method:submit": z.object({
        requestId: z.string().min(1),
        billingDetails: z
            .object({
                address: submitBillingAddressSchema.nullish(),
            })
            .nullish(),
    }),
};
export type PaymentMethodManagementOutgoingEventMap = typeof paymentMethodManagementOutgoingEvents;
