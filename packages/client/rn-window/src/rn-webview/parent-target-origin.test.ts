import { describe, it, expect, vi, afterEach } from "vitest";
import { z } from "zod";
import { WebViewParent } from "./Parent";

// The polyfills import react-native-get-random-values, which vitest can't parse.
vi.mock("../polyfills", () => ({}));

const OUTGOING_EVENTS = { ping: z.object({ value: z.string() }) };
const MESSAGE = { event: "ping", data: { value: "hello" } };
const CHECKOUT_ORIGIN = "https://checkout.example.com";

// The script that delivers MESSAGE when no targetOrigin is set, byte for byte.
const UNGUARDED_SCRIPT = [
    "",
    "                    (function() {",
    "                        if (window.onMessageFromRN) {",
    `                            window.onMessageFromRN(${JSON.stringify(JSON.stringify(MESSAGE))});`,
    "                        } else {",
    '                            console.error("[RN] onMessageFromRN not found");',
    "                        }",
    "                        true;",
    "                    })()",
    "                ",
].join("\n");

function sendPing(targetOrigin?: string): string {
    const injectJavaScript = vi.fn();
    const parent = new WebViewParent({ current: { injectJavaScript } } as never, {
        incomingEvents: {},
        outgoingEvents: OUTGOING_EVENTS,
        targetOrigin,
    });
    parent.send("ping", MESSAGE.data);
    expect(injectJavaScript).toHaveBeenCalledTimes(1);
    return injectJavaScript.mock.calls[0][0];
}

function runInPage(script: string, pageOrigin: string) {
    const page = { location: { origin: pageOrigin }, onMessageFromRN: vi.fn() };
    new Function("window", script)(page);
    return page.onMessageFromRN;
}

describe("WebViewParent message injection", () => {
    afterEach(() => vi.restoreAllMocks());

    describe("when constructed without targetOrigin", () => {
        it("injects the unguarded delivery script", () => {
            expect(sendPing()).toBe(UNGUARDED_SCRIPT);
        });

        it("delivers the message to any page", () => {
            const onMessageFromRN = runInPage(sendPing(), "https://other.example.com");
            expect(onMessageFromRN).toHaveBeenCalledWith(JSON.stringify(MESSAGE));
        });
    });

    describe("when constructed with targetOrigin", () => {
        it("wraps the delivery script in a check of window.location.origin", () => {
            expect(sendPing(CHECKOUT_ORIGIN)).toBe(
                `if (window.location.origin === "https://checkout.example.com") {${UNGUARDED_SCRIPT}}`
            );
        });

        it("delivers the message to a page on that origin", () => {
            const onMessageFromRN = runInPage(sendPing(CHECKOUT_ORIGIN), CHECKOUT_ORIGIN);
            expect(onMessageFromRN).toHaveBeenCalledWith(JSON.stringify(MESSAGE));
        });

        it.each([
            "https://evil.example.com",
            "http://checkout.example.com",
            "https://checkout.example.com:8443",
            "null",
        ])("delivers nothing and throws nothing on a page at %s", (pageOrigin) => {
            const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
            const onMessageFromRN = runInPage(sendPing(CHECKOUT_ORIGIN), pageOrigin);
            expect(onMessageFromRN).not.toHaveBeenCalled();
            expect(consoleError).not.toHaveBeenCalled();
        });

        it.each([
            "https://www.crossmint.com",
            "http://localhost:3000",
            "https://example.com:8443",
            "http://[::1]:8080",
            // A fully qualified host name keeps its trailing dot in `window.location.origin`.
            "https://checkout.example.com.",
            "https://checkout.example.com.:8443",
        ])("accepts the origin %s", (targetOrigin) => {
            expect(sendPing(targetOrigin)).toContain(`window.location.origin === ${JSON.stringify(targetOrigin)}`);
        });

        it.each([
            ["an empty string", ""],
            ["a trailing slash", "https://www.crossmint.com/"],
            ["a path", "https://www.crossmint.com/embed"],
            ["a query", "https://www.crossmint.com?x=1"],
            ["a non-http scheme", "ftp://www.crossmint.com"],
            ["a host that is only a dot", "https://."],
            ["two trailing dots", "https://www.crossmint.com.."],
            ["an upper case host", "https://WWW.crossmint.com"],
            ["the https default port", "https://www.crossmint.com:443"],
            ["the http default port", "http://www.crossmint.com:80"],
            ["an out of range port", "https://www.crossmint.com:70000"],
            ["the opaque origin", "null"],
            ["a wildcard", "*"],
            ["a quote that would end the string literal", 'https://www.crossmint.com"){};alert(1);if(("'],
        ])("throws at construction for %s", (_, targetOrigin) => {
            expect(
                () => new WebViewParent({ current: null }, { incomingEvents: {}, outgoingEvents: {}, targetOrigin })
            ).toThrow(/targetOrigin must be an http or https origin/);
        });
    });
});
