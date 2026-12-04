import { afterEach, describe, expect, test, vi } from "vitest";
import { appendTargetOrigin } from "./appendTargetOrigin";

function targetOriginFor(fakeWindow: { origin?: string; location?: { origin: string } }) {
    vi.stubGlobal("window", fakeWindow);
    const queryParams = new URLSearchParams();
    appendTargetOrigin(queryParams);
    return queryParams.get("targetOrigin");
}

describe("appendTargetOrigin", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test("adds the page origin", () => {
        const origin = "https://app.example.com";
        expect(targetOriginFor({ origin, location: { origin } })).toBe(origin);
    });

    describe("when the page has no origin to post to", () => {
        test.each([
            {
                when: "it is sandboxed without allow-same-origin",
                fakeWindow: { origin: "null", location: { origin: "https://app.example.com" } },
            },
            { when: "it runs in React Native", fakeWindow: {} },
        ])("leaves targetOrigin out when $when", ({ fakeWindow }) => {
            expect(targetOriginFor(fakeWindow)).toBeNull();
        });
    });
});
