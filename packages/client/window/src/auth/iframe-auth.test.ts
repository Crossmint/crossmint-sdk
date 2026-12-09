import { describe, expect, expectTypeOf, test, vi } from "vitest";
import type { z } from "zod";

import { EventEmitter } from "../EventEmitter";
import type { SimpleMessageEvent, Transport } from "../transport/Transport";
import { IFRAME_AUTH_EVENTS, type IframeAuthChannel, iframeAuthSchema, provideIframeAuth } from ".";

function fakeChannel() {
    let onRequired: (() => void) | undefined;
    const channel = {
        send: vi.fn(),
        on: vi.fn((_event: "auth:required", callback: () => void) => {
            onRequired = callback;
            return "listener-1";
        }),
        off: vi.fn(),
    };
    return { channel, requireAuth: () => onRequired?.() };
}

describe("provideIframeAuth", () => {
    test("sends the credentials once connected", () => {
        const { channel } = fakeChannel();

        provideIframeAuth(channel, () => ({ jwt: "jwt-1" }));

        expect(channel.send).toHaveBeenCalledWith("auth:set", { jwt: "jwt-1" });
    });

    test("answers auth:required with the current credentials", () => {
        const { channel, requireAuth } = fakeChannel();
        let jwt = "jwt-1";
        provideIframeAuth(channel, () => ({ jwt, clientSecret: "secret-1" }));

        jwt = "jwt-2";
        requireAuth();

        expect(channel.send).toHaveBeenLastCalledWith("auth:set", { jwt: "jwt-2", clientSecret: "secret-1" });
    });

    test("sends an empty credential as missing", () => {
        const { channel } = fakeChannel();

        provideIframeAuth(channel, () => ({ jwt: "", clientSecret: "secret-1" }));

        expect(channel.send).toHaveBeenCalledWith("auth:set", { jwt: undefined, clientSecret: "secret-1" });
    });

    test.each([
        { name: "no credentials", auth: {} },
        { name: "empty credentials", auth: { jwt: "", clientSecret: "" } },
    ])("sends nothing with $name, at once or on auth:required", ({ auth }) => {
        const { channel, requireAuth } = fakeChannel();

        provideIframeAuth(channel, () => auth);
        requireAuth();

        expect(channel.on).toHaveBeenCalledWith("auth:required", expect.any(Function));
        expect(channel.send).not.toHaveBeenCalled();
    });

    test("stops answering after cleanup", () => {
        const { channel } = fakeChannel();

        provideIframeAuth(channel, () => ({ jwt: "jwt-1" }))();

        expect(channel.off).toHaveBeenCalledWith("listener-1");
    });

    test("accepts any emitter whose contract spreads IFRAME_AUTH_EVENTS", () => {
        type Incoming = typeof IFRAME_AUTH_EVENTS.fromChild & {
            "ui:height.changed": z.ZodObject<{ height: z.ZodNumber }>;
        };
        type Outgoing = typeof IFRAME_AUTH_EVENTS.fromParent;

        expectTypeOf<EventEmitter<Incoming, Outgoing>>().toMatchTypeOf<IframeAuthChannel>();
    });
});

describe("iframeAuthSchema", () => {
    test.each([
        { name: "a jwt", auth: { jwt: "jwt-1" }, valid: true },
        { name: "a client secret", auth: { clientSecret: "secret-1" }, valid: true },
        { name: "both credentials", auth: { jwt: "jwt-1", clientSecret: "secret-1" }, valid: true },
        { name: "no credentials", auth: {}, valid: false },
        { name: "an empty jwt", auth: { jwt: "" }, valid: false },
        { name: "an empty client secret", auth: { clientSecret: "" }, valid: false },
    ])("validates $name: $valid", ({ auth, valid }) => {
        expect(iframeAuthSchema.safeParse(auth).success).toBe(valid);
    });
});

describe("auth events over an emitter", () => {
    test("deliver auth:set to the iframe side", () => {
        const childListeners: ((message: SimpleMessageEvent) => void)[] = [];
        const toChild: Transport<typeof IFRAME_AUTH_EVENTS.fromParent> = {
            send: (message) => {
                for (const listener of childListeners) {
                    listener({ type: "message", data: message as SimpleMessageEvent["data"] });
                }
            },
            addMessageListener: () => "parent-listener",
            removeMessageListener: () => undefined,
        };
        const toParent: Transport<typeof IFRAME_AUTH_EVENTS.fromChild> = {
            send: () => undefined,
            addMessageListener: (listener) => {
                childListeners.push(listener as (message: SimpleMessageEvent) => void);
                return "child-listener";
            },
            removeMessageListener: () => undefined,
        };
        const parent = new EventEmitter(toChild, IFRAME_AUTH_EVENTS.fromChild, IFRAME_AUTH_EVENTS.fromParent);
        const child = new EventEmitter(toParent, IFRAME_AUTH_EVENTS.fromParent, IFRAME_AUTH_EVENTS.fromChild);
        const received = vi.fn();
        child.on("auth:set", received);

        provideIframeAuth(parent, () => ({ jwt: "jwt-1" }));

        expect(received).toHaveBeenCalledExactlyOnceWith({ jwt: "jwt-1" });
    });
});
