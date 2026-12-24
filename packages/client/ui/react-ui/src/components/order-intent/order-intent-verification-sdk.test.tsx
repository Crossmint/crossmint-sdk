import "@testing-library/jest-dom/vitest";

import { ApiError, VerificationCancelledError } from "@basis-theory/web-agentic";
import type { OrderIntentWithVerification } from "@crossmint/client-sdk-base";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { OrderIntentVerification, type OrderIntentVerificationProps } from "./OrderIntentVerification";

const API_ORIGIN = "https://api.test.basistheory.com";
const VISA_ORIGIN = "https://visa.example.test";
const EMBED = { iframe_url: `${VISA_ORIGIN}/session`, api_key: "public-visa-key", client_app_id: "test-app" };
const OTP_METHOD = { id: "sms", type: "sms", value: "***1234" };
const OTP_SELECTION = { type: "select_otp_method", methods: [OTP_METHOD] };
const OTP_ENTRY = { type: "otp", method: OTP_METHOD, max_attempts: 3, code_expiration_minutes: 5 };

type Provider = "vic" | "agentpay";
type Exchange = { action: string; next?: Record<string, unknown>; error?: string; status?: number };

// Only external API replies and provider windows are simulated. The component, SDK state machine,
// public-key transport, Shadow DOM prompts and error classes all run as shipped.
function verificationApi(provider: Provider, exchanges: Exchange[]) {
    const calls: Record<string, unknown>[] = [];
    const fetch = vi.fn((url: string, init?: RequestInit) => {
        expect(url).toBe(`${API_ORIGIN}/agentic/allowances/alw_test/verify`);
        expect(init?.method).toBe("POST");
        expect(new Headers(init?.headers).get("BT-API-KEY")).toBe("public-test-key");
        const body: Record<string, unknown> = JSON.parse(String(init?.body));
        const exchange = exchanges[calls.length];
        calls.push(body);
        expect(exchange, `Unexpected request: ${body.action}`).toBeDefined();
        expect(body).toMatchObject({ rail: "agentic-token", provider, action: exchange.action });
        return Promise.resolve(
            new Response(
                JSON.stringify(
                    exchange.error == null
                        ? {
                              rail: "agentic-token",
                              provider,
                              status: exchange.next == null ? "active" : "verification_required",
                              next_action: exchange.next,
                          }
                        : { type: exchange.error, title: exchange.error, status: exchange.status ?? 400 }
                ),
                { status: exchange.status ?? 200, headers: { "bt-trace-id": "trace_test" } }
            )
        );
    });
    vi.stubGlobal("fetch", fetch);
    return calls;
}

function orderIntent(provider: Provider): OrderIntentWithVerification {
    return {
        orderIntentId: crypto.randomUUID(),
        paymentMethodId: crypto.randomUUID(),
        status: "active",
        amount: { total: "100.00", spent: "0.00", reserved: "0.00", available: "100.00", currency: "USD" },
        description: "Approved purchase",
        rails: [{ rail: "agentic-token", provider, status: "pending_verification", credentialFormats: ["card"] }],
        verificationConfig: { allowanceId: "alw_test", environment: "test", publicApiKey: "public-test-key" },
        expiresAt: "2030-01-01T00:00:00Z",
    };
}

function mountVerification(provider: Provider = "vic", props: Partial<OrderIntentVerificationProps> = {}) {
    const onVerificationComplete = vi.fn();
    const onVerificationError = vi.fn();
    const view = render(
        <OrderIntentVerification
            orderIntent={orderIntent(provider)}
            onVerificationComplete={onVerificationComplete}
            onVerificationError={onVerificationError}
            {...props}
        />
    );
    return { ...view, onVerificationComplete, onVerificationError };
}

function dialog() {
    const modal = document.querySelector("[data-bt-web-agentic]")?.shadowRoot?.querySelector('[role="dialog"]');
    if (!(modal instanceof HTMLElement)) {
        throw new Error("Verification dialog is not mounted");
    }
    return within(modal);
}

