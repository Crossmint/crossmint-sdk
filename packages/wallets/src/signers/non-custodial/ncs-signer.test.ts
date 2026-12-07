import { describe, it, expect, vi } from "vitest";

import type { EmailInternalSignerConfig, PhoneInternalSignerConfig } from "../types";
import {
    AuthRejectedError,
    OnboardingSessionExpiredError,
    OtpValidationError,
    SignerAuthenticationError,
} from "../types";
import { EVMNonCustodialSigner } from "./ncs-evm-signer";
import { JWT_REQUIRED_ERROR_CODE } from "./ncs-signer";

function makeReadyConnection(onSendAction?: () => void) {
    return {
        sendAction: vi.fn(async () => {
            onSendAction?.();
            return { status: "success", signerStatus: "ready" };
        }),
    };
}

function makeConfig(overrides: Partial<EmailInternalSignerConfig> = {}): EmailInternalSignerConfig {
    return {
        type: "email",
        email: "test@example.com",
        locator: "email:test@example.com",
        address: "0x0000000000000000000000000000000000000000",
        crossmint: { apiKey: "ck_staging_test", jwt: "test-jwt" },
        clientTEEConnection: makeReadyConnection(),
        // Required by handleAuthRequired; not invoked when the signer reports "ready".
        onAuthRequired: vi.fn(async () => {}),
        ...overrides,
    } as unknown as EmailInternalSignerConfig;
}

function makePhoneConfig(overrides: Partial<PhoneInternalSignerConfig> = {}): PhoneInternalSignerConfig {
    return {
        type: "phone",
        phone: "+15551234",
        locator: "phone:+15551234",
        address: "0x0000000000000000000000000000000000000000",
        crossmint: { apiKey: "ck_staging_test", jwt: "test-jwt" },
        clientTEEConnection: makeReadyConnection(),
        onAuthRequired: vi.fn(async () => {}),
        ...overrides,
    } as unknown as PhoneInternalSignerConfig;
}

describe("NonCustodialSigner.ensureAuthenticated", () => {
    it("resets the signer frame before checking signer status", async () => {
        const calls: string[] = [];
        const resetSignerFrame = vi.fn(async () => {
            calls.push("reset");
        });
        const clientTEEConnection = makeReadyConnection(() => calls.push("get-status"));
        const signer = new EVMNonCustodialSigner(makeConfig({ resetSignerFrame, clientTEEConnection }));

        await signer.ensureAuthenticated();

        expect(resetSignerFrame).toHaveBeenCalledTimes(1);
        expect(clientTEEConnection.sendAction).toHaveBeenCalledTimes(1);
        // The reset must run before the status check so the OTP flow targets the fresh frame.
        expect(calls).toEqual(["reset", "get-status"]);
    });

    it("includes the channel in start-onboarding payload for phone signers", async () => {
        const clientTEEConnection = {
            connectionGeneration: 1,
            sendAction: vi.fn(async (args: { event: string }) => {
                if (args.event === "request:get-status") {
                    return { status: "success", signerStatus: "new-device" };
                }
                return { status: "success" };
            }),
        };
        let hasStarted = false;
        const onAuthRequired = vi.fn(
            async (
                _type: string,
                _locator: string,
                _needsAuth: boolean,
                send: () => Promise<void>,
                verify: (otp: string) => Promise<void>
            ) => {
                if (hasStarted) {
                    return;
                }
                hasStarted = true;
                await send();
                await verify("123456");
            }
        );
        const signer = new EVMNonCustodialSigner(
            makePhoneConfig({ clientTEEConnection, channel: "whatsapp", onAuthRequired })
        );

        await signer.ensureAuthenticated();

        expect(clientTEEConnection.sendAction).toHaveBeenCalledWith(
            expect.objectContaining({
                event: "request:start-onboarding",
                data: expect.objectContaining({
                    data: { authId: "phone:+15551234", channel: "whatsapp" },
                }),
            })
        );
    });

    it("resets the signer frame on every signature", async () => {
        const resetSignerFrame = vi.fn(async () => {});
        const signer = new EVMNonCustodialSigner(makeConfig({ resetSignerFrame }));

        await signer.ensureAuthenticated();
        await signer.ensureAuthenticated();

        expect(resetSignerFrame).toHaveBeenCalledTimes(2);
    });

    it("is a no-op when no reset hook is provided", async () => {
        const clientTEEConnection = makeReadyConnection();
        const signer = new EVMNonCustodialSigner(makeConfig({ clientTEEConnection, resetSignerFrame: undefined }));

        await expect(signer.ensureAuthenticated()).resolves.toBeUndefined();
        expect(clientTEEConnection.sendAction).toHaveBeenCalledTimes(1);
    });
});

