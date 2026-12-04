import { describe, expect, test } from "vitest";
import { pageOrigin } from "./pageOrigin";

describe("pageOrigin", () => {
    test("returns the scheme and host of a page URL", () => {
        expect(pageOrigin("https://staging.crossmint.com/sdk/2024-03-05/embedded-checkout?auth=message")).toBe(
            "https://staging.crossmint.com"
        );
    });

    test("keeps the port", () => {
        expect(pageOrigin("http://localhost:3000/sdk")).toBe("http://localhost:3000");
    });

    test("does not take a host that only appears in the path", () => {
        expect(pageOrigin("https://evil.example/https://staging.crossmint.com")).toBe("https://evil.example");
    });

    test.each([undefined, null, "", "about:blank", "javascript:alert(1)"])("returns null for %s", (url) => {
        expect(pageOrigin(url)).toBeNull();
    });
});
