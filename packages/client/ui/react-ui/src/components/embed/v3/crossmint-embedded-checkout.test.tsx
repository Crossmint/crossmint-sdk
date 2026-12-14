import "@testing-library/jest-dom/vitest";

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { CrossmintEmbeddedCheckoutV3Props } from "@crossmint/client-sdk-base";
import { LoggerContext } from "../../../providers/CrossmintProvider";
import { CrossmintEmbeddedCheckout } from "./CrossmintEmbeddedCheckoutV3";

const listeners: { event: string; handler: (data: unknown) => void }[] = [];
const mocks = vi.hoisted(() => ({
    send: vi.fn(),
    off: vi.fn(),
    createClient: vi.fn(),
}));

// The real service builds the URL; only the iframe client is fake.
vi.mock("@crossmint/client-sdk-base", async (original) => {
    const actual = await original<typeof import("@crossmint/client-sdk-base")>();
    return {
        ...actual,
        crossmintEmbeddedCheckoutV3Service: (args: Parameters<typeof actual.crossmintEmbeddedCheckoutV3Service>[0]) => {
            const service = actual.crossmintEmbeddedCheckoutV3Service(args);
            return { iframe: { ...service.iframe, createClient: mocks.createClient } };
        },
    };
});

vi.mock("@crossmint/client-sdk-react-base", async () => {
    const { createContext } = await vi.importActual<typeof import("react")>("react");
    return {
        useCrossmint: () => ({ crossmint: { apiKey: "ck_staging_key" } }),
        createLoggerContext: () => createContext(null),
    };
});

vi.mock("@/utils/createCrossmintApiClient", () => ({
    createCrossmintApiClient: () => ({
        buildUrl: (path: string) => `https://staging.crossmint.com${path}`,
        crossmint: { apiKey: "ck_staging_key" },
        internalConfig: { sdkMetadata: { name: "test-sdk", version: "1.0.0" } },
        parsedAPIKey: { environment: "staging" },
    }),
}));

const PAYMENT = { crypto: { enabled: false }, fiat: { enabled: true } };
const BUYER: CrossmintEmbeddedCheckoutV3Props = {
    orderId: "order-1",
    clientSecret: "secret-1",
    jwt: "jwt-1",
    payment: PAYMENT,
};
const GUEST: CrossmintEmbeddedCheckoutV3Props = {
    lineItems: { collectionLocator: "crossmint:collection-1" },
    payment: PAYMENT,
};

function iframe() {
    return screen.getByRole("crossmint-embedded-checkout.iframe");
}

function src() {
    return new URL(iframe().getAttribute("src") ?? "");
}

function emit(event: string, data: unknown) {
    act(() => {
        for (const listener of listeners.filter((entry) => entry.event === event)) {
            listener.handler(data);
        }
    });
}

function authSets() {
    return mocks.send.mock.calls.filter(([event]) => event === "auth:set");
}

function authErrors() {
    return vi.mocked(console.error).mock.calls.filter(([message]) => String(message).includes("auth:required"));
}

