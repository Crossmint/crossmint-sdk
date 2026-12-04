import { describe, expect, test } from "vitest";
import {
    appendAuthViaMessage,
    assertNoIframeCredentials,
    getIframeAuth,
    withoutIframeCredentials,
} from "./iframeCredentials";

describe("iframeCredentials", () => {
    test("strips the credentials and keeps every other prop", () => {
        const props = { jwt: "jwt-1", clientSecret: "secret-1", orderId: "order-1", locale: "en-US" };

        expect(withoutIframeCredentials(props)).toEqual({ orderId: "order-1", locale: "en-US" });
        expect(props.jwt).toBe("jwt-1");
    });

    test("reads the credentials the iframe needs", () => {
        expect(getIframeAuth({ jwt: "jwt-1", clientSecret: "secret-1" })).toEqual({
            jwt: "jwt-1",
            clientSecret: "secret-1",
        });
    });

    test("tells the iframe to wait for auth:set", () => {
        const queryParams = new URLSearchParams();

        appendAuthViaMessage(queryParams);

        expect(queryParams.get("auth")).toBe("message");
    });

    test.each(["jwt", "clientSecret"])("refuses an iframe URL that carries %s", (key) => {
        expect(() => assertNoIframeCredentials(new URLSearchParams({ [key]: "secret-value" }))).toThrow(key);
    });

    test("accepts an iframe URL without credentials", () => {
        expect(() => assertNoIframeCredentials(new URLSearchParams({ auth: "message" }))).not.toThrow();
    });
});