describe("NonCustodialSigner without a TEE connection", () => {
    it("opens the connection it is given instead of the signer iframe", async () => {
        const clientTEEConnection = makeReadyConnection();
        const initializeClientTEEConnection = vi.fn(async () => clientTEEConnection);
        const signer = new EVMNonCustodialSigner(
            makeConfig({ clientTEEConnection: undefined, initializeClientTEEConnection } as never)
        );

        await signer.ensureAuthenticated();

        expect(initializeClientTEEConnection).toHaveBeenCalledTimes(1);
        expect(clientTEEConnection.sendAction).toHaveBeenCalledTimes(1);
    });
});

describe("NonCustodialSigner._exportPrivateKey", () => {
    it("resets the signer frame before exporting so iOS export uses a fresh frame", async () => {
        const calls: string[] = [];
        const resetSignerFrame = vi.fn(async () => {
            calls.push("reset");
        });
        const clientTEEConnection = makeReadyConnection(() => calls.push("get-status"));
        const signer = new EVMNonCustodialSigner(makeConfig({ resetSignerFrame, clientTEEConnection }));

        const exportTEEConnection = {
            sendAction: vi.fn(async () => {
                calls.push("export");
                return { status: "success" };
            }),
        };
        await signer._exportPrivateKey(exportTEEConnection as never);

        expect(resetSignerFrame).toHaveBeenCalledTimes(1);
        // The reset runs before authenticating and before the export request.
        expect(calls).toEqual(["reset", "get-status", "export"]);
    });
});

