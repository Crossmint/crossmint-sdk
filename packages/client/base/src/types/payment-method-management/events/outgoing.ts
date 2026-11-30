import { z } from "zod";

export const paymentMethodManagementOutgoingEvents = {
    // The host's own submit button: the component resolves what is on screen (the selected
    // saved method, or the add-new form) and answers with `payment-method:result` carrying
    // the same requestId.
    "payment-method:submit": z.object({
        requestId: z.string().min(1),
        billingDetails: z
            .object({
                address: z
                    .object({
                        country: z.string(),
                        line1: z.string(),
                        line2: z.string().optional(),
                        city: z.string(),
                        stateOrRegion: z.string().optional(),
                        postalCode: z.string(),
                    })
                    .nullish(),
            })
            .nullish(),
    }),
};
export type PaymentMethodManagementOutgoingEventMap = typeof paymentMethodManagementOutgoingEvents;