async function clickButton(name: string) {
    await waitFor(() => expect(dialog().getByRole("button", { name })).toBeEnabled());
    await act(() => {
        fireEvent.click(dialog().getByRole("button", { name }));
        return Promise.resolve();
    });
}

async function submitOtp(code: string) {
    await waitFor(() => expect(dialog().getAllByRole("textbox")).toHaveLength(6));
    for (const [index, input] of dialog().getAllByRole("textbox").entries()) {
        fireEvent.input(input, { target: { value: code[index] } });
    }
    await clickButton("Confirm");
}

async function providerMessage(source: Window, origin: string, data: Record<string, unknown>) {
    await act(() => {
        window.dispatchEvent(new MessageEvent("message", { source, origin, data }));
        return Promise.resolve();
    });
}

function popupWindow() {
    const frame = document.createElement("iframe");
    frame.dataset.testPopup = "";
    document.body.appendChild(frame);
    const popup = frame.contentWindow;
    if (popup == null) {
        throw new Error("Provider window is unavailable");
    }
    vi.spyOn(popup, "close").mockImplementation(() => undefined);
    const postMessage = vi.spyOn(popup, "postMessage").mockImplementation(() => undefined);
    const open = vi.spyOn(window, "open").mockReturnValue(popup);
    return { popup, postMessage, open };
}

async function establishVisaSession() {
    await waitFor(() => {
        expect(document.querySelector<HTMLIFrameElement>(`iframe[src^="${VISA_ORIGIN}"]`)?.contentWindow).toBeTruthy();
    });
    const source = document.querySelector<HTMLIFrameElement>(`iframe[src^="${VISA_ORIGIN}"]`)?.contentWindow;
    if (source == null) {
        throw new Error("Visa session iframe is unavailable");
    }
    await providerMessage(source, VISA_ORIGIN, {
        type: "AUTH_SESSION_CREATED",
        sessionContext: { secureToken: "session-token" },
    });
}

function passkey(action: "REGISTER" | "AUTHENTICATE") {
    return {
        type: "passkey",
        embed: EMBED,
        passkey_context: {
            action,
            endpoint: "/authenticate",
            identifier: "visa-id",
            payload: "opaque",
            platform_type: "WEB",
        },
    };
}

