import { afterEach, describe, expect, test, vi } from "vitest";
import { appendTargetOrigin } from "./appendTargetOrigin";

// A sandboxed page keeps its URL in `location`, so the stub sets both.
function targetOriginFor(origin: string | undefined) {
    vi.stubGlobal("window", { origin, location: { origin: "https://app.example.com" } });
    const queryParams = new URLSearchParams();
    appendTargetOrigin(queryParams);
    return queryParams.get("targetOrigin");
}

describe("appendTargetOrigin", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test("adds the page origin", () => {
        expect(targetOriginFor("https://app.example.com")).toBe("https://app.example.com");
    });

    describe("when the page has no origin to post to", () => {
        test.each([
            { when: "it is sandboxed without allow-same-origin", origin: "null" },
            { when: "it runs in React Native", origin: undefined },
        ])("leaves targetOrigin out when $when", ({ origin }) => {
            expect(targetOriginFor(origin)).toBeNull();
        });
    });
});
