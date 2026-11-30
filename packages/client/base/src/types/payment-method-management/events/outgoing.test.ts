import { describe, expect, it } from "vitest";
import { paymentMethodManagementOutgoingEvents } from "./outgoing";

const submitSchema = paymentMethodManagementOutgoingEvents["payment-method:submit"];

describe("payment-method:submit", () => {
    // The iframe answers an incomplete address with `invalid_billing_address`; a dropped message would time out.
    it("passes an incomplete billing address through to the iframe", () => {
        const data = { requestId: "r1", billingDetails: { address: { country: "GB", line1: "1 Poultry" } } };

        expect(submitSchema.safeParse(data)).toEqual({ success: true, data });
    });
});