describe("NonCustodialSigner JWT handling", () => {
    it.each([undefined, "", "   "])("fails before contacting the frame when the JWT is %j", async (jwt) => {
        const clientTEEConnection = makeReadyConnection();
        const signer = new EVMNonCustodialSigner(
            makeConfig({ clientTEEConnection, crossmint: { apiKey: "ck_staging_test", jwt } as never })
        );

        const error = await signer.ensureAuthenticated().catch((e) => e);

        expect(error).toBeInstanceOf(SignerAuthenticationError);
        expect(error.code).toBe(JWT_REQUIRED_ERROR_CODE);
        expect(clientTEEConnection.sendAction).not.toHaveBeenCalled();
    });

    it("maps a rejected JWT on get-status to SignerAuthenticationError, not SignerStatusError", async () => {
        const clientTEEConnection = {
            sendAction: vi.fn(async () => ({ status: "error", error: "HTTP 401: " })),
        };
        const signer = new EVMNonCustodialSigner(makeConfig({ clientTEEConnection }));

        await expect(signer.ensureAuthenticated()).rejects.toBeInstanceOf(SignerAuthenticationError);
    });

    it("maps a rejected JWT on start-onboarding to SignerAuthenticationError, not OtpValidationError", async () => {
        let sendOtp: (() => Promise<void>) | undefined;
        const clientTEEConnection = {
            sendAction: vi.fn(async (args: { event: string }) =>
                args.event === "request:get-status"
                    ? { status: "success", signerStatus: "new-device" }
                    : { status: "error", error: "HTTP 401: " }
            ),
        };
        const onAuthRequired = vi.fn(async (_t: string, _l: string, needsAuth: boolean, send: () => Promise<void>) => {
            if (needsAuth) {
                sendOtp = send;
            }
        });
        const signer = new EVMNonCustodialSigner(
            makeConfig({ clientTEEConnection: clientTEEConnection as never, onAuthRequired: onAuthRequired as never })
        );
        const authSettled = signer.ensureAuthenticated().catch((e) => e);
        await new Promise((resolve) => setTimeout(resolve, 10));

        const error = await sendOtp?.().catch((e) => e);

        expect(error).toBeInstanceOf(SignerAuthenticationError);
        expect(error).not.toBeInstanceOf(OtpValidationError);
        // The pending auth promise settles with the same error, even if the UI layer later calls `reject`.
        await expect(authSettled).resolves.toBe(error);
    });

    it("still reports a wrong code on start-onboarding as OtpValidationError", async () => {
        let sendOtp: (() => Promise<void>) | undefined;
        const clientTEEConnection = {
            sendAction: vi.fn(async (args: { event: string }) =>
                args.event === "request:get-status"
                    ? { status: "success", signerStatus: "new-device" }
                    : { status: "error", error: "Too many attempts", code: "rate-limit" }
            ),
        };
        const onAuthRequired = vi.fn(async (_t: string, _l: string, needsAuth: boolean, send: () => Promise<void>) => {
            if (needsAuth) {
                sendOtp = send;
            }
        });
        const signer = new EVMNonCustodialSigner(
            makeConfig({ clientTEEConnection: clientTEEConnection as never, onAuthRequired: onAuthRequired as never })
        );
        void signer.ensureAuthenticated().catch(() => {});
        await new Promise((resolve) => setTimeout(resolve, 10));

        await expect(sendOtp?.()).rejects.toBeInstanceOf(OtpValidationError);
    });
});

type CompleteOnboardingResult = { status: string; error?: string; code?: string; signerStatus?: string };

function makeScriptedConnection(completeOnboarding: (callIndex: number) => CompleteOnboardingResult) {
    let completeCalls = 0;
    return {
        // Mutable: the test advances this to simulate the frame reloading mid-onboarding.
        connectionGeneration: 1,
        sendAction: vi.fn(async (args: { event: string }) => {
            switch (args.event) {
                case "request:get-status":
                    return { status: "success", signerStatus: "new-device" };
                case "request:start-onboarding":
                    return { status: "success", signerStatus: "new-device" };
                case "request:complete-onboarding":
                    return completeOnboarding(completeCalls++);
                case "request:sign":
                    return {
                        status: "success",
                        signature: { bytes: "0xsigned" },
                        publicKey: { encoding: "hex", keyType: "secp256k1", bytes: "0xpublic" },
                    };
                default:
                    return { status: "success" };
            }
        }),
    };
}