describe("OrderIntentVerification with the published Basis Theory SDK", () => {
    afterEach(async () => {
        cleanup();
        await act(() => Promise.resolve());
        document.querySelectorAll("[data-test-popup]").forEach((frame) => frame.remove());
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    describe("when Visa starts directly with an OTP", () => {
        test.each([false, true])(
            "completes without a session or passkey (invalid first code: %s)",
            async (invalidFirst) => {
                const calls = verificationApi("vic", [
                    { action: "start", next: OTP_SELECTION },
                    { action: "select_otp_method", next: OTP_ENTRY },
                    ...(invalidFirst ? [{ action: "submit_otp", error: "INVALID_OTP", status: 400 }] : []),
                    { action: "submit_otp" },
                ]);
                const open = vi.spyOn(window, "open");
                const { onVerificationComplete, onVerificationError } = mountVerification();
                await clickButton("Continue");
                expect(onVerificationComplete).not.toHaveBeenCalled();
                await submitOtp("123456");
                if (invalidFirst) {
                    expect(dialog().getByRole("alert")).not.toBeEmptyDOMElement();
                    expect(onVerificationError).not.toHaveBeenCalled();
                    await submitOtp("654321");
                }
                await clickButton("Close");
                expect(onVerificationComplete).toHaveBeenCalledOnce();
                expect(onVerificationError).not.toHaveBeenCalled();
                expect(calls.at(-1)).toMatchObject({ otp_code: invalidFirst ? "654321" : "123456" });
                expect(open).not.toHaveBeenCalled();
                expect(document.querySelector("iframe")).toBeNull();
            }
        );

        test("reports cancellation without approving the allowance", async () => {
            verificationApi("vic", [{ action: "start", next: OTP_SELECTION }]);
            const { onVerificationComplete, onVerificationError } = mountVerification();
            await clickButton("Cancel");
            expect(onVerificationError).toHaveBeenCalledExactlyOnceWith(expect.any(VerificationCancelledError));
            expect(onVerificationComplete).not.toHaveBeenCalled();
            expect(document.querySelector("[data-bt-web-agentic]")).toBeNull();
        });

        test("disposes the real dialog without calling the host after unmount", async () => {
            verificationApi("vic", [{ action: "start", next: OTP_SELECTION }]);
            const { unmount, onVerificationComplete, onVerificationError } = mountVerification();
            await waitFor(() => expect(dialog().getByRole("radiogroup")).toBeVisible());
            unmount();
            await act(() => Promise.resolve());
            expect(document.querySelector("[data-bt-web-agentic]")).toBeNull();
            expect(onVerificationComplete).not.toHaveBeenCalled();
            expect(onVerificationError).not.toHaveBeenCalled();
        });
    });

    describe("when Visa requires a passkey", () => {
        test.each([false, true])("preserves session and passkey approval (new passkey: %s)", async (register) => {
            const calls = verificationApi("vic", [
                { action: "start", next: { type: "passkey_session", embed: EMBED } },
                { action: "submit_session", next: passkey(register ? "REGISTER" : "AUTHENTICATE") },
                ...(register
                    ? [
                          { action: "start", next: { type: "passkey_session", embed: EMBED } },
                          { action: "submit_session", next: passkey("AUTHENTICATE") },
                      ]
                    : []),
                { action: "submit_passkey" },
            ]);
            const { popup, postMessage } = popupWindow();
            const { onVerificationComplete, onVerificationError } = mountVerification();
            for (const action of register ? ["REGISTER", "AUTHENTICATE"] : ["AUTHENTICATE"]) {
                await establishVisaSession();
                await clickButton("Continue");
                await providerMessage(popup, VISA_ORIGIN, { type: "AUTH_READY", requestID: "request" });
                expect(postMessage).toHaveBeenLastCalledWith(
                    expect.objectContaining({
                        type: "AUTHENTICATE",
                        authenticationContext: expect.objectContaining({ action }),
                    }),
                    VISA_ORIGIN
                );
                expect(onVerificationComplete).not.toHaveBeenCalled();
                await providerMessage(popup, VISA_ORIGIN, {
                    type: "AUTH_COMPLETE",
                    assuranceData: { identifier: "visa-id", rpID: "session-id", fidoBlob: "assertion" },
                });
            }
            await clickButton("Close");
            expect(onVerificationComplete).toHaveBeenCalledOnce();
            expect(onVerificationError).not.toHaveBeenCalled();
            expect(calls.at(-1)).toMatchObject({
                assurance_data: {
                    identifier: "visa-id",
                    dfp_session_id: "session-id",
                    fido_assertion_data: { code: "assertion" },
                },
            });
            expect(document.querySelector(`iframe[src^="${VISA_ORIGIN}"]`)).toBeNull();
        });
    });

    describe("when the provider returns a hosted redirect", () => {
        test.each([
            ["vic", "visa_verification_complete"],
            ["agentpay", "mastercard_verification_complete"],
        ] as const)("completes %s only after the trusted bridge and API confirmation", async (provider, type) => {
            const calls = verificationApi(provider, [
                { action: "start", next: { type: "redirect", uri: "https://bank.example.test/verify" } },
                { action: "complete" },
            ]);
            const { popup } = popupWindow();
            const { onVerificationComplete, onVerificationError } = mountVerification(provider);
            await clickButton("Continue");
            // Neither a forged origin nor a different window can advance verification.
            await providerMessage(popup, "https://untrusted.example.test", { type });
            await providerMessage(window, API_ORIGIN, { type });
            expect(calls).toHaveLength(1);
            expect(onVerificationComplete).not.toHaveBeenCalled();
            await providerMessage(popup, API_ORIGIN, { type });
            await clickButton("Close");
            expect(calls.map((call) => call.action)).toEqual(["start", "complete"]);
            expect(onVerificationComplete).toHaveBeenCalledOnce();
            expect(onVerificationError).not.toHaveBeenCalled();
        });

        test("offers another user gesture when the popup is blocked", async () => {
            verificationApi("vic", [
                { action: "start", next: { type: "redirect", uri: "https://bank.example.test/verify" } },
            ]);
            vi.spyOn(window, "open").mockReturnValue(null);
            const { onVerificationComplete, onVerificationError } = mountVerification();
            await clickButton("Continue");
            expect(dialog().getByRole("alert")).toHaveTextContent(/blocked/i);
            expect(dialog().getByRole("button", { name: "Continue" })).toBeEnabled();
            expect(onVerificationError).not.toHaveBeenCalled();
            await clickButton("Cancel");
            expect(onVerificationComplete).not.toHaveBeenCalled();
            expect(onVerificationError).toHaveBeenCalledExactlyOnceWith(expect.any(VerificationCancelledError));
        });

        test.each([
            "ISSUER_AUTHENTICATION_FAILED",
            "ISSUER_AUTHENTICATION_EXPIRED",
            "ISSUER_AUTHENTICATION_NOT_CONFIRMED",
        ])("lets the buyer retry Visa bank verification after %s", async (error) => {
            verificationApi("vic", [
                { action: "start", next: { type: "redirect", uri: "https://bank.example.test/verify" } },
                { action: "complete", error, status: 422 },
                { action: "start", next: OTP_SELECTION },
                { action: "select_otp_method", next: OTP_ENTRY },
                { action: "submit_otp" },
            ]);
            const { popup } = popupWindow();
            const { onVerificationComplete, onVerificationError } = mountVerification();
            await clickButton("Continue");
            await providerMessage(popup, API_ORIGIN, { type: "visa_verification_complete" });
            await clickButton("Try Again");
            expect(onVerificationError).not.toHaveBeenCalled();
            await clickButton("Continue");
            await submitOtp("123456");
            await clickButton("Close");
            expect(onVerificationComplete).toHaveBeenCalledOnce();
        });

        test.each(["vic", "agentpay"] as const)("preserves the host redirect callback for %s", async (provider) => {
            verificationApi(provider, [
                { action: "start", next: { type: "redirect", uri: "https://bank.example.test/verify" } },
                { action: "complete" },
            ]);
            const openRedirect = vi.fn(() => Promise.resolve());
            const { onVerificationComplete, onVerificationError } = mountVerification(provider, { openRedirect });
            await clickButton("Continue");
            expect(openRedirect).toHaveBeenCalledExactlyOnceWith("https://bank.example.test/verify");
            await clickButton("Close");
            expect(onVerificationComplete).toHaveBeenCalledOnce();
            expect(onVerificationError).not.toHaveBeenCalled();
        });
    });

    describe("when the API rejects verification", () => {
        test("returns the real provider error to the host without approving", async () => {
            verificationApi("vic", [{ action: "start", error: "ALLOWANCE_EXPIRED", status: 400 }]);
            const { onVerificationComplete, onVerificationError } = mountVerification();
            await clickButton("Close");
            expect(onVerificationError).toHaveBeenCalledExactlyOnceWith(expect.any(ApiError));
            expect(onVerificationError.mock.calls[0][0]).toMatchObject({
                type: "ALLOWANCE_EXPIRED",
                traceId: "trace_test",
            });
            expect(onVerificationComplete).not.toHaveBeenCalled();
        });
    });
});