beforeEach(() => {
    vi.resetAllMocks();
    listeners.length = 0;
    mocks.createClient.mockImplementation(() => ({
        on: vi.fn((event: string, handler: (data: unknown) => void) => {
            listeners.push({ event, handler });
            return `listener-id:${event}`;
        }),
        off: mocks.off,
        send: mocks.send,
    }));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe("<CrossmintEmbeddedCheckout />", () => {
    describe("when the buyer has credentials", () => {
        test("keeps them out of the iframe URL and asks for message auth", () => {
            render(<CrossmintEmbeddedCheckout {...BUYER} />);

            expect(src().searchParams.get("auth")).toBe("message");
            expect(src().searchParams.get("jwt")).toBeNull();
            expect(src().searchParams.get("clientSecret")).toBeNull();
            expect(src().searchParams.get("orderId")).toBe("order-1");
        });

        test("answers auth:required with auth:set", () => {
            render(<CrossmintEmbeddedCheckout {...BUYER} />);
            mocks.send.mockClear();

            emit("auth:required", {});

            expect(authSets()).toEqual([["auth:set", { jwt: "jwt-1", clientSecret: "secret-1" }]]);
        });
    });

    describe("when the buyer is a guest", () => {
        test("loads without the flag and sends no auth:set", () => {
            vi.useFakeTimers();
            render(<CrossmintEmbeddedCheckout {...GUEST} />);
            fireEvent.load(iframe());

            emit("auth:required", {});
            act(() => vi.advanceTimersByTime(60_000));

            expect(src().searchParams.get("auth")).toBeNull();
            expect(authSets()).toEqual([]);
            expect(authErrors()).toEqual([]);
        });
    });

    describe("when the credentials change", () => {
        test("bumps authRevision once, so the same iframe loads the new URL", () => {
            const { rerender } = render(
                <StrictMode>
                    <CrossmintEmbeddedCheckout {...BUYER} />
                </StrictMode>
            );
            const before = iframe();
            expect(src().searchParams.get("authRevision")).toBeNull();

            rerender(
                <StrictMode>
                    <CrossmintEmbeddedCheckout {...BUYER} jwt="jwt-2" />
                </StrictMode>
            );

            expect(iframe()).toBe(before);
            expect(src().searchParams.get("authRevision")).toBe("1");
            expect(src().searchParams.get("jwt")).toBeNull();
            mocks.send.mockClear();
            emit("auth:required", {});
            expect(authSets().at(-1)).toEqual(["auth:set", { jwt: "jwt-2", clientSecret: "secret-1" }]);
        });

        test("keeps authRevision when an unrelated prop changes", () => {
            const { rerender } = render(<CrossmintEmbeddedCheckout {...BUYER} />);

            rerender(<CrossmintEmbeddedCheckout {...BUYER} appearance={{ variables: { borderRadius: "4px" } }} />);

            expect(src().searchParams.get("authRevision")).toBeNull();
        });
    });

    describe("when unmounted", () => {
        test("removes every listener by its returned id, not by event name", () => {
            const { unmount } = render(<CrossmintEmbeddedCheckout {...BUYER} />);

            unmount();

            for (const event of ["auth:required", "ui:height.changed", "crypto:load"]) {
                expect(mocks.off).toHaveBeenCalledWith(`listener-id:${event}`);
            }
            expect(mocks.off).not.toHaveBeenCalledWith("ui:height.changed");
        });
    });

    describe("when the iframe never asks for credentials", () => {
        function renderWithLogger() {
            const logger = { error: vi.fn() };
            render(
                <LoggerContext.Provider value={logger as never}>
                    <CrossmintEmbeddedCheckout {...BUYER} />
                </LoggerContext.Provider>
            );
            return logger;
        }

        test("logs once, 10 seconds after the iframe loads", () => {
            vi.useFakeTimers();
            const logger = renderWithLogger();
            fireEvent.load(iframe());

            act(() => vi.advanceTimersByTime(9_999));
            expect(logger.error).not.toHaveBeenCalled();
            act(() => vi.advanceTimersByTime(60_000));

            expect(logger.error).toHaveBeenCalledExactlyOnceWith("react.iframeAuth.notRequested", {
                component: "embeddedCheckout",
                waitedMs: 10_000,
            });
            expect(authErrors()).toHaveLength(1);
        });

        test("stays quiet once the iframe sends auth:required", () => {
            vi.useFakeTimers();
            const logger = renderWithLogger();
            fireEvent.load(iframe());

            emit("auth:required", {});
            act(() => vi.advanceTimersByTime(60_000));

            expect(logger.error).not.toHaveBeenCalled();
            expect(authErrors()).toEqual([]);
        });

        // Another order loads a new document with the same credentials: that document must ask too.
        test("watches the new document when a prop other than the credentials changes the URL", () => {
            vi.useFakeTimers();
            const logger = { error: vi.fn() };
            const checkout = (props: CrossmintEmbeddedCheckoutV3Props) => (
                <LoggerContext.Provider value={logger as never}>
                    <CrossmintEmbeddedCheckout {...props} />
                </LoggerContext.Provider>
            );
            const { rerender } = render(checkout(BUYER));
            fireEvent.load(iframe());
            emit("auth:required", {});

            rerender(checkout({ ...BUYER, orderId: "order-2" }));
            expect(src().searchParams.get("authRevision")).toBeNull();
            fireEvent.load(iframe());
            act(() => vi.advanceTimersByTime(60_000));

            expect(logger.error).toHaveBeenCalledExactlyOnceWith("react.iframeAuth.notRequested", {
                component: "embeddedCheckout",
                waitedMs: 10_000,
            });
        });
    });
});
