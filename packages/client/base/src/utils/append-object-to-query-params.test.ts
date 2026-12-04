import { describe, expect, test } from "vitest";
import { appendObjectToQueryParams } from "./appendObjectToQueryParams";

describe("appendObjectToQueryParams", () => {
    test.each(["jwt", "clientSecret"])("refuses to put %s in a URL", (key) => {
        expect(() => appendObjectToQueryParams(new URLSearchParams(), { [key]: "secret-value" })).toThrow(key);
    });

    test.each(["jwt", "clientSecret"])("skips an empty %s like any empty value", (key) => {
        const queryParams = new URLSearchParams();

        appendObjectToQueryParams(queryParams, { [key]: undefined, locale: "en-US" });

        expect(queryParams.toString()).toBe("locale=en-US");
    });
});
