import { describe, expect, test } from "vitest";
import { appendObjectToQueryParams } from "./appendObjectToQueryParams";

describe("appendObjectToQueryParams", () => {
    test.each(["jwt", "clientSecret"])("skips an empty %s like any empty value", (key) => {
        const queryParams = new URLSearchParams();

        appendObjectToQueryParams(queryParams, { [key]: undefined, locale: "en-US" });

        expect(queryParams.toString()).toBe("locale=en-US");
    });
});
