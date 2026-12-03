import { afterEach, describe, expect, test, vi } from "vitest";
import { appendTargetOrigin } from "./appendTargetOrigin";

function targetOriginFor(location: { origin: string } | undefined) {
    vi.stubGlobal("window", { location });
    const queryParams = new URLSearchParams();
    appendTargetOrigin(queryParams);
    return queryParams.get("targetOrigin");
}

describe("appendTargetOrigin", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test.each([
        {
            when: "a page origin exists",
            location: { origin: "https://app.example.com" },
            expected: "https://app.example.com",
        },
        { when: "the page has an opaque origin", location: { origin: "null" }, expected: null },
        { when: "there is no location (React Native)", location: undefined, expected: null },
    ])("adds $expected when $when", ({ location, expected }) => {
        expect(targetOriginFor(location)).toBe(expected);
    });
});