describe("NonCustodialSigner onboarding recovery", () => {
    function setup(completeOnboarding: (callIndex: number) => CompleteOnboardingResult) {
        const connection = makeScriptedConnection(completeOnboarding);
        let sendOtp: (() => Promise<void>) | undefined;
        let verifyOtp: ((otp: string) => Promise<void>) | undefined;
        let rejectAuth: (() => void) | undefined;
        // Capture the OTP callbacks from the first (needsAuth) onAuthRequired invocation.
        const onAuthRequired = vi.fn(
            async (
                _type: string,
                _locator: string,
                needsAuth: boolean,
                send: () => Promise<void>,
                verify: (otp: string) => Promise<void>,
                reject: () => void
            ) => {
                if (needsAuth && sendOtp == null) {
                    sendOtp = send;
                    verifyOtp = verify;
                    rejectAuth = reject;
                }
            }
        );
        const signer = new EVMNonCustodialSigner(
            makeConfig({ clientTEEConnection: connection as never, onAuthRequired: onAuthRequired as never })
        );
        return {
            signer,
            connection,
            getSendOtp: () => sendOtp,
            getVerifyOtp: () => verifyOtp,
            getReject: () => rejectAuth,
        };
    }

    const startCount = (connection: ReturnType<typeof makeScriptedConnection>) =>
        connection.sendAction.mock.calls.filter((c) => c[0].event === "request:start-onboarding").length;

    const flush = () => new Promise((resolve) => setTimeout(resolve, 10));

    it("re-issues a fresh OTP and keeps the flow alive when the frame reloads mid-onboarding", async () => {
        // complete-onboarding fails once (frame reloaded), then succeeds with the new code.
        const { signer, connection, getSendOtp, getVerifyOtp } = setup((i) =>
            i === 0 ? { status: "error", error: "no onboarding in progress" } : { status: "success" }
        );

        const authSettled = signer.ensureAuthenticated().then(
            () => "resolved",
            () => "rejected"
        );
        await flush();

        const sendOtp = getSendOtp();
        const verifyOtp = getVerifyOtp();
        expect(sendOtp).toBeDefined();
        expect(verifyOtp).toBeDefined();

        // OTP issued on connection generation 1.
        await sendOtp?.();

        // Process killed: the frame reloads and re-handshakes, advancing the generation.
        connection.connectionGeneration = 2;

        // The stale OTP fails to complete onboarding; a fresh OTP is requested and the flow stays alive.
        await expect(verifyOtp?.("stale-otp")).rejects.toBeInstanceOf(OnboardingSessionExpiredError);
        expect(startCount(connection)).toBe(2); // initial + re-issued

        // User enters the new code; onboarding completes and auth resolves.
        await verifyOtp?.("fresh-otp");
        await expect(authSettled).resolves.toBe("resolved");
    });

    it("keeps the signature pending and does not re-issue when the OTP is simply wrong", async () => {
        const { signer, connection, getSendOtp, getVerifyOtp } = setup(() => ({
            status: "error",
            error: "invalid OTP",
        }));

        let settled = false;
        signer.ensureAuthenticated().then(
            () => (settled = true),
            () => (settled = true)
        );
        await flush();

        await getSendOtp()?.();
        // Frame was NOT reloaded (generation unchanged): a genuine wrong-OTP error.
        await expect(getVerifyOtp()?.("wrong-otp")).rejects.toBeInstanceOf(OtpValidationError);
        await flush();
        expect(startCount(connection)).toBe(1); // no re-issue
        expect(settled).toBe(false);
    });

    it("signs when the retry after a wrong code succeeds", async () => {
        const { signer, getSendOtp, getVerifyOtp } = setup((i) =>
            i === 0 ? { status: "error", error: "Invalid or expired OTP" } : { status: "success" }
        );

        const authSettled = signer.ensureAuthenticated();
        await flush();

        await getSendOtp()?.();
        await expect(getVerifyOtp()?.("wrong-otp")).rejects.toBeInstanceOf(OtpValidationError);
        await getVerifyOtp()?.("right-otp");
        await expect(authSettled).resolves.toBeUndefined();
    });

    it("fails with the wrong-code error when the user gives up after a wrong code", async () => {
        const { signer, getSendOtp, getVerifyOtp, getReject } = setup(() => ({
            status: "error",
            error: "Invalid or expired OTP",
        }));

        const authSettled = signer.ensureAuthenticated();
        await flush();

        await getSendOtp()?.();
        await expect(getVerifyOtp()?.("wrong-otp")).rejects.toBeInstanceOf(OtpValidationError);
        getReject()?.();
        await expect(authSettled).rejects.toThrow(new OtpValidationError("Invalid or expired OTP"));
    });

    it("fails with AuthRejectedError when the user gives up before entering a code", async () => {
        const { signer, getSendOtp, getReject } = setup(() => ({ status: "success" }));

        const authSettled = signer.ensureAuthenticated();
        await flush();

        await getSendOtp()?.();
        getReject()?.();
        await expect(authSettled).rejects.toBeInstanceOf(AuthRejectedError);
    });

    it("resolves auth when the re-issued onboarding comes back ready after a reload (no second code)", async () => {
        // Frame reloads mid-onboarding; complete-onboarding fails, but the re-issued start-onboarding
        // comes back already "ready" (server considers the signer authenticated), so NO new code is sent.
        let startCalls = 0;
        const connection: { connectionGeneration: number; sendAction: ReturnType<typeof vi.fn> } = {
            connectionGeneration: 1,
            sendAction: vi.fn(async (args: { event: string }) => {
                switch (args.event) {
                    case "request:get-status":
                        return { status: "success", signerStatus: "new-device" };
                    case "request:start-onboarding":
                        startCalls++;
                        return startCalls === 1
                            ? { status: "success", signerStatus: "new-device" }
                            : { status: "success", signerStatus: "ready" };
                    case "request:complete-onboarding":
                        connection.connectionGeneration = 2; // frame reloaded before completion
                        return { status: "error", error: "no onboarding in progress" };
                    default:
                        return { status: "success" };
                }
            }),
        };

        let sendOtp: (() => Promise<void>) | undefined;
        let verifyOtp: ((otp: string) => Promise<void>) | undefined;
        const onAuthRequired = vi.fn(
            async (
                _type: string,
                _locator: string,
                needsAuth: boolean,
                send: () => Promise<void>,
                verify: (otp: string) => Promise<void>
            ) => {
                if (needsAuth && sendOtp == null) {
                    sendOtp = send;
                    verifyOtp = verify;
                }
            }
        );
        const signer = new EVMNonCustodialSigner(
            makeConfig({ clientTEEConnection: connection as never, onAuthRequired: onAuthRequired as never })
        );

        const authSettled = signer.ensureAuthenticated().then(
            () => "resolved",
            () => "rejected"
        );
        await flush();

        await sendOtp?.();
        // The re-issue is already ready, so there is no new code to enter: the flow must resolve cleanly,
        // not throw "session expired" and leave the auth promise pending forever.
        await expect(verifyOtp?.("stale-otp")).resolves.toBeUndefined();
        await expect(authSettled).resolves.toBe("resolved");
    });
});

describe("NonCustodialSigner with an onAuthRequired callback that runs the whole OTP flow", () => {
    function signerWith(completeOnboarding: (callIndex: number) => CompleteOnboardingResult, codes: string[]) {
        const connection = makeScriptedConnection(completeOnboarding);
        const onAuthRequired = vi.fn(
            async (
                _type: string,
                _locator: string,
                needsAuth: boolean,
                send: () => Promise<void>,
                verify: (otp: string) => Promise<void>
            ) => {
                if (!needsAuth) {
                    return;
                }
                await send();
                for (const code of codes) {
                    try {
                        await verify(code);
                        return;
                    } catch {
                        // The app shows "wrong code" and lets the user try the next one.
                    }
                }
            }
        );
        return new EVMNonCustodialSigner(
            makeConfig({ clientTEEConnection: connection as never, onAuthRequired: onAuthRequired as never })
        );
    }

    it("signs when the second code is right", async () => {
        const signer = signerWith(
            (i) => (i === 0 ? { status: "error", error: "Invalid or expired OTP" } : { status: "success" }),
            ["wrong-otp", "right-otp"]
        );

        await expect(signer.signTransaction("0xdeadbeef")).resolves.toEqual({ signature: "0xsigned" });
    });

    it("fails with the unauthorized error even when the next code is right", async () => {
        const signer = signerWith(
            (i) => (i === 0 ? { status: "error", error: "HTTP 401: " } : { status: "success" }),
            ["first-otp", "second-otp"]
        );

        await expect(signer.ensureAuthenticated()).rejects.toThrow(new OtpValidationError("HTTP 401: "));
    });

    it("fails with the wrong-code error when the callback returns after only wrong codes", async () => {
        const signer = signerWith(
            () => ({ status: "error", error: "Invalid or expired OTP" }),
            ["wrong-otp", "also-wrong"]
        );

        await expect(signer.ensureAuthenticated()).rejects.toThrow(new OtpValidationError("Invalid or expired OTP"));
    });
});
