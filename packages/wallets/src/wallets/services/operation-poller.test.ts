import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiClient, WalletLocator } from "../../api";
import {
    SignatureConfirmationTimeoutError,
    SignatureNotAvailableError,
    SigningFailedError,
    TransactionAwaitingApprovalError,
    TransactionCancelledError,
    TransactionConfirmationTimeoutError,
    TransactionExpiredError,
    TransactionHashNotFoundError,
    TransactionNotAvailableError,
    TransactionSendingFailedError,
} from "../../utils/errors";
import { walletsLogger } from "../../logger";
import type { PendingApproval } from "../types";
import {
    createExpiredRequest,
    createQuorumApiEntry,
    createQuorumPendingApproval,
    TRANSACTION_EXPIRED_API_MESSAGE,
} from "../__tests__/test-helpers";
import {
    waitForSignatureCompletion,
    waitForTransactionCompletion,
    waitForTransactionOutcome,
} from "./operation-poller";

const WALLET_LOCATOR = "me:evm:smart" as WalletLocator;
const AWAITING_APPROVAL_MESSAGE =
    "Transaction is awaiting approval. Please submit required approvals before waiting for completion.";

const txSuccess = (id: string, onChain: Record<string, unknown>) => ({ id, status: "success", onChain }) as any;
const txAwaiting = (id: string, approvals?: { pending: PendingApproval[] }) =>
    ({ id, status: "awaiting-approval", approvals: approvals && { ...approvals, submitted: [] } }) as any;

const FLAT_APPROVAL = {
    signer: {
        type: "external-wallet",
        address: "0x1111111111111111111111111111111111111111",
        locator: "external-wallet:0x1111111111111111111111111111111111111111",
    },
    message: "0xflat",
} as PendingApproval;

// The rejection handler is attached before timers run so vitest never sees an unhandled rejection.
async function settleWithTimers<T>(promise: Promise<T>): Promise<{ ok: true; value: T } | { ok: false; error: any }> {
    const outcome = promise.then(
        (value) => ({ ok: true as const, value }),
        (error) => ({ ok: false as const, error })
    );
    await vi.runAllTimersAsync();
    return await outcome;
}

async function settleError(promise: Promise<unknown>): Promise<any> {
    const result = await settleWithTimers(promise);
    expect(result.ok).toBe(false);
    return result.ok ? undefined : result.error;
}

async function settleValue<T>(promise: Promise<T>): Promise<T> {
    const result = await settleWithTimers(promise);
    expect(result.ok).toBe(true);
    return result.ok ? result.value : Promise.reject(result.error);
}

describe("operation-poller", () => {
    let mockApiClient: { getTransaction: ReturnType<typeof vi.fn>; getSignature: ReturnType<typeof vi.fn> };
    const apiClient = () => mockApiClient as unknown as ApiClient;

    beforeEach(() => {
        vi.clearAllMocks();
        vi.useFakeTimers();
        mockApiClient = { getTransaction: vi.fn(), getSignature: vi.fn() };
    });
    afterEach(() => vi.useRealTimers());

    describe("waitForTransactionCompletion", () => {
        const pollTx = (id: string, options?: { timeoutMs?: number }) =>
            waitForTransactionCompletion(apiClient(), WALLET_LOCATOR, id, options);

        it("throws TransactionConfirmationTimeoutError only after timeoutMs is strictly exceeded", async () => {
            mockApiClient.getTransaction.mockResolvedValue({ id: "txn-timeout", status: "pending" } as any);
            let captured: any = null;
            const promise = pollTx("txn-timeout").catch((e) => (captured = e));

            await vi.advanceTimersByTimeAsync(60_000);
            expect(captured).toBeNull();
            await vi.runAllTimersAsync();
            await promise;

            expect(captured).toBeInstanceOf(TransactionConfirmationTimeoutError);
            expect(captured.message).toBe("Transaction confirmation timeout");
            expect(captured.transactionId).toBe("txn-timeout");
            expect(mockApiClient.getTransaction.mock.calls.length).toBeGreaterThan(5);
        });

        it("logs 'wallet.approve: waiting for transaction confirmation' with transactionId and timeoutMs", async () => {
            mockApiClient.getTransaction.mockResolvedValue(txSuccess("txn-log", { txId: "0xhash" }));
            await settleValue(pollTx("txn-log"));
            expect(walletsLogger.info).toHaveBeenCalledWith("wallet.approve: waiting for transaction confirmation", {
                transactionId: "txn-log",
                timeoutMs: 60_000,
            });
        });

        it("honors a custom timeoutMs option", async () => {
            mockApiClient.getTransaction.mockResolvedValue({ id: "txn-short", status: "pending" } as any);
            const error = await settleError(pollTx("txn-short", { timeoutMs: 1_000 }));
            expect(error).toBeInstanceOf(TransactionConfirmationTimeoutError);
            expect(error.transactionId).toBe("txn-short");
            expect(walletsLogger.info).toHaveBeenCalledWith("wallet.approve: waiting for transaction confirmation", {
                transactionId: "txn-short",
                timeoutMs: 1_000,
            });
        });

        it.each([
            {
                title: "throws TransactionSendingFailedError including the failed response payload when status is failed",
                response: { id: "txn-fail", status: "failed" } as any,
                errorClass: TransactionSendingFailedError,
                message: 'Transaction sending failed: {"id":"txn-fail","status":"failed"}',
            },
            {
                title: "throws TransactionAwaitingApprovalError when transaction is awaiting-approval",
                response: { id: "txn-await", status: "awaiting-approval" } as any,
                errorClass: TransactionAwaitingApprovalError,
                message: AWAITING_APPROVAL_MESSAGE,
            },
            {
                title: "throws TransactionHashNotFoundError when success response has neither txId nor txHash",
                response: txSuccess("txn-nohash", {}),
                errorClass: TransactionHashNotFoundError,
                message: "Transaction hash not found on transaction response",
            },
            {
                title: "ignores a non-string txHash and throws TransactionHashNotFoundError",
                response: txSuccess("txn-numhash", { txHash: 12345 }),
                errorClass: TransactionHashNotFoundError,
                message: "Transaction hash not found on transaction response",
            },
        ])("$title", async ({ response, errorClass, message }) => {
            mockApiClient.getTransaction.mockResolvedValue(response);
            const error = await settleError(pollTx(response.id));
            expect(error).toBeInstanceOf(errorClass);
            expect(error.message).toBe(message);
        });

        it("polls at a fixed cadence during the fast window, then backs off exponentially capped at maxBackoffMs", async () => {
            let response: any = { id: "txn-loop", status: "pending" };
            mockApiClient.getTransaction.mockImplementation(async () => response);
            const calls = () => mockApiClient.getTransaction.mock.calls.length;
            const promise = pollTx("txn-loop");

            await vi.advanceTimersByTimeAsync(0); // t=0
            expect(calls()).toBe(1);

            await vi.advanceTimersByTimeAsync(499); // t=499
            expect(calls()).toBe(1);
            await vi.advanceTimersByTimeAsync(1); // t=500
            expect(calls()).toBe(2);

            // Fixed 500ms cadence through the 5s fast window: polls at t=0..5500
            await vi.advanceTimersByTimeAsync(5_000); // t=5500
            expect(calls()).toBe(12);

            // Past the window the backoff grows 1.5x per poll: 750, 1125, 1688, then capped at 2000
            await vi.advanceTimersByTimeAsync(750); // t=6250
            expect(calls()).toBe(13);
            await vi.advanceTimersByTimeAsync(1_125); // t=7375
            expect(calls()).toBe(14);
            await vi.advanceTimersByTimeAsync(1_688); // t=9063
            expect(calls()).toBe(15);
            await vi.advanceTimersByTimeAsync(2_000); // t=11063
            expect(calls()).toBe(16);
            await vi.advanceTimersByTimeAsync(8_000); // t=19063 — capped cadence adds one poll per 2s
            expect(calls()).toBe(20);

            response = txSuccess("txn-loop", {
                txId: "0xfinalhash",
                explorerLink: "https://explorer.example.com/tx/0xfinalhash",
            });
            await vi.runAllTimersAsync();
            expect(await promise).toEqual({
                hash: "0xfinalhash",
                explorerLink: "https://explorer.example.com/tx/0xfinalhash",
                transactionId: "txn-loop",
            });
            expect(calls()).toBe(21);
            expect(mockApiClient.getTransaction).toHaveBeenCalledWith("me:evm:smart", "txn-loop");
        });

        it("throws TransactionNotAvailableError when getTransaction returns an error mid-polling", async () => {
            const errorResponse = { id: "txn-err", status: "failed", error: { message: "execution reverted" } };
            mockApiClient.getTransaction
                .mockResolvedValueOnce({ id: "txn-err", status: "pending" } as any)
                .mockResolvedValue(errorResponse as any);
            const error = await settleError(pollTx("txn-err"));
            expect(error).toBeInstanceOf(TransactionNotAvailableError);
            expect(error.message).toBe(JSON.stringify(errorResponse));
            expect(mockApiClient.getTransaction).toHaveBeenCalledTimes(2);
        });

        it.each([
            {
                title: "falls back to onChain.txHash for the returned hash when txId is absent",
                response: txSuccess("txn-stellar", { txHash: "stellar-tx-hash-abc123" }),
                expectedHash: "stellar-tx-hash-abc123",
            },
            {
                title: "prefers onChain.txId over txHash when both are present",
                response: txSuccess("txn-both", { txId: "the-tx-id", txHash: "the-tx-hash" }),
                expectedHash: "the-tx-id",
            },
        ])("$title", async ({ response, expectedHash }) => {
            mockApiClient.getTransaction.mockResolvedValue(response);
            const value = await settleValue(pollTx(response.id));
            expect(value.hash).toBe(expectedHash);
        });

        it("returns explorerLink from onChain and defaults to empty string when missing", async () => {
            mockApiClient.getTransaction.mockResolvedValue(
                txSuccess("txn-link", { txId: "0xhash1", explorerLink: "https://explorer.example.com/tx/0xhash1" })
            );
            expect(await settleValue(pollTx("txn-link"))).toEqual({
                hash: "0xhash1",
                explorerLink: "https://explorer.example.com/tx/0xhash1",
                transactionId: "txn-link",
            });

            mockApiClient.getTransaction.mockResolvedValue(txSuccess("txn-nolink", { txId: "0xhash2" }));
            expect(await settleValue(pollTx("txn-nolink"))).toEqual({
                hash: "0xhash2",
                explorerLink: "",
                transactionId: "txn-nolink",
            });
        });

        describe("when only quorum members must still approve", () => {
            it("returns the transaction id without a hash or explorer link", async () => {
                const quorum = createQuorumApiEntry({ threshold: 2, memberCount: 3 });
                const [signed, ...others] = quorum.members;
                const entry = createQuorumPendingApproval({ quorum, pending: others, submitted: [signed] });
                mockApiClient.getTransaction.mockResolvedValue(txAwaiting("txn-quorum", { pending: [entry] }));

                expect(await settleValue(pollTx("txn-quorum"))).toStrictEqual({
                    hash: undefined,
                    explorerLink: undefined,
                    transactionId: "txn-quorum",
                });
            });
        });

        describe("when a flat signer must still approve", () => {
            it("throws TransactionAwaitingApprovalError with the transaction id", async () => {
                mockApiClient.getTransaction.mockResolvedValue(txAwaiting("txn-flat", { pending: [FLAT_APPROVAL] }));

                const error = await settleError(pollTx("txn-flat"));

                expect(error).toBeInstanceOf(TransactionAwaitingApprovalError);
                expect(error.transactionId).toBe("txn-flat");
                expect(error.message).toBe(AWAITING_APPROVAL_MESSAGE);
            });
        });

        describe("when an awaiting quorum entry has members or a locator the SDK cannot read", () => {
            it("returns the transaction id without a hash, as for any quorum-only wait", async () => {
                const entry = createQuorumPendingApproval({ quorum: createQuorumApiEntry() });
                const unreadable = {
                    signer: { type: "quorum" as const, locator: "quorum:garbage" },
                    quorumApprovals: {
                        ...entry.quorumApprovals,
                        pending: [{ member: { type: "email", locator: "garbage" }, message: "0xmessage" }],
                    },
                } as unknown as PendingApproval;
                mockApiClient.getTransaction.mockResolvedValue(txAwaiting("txn-unreadable", { pending: [unreadable] }));

                expect(await settleValue(pollTx("txn-unreadable"))).toStrictEqual({
                    hash: undefined,
                    explorerLink: undefined,
                    transactionId: "txn-unreadable",
                });
            });
        });

        describe("when the transaction expired while polling", () => {
            it("throws TransactionExpiredError with the transaction id", async () => {
                mockApiClient.getTransaction
                    .mockResolvedValueOnce({ id: "txn-expired", status: "pending" } as any)
                    .mockResolvedValue(createExpiredRequest("txn-expired"));

                const error = await settleError(pollTx("txn-expired"));

                expect(error).toBeInstanceOf(TransactionExpiredError);
                expect(error.transactionId).toBe("txn-expired");
            });
        });
        describe("when the transaction was cancelled while polling", () => {
            it("throws TransactionCancelledError with the transaction id", async () => {
                mockApiClient.getTransaction
                    .mockResolvedValueOnce({ id: "txn-cancelled", status: "pending" } as any)
                    .mockResolvedValue({ id: "txn-cancelled", status: "cancelled", onChain: {} } as any);

                const error = await settleError(pollTx("txn-cancelled"));

                expect(error).toBeInstanceOf(TransactionCancelledError);
                expect(error.transactionId).toBe("txn-cancelled");
            });
        });

        describe("when only quorum members must still approve a transaction with a validUntil", () => {
            it.each([
                { given: "2026-11-24T10:00:00.000Z", exposed: "2026-11-24T10:00:00.000Z" },
                { given: Date.parse("2026-11-24T10:00:00.000Z"), exposed: "2026-11-24T10:00:00.000Z" },
            ])("returns it as an ISO string next to the transaction id ($given)", async ({ given, exposed }) => {
                const entry = createQuorumPendingApproval({ quorum: createQuorumApiEntry() });
                mockApiClient.getTransaction.mockResolvedValue({
                    ...txAwaiting("txn-window", { pending: [entry] }),
                    validUntil: given,
                });

                expect(await settleValue(pollTx("txn-window"))).toStrictEqual({
                    hash: undefined,
                    explorerLink: undefined,
                    transactionId: "txn-window",
                    validUntil: exposed,
                });
            });
        });

        describe("when the validUntil is not a date", () => {
            it("returns it as given, keeping the transaction id", async () => {
                const entry = createQuorumPendingApproval({ quorum: createQuorumApiEntry() });
                mockApiClient.getTransaction.mockResolvedValue({
                    ...txAwaiting("txn-odd", { pending: [entry] }),
                    validUntil: "soon",
                });

                expect(await settleValue(pollTx("txn-odd"))).toMatchObject({
                    transactionId: "txn-odd",
                    validUntil: "soon",
                });
            });
        });

        describe("when a landed transaction carries a validUntil", () => {
            it("returns it next to the hash", async () => {
                mockApiClient.getTransaction.mockResolvedValue({
                    ...txSuccess("txn-landed", { txId: "0xhash" }),
                    validUntil: "2026-11-24T10:00:00.000Z",
                });

                expect(await settleValue(pollTx("txn-landed"))).toStrictEqual({
                    hash: "0xhash",
                    explorerLink: "",
                    transactionId: "txn-landed",
                    validUntil: "2026-11-24T10:00:00.000Z",
                });
            });
        });
    });

    describe("waitForTransactionOutcome", () => {
        const pollOutcome = (id: string) => waitForTransactionOutcome(apiClient(), WALLET_LOCATOR, id);

        describe("when the transaction succeeds", () => {
            it("returns the success outcome with the transaction", async () => {
                mockApiClient.getTransaction.mockResolvedValue(
                    txSuccess("txn-ok", { txId: "0xhash", explorerLink: "https://explorer.example.com/tx/0xhash" })
                );

                expect(await settleValue(pollOutcome("txn-ok"))).toEqual({
                    status: "success",
                    transaction: {
                        hash: "0xhash",
                        explorerLink: "https://explorer.example.com/tx/0xhash",
                        transactionId: "txn-ok",
                    },
                });
            });
        });

        describe("when only quorum members must still approve", () => {
            it("returns the awaiting outcome with the transaction id at the first awaiting response", async () => {
                const quorum = createQuorumApiEntry({ threshold: 2, memberCount: 3 });
                const [signed, ...waiting] = quorum.members;
                const entry = createQuorumPendingApproval({ quorum, pending: waiting, submitted: [signed] });
                mockApiClient.getTransaction
                    .mockResolvedValueOnce({ id: "txn-quorum", status: "pending" } as any)
                    .mockResolvedValue(txAwaiting("txn-quorum", { pending: [entry] }));

                expect(await settleValue(pollOutcome("txn-quorum"))).toStrictEqual({
                    status: "awaiting-approval",
                    transactionId: "txn-quorum",
                });
                expect(mockApiClient.getTransaction).toHaveBeenCalledTimes(2);
            });
        });

        describe("when another party's flat entry is pending next to a quorum that still needs members", () => {
            it("returns the awaiting outcome with the transaction id", async () => {
                const quorumEntry = createQuorumPendingApproval({ quorum: createQuorumApiEntry() });
                mockApiClient.getTransaction.mockResolvedValue(
                    txAwaiting("txn-mixed", { pending: [FLAT_APPROVAL, quorumEntry] })
                );

                expect(await settleValue(pollOutcome("txn-mixed"))).toStrictEqual({
                    status: "awaiting-approval",
                    transactionId: "txn-mixed",
                });
            });
        });

        describe.each([
            {
                context: "every quorum already has its approvals",
                approvals: () => ({
                    pending: [createQuorumPendingApproval({ quorum: createQuorumApiEntry(), remaining: 0 })],
                }),
            },
            { context: "the awaiting transaction has no approvals", approvals: () => undefined },
        ])("when $context", ({ approvals }) => {
            it("throws TransactionAwaitingApprovalError with the transaction id", async () => {
                mockApiClient.getTransaction.mockResolvedValue(txAwaiting("txn-awaiting", approvals()));

                const error = await settleError(pollOutcome("txn-awaiting"));

                expect(error).toBeInstanceOf(TransactionAwaitingApprovalError);
                expect(error.transactionId).toBe("txn-awaiting");
                expect(error.message).toBe(AWAITING_APPROVAL_MESSAGE);
            });
        });

        describe("when the transaction expired", () => {
            it("throws TransactionExpiredError with the transaction id and the response as details", async () => {
                const expired = createExpiredRequest("txn-expired");
                mockApiClient.getTransaction.mockResolvedValue(expired);

                const error = await settleError(pollOutcome("txn-expired"));

                expect(error).toBeInstanceOf(TransactionExpiredError);
                expect(error.transactionId).toBe("txn-expired");
                expect(error.message).toBe(TRANSACTION_EXPIRED_API_MESSAGE);
                expect(error.details).toBe(JSON.stringify(expired));
            });
        });
    });

    describe("waitForSignatureCompletion", () => {
        const pollSig = (id: string) => waitForSignatureCompletion(apiClient(), WALLET_LOCATOR, id);

        it.each([
            {
                title: "throws SigningFailedError when signature status is failed",
                response: { id: "sig-fail", status: "failed" } as any,
                errorClass: SigningFailedError,
                message: "Signature signing failed",
            },
            {
                title: "throws SignatureNotAvailableError('Signature not available') when success response lacks outputSignature",
                response: { id: "sig-nosig", status: "success" } as any,
                errorClass: SignatureNotAvailableError,
                message: "Signature not available",
            },
        ])("$title", async ({ response, errorClass, message }) => {
            mockApiClient.getSignature.mockResolvedValue(response);
            const error = await settleError(pollSig(response.id));
            expect(error).toBeInstanceOf(errorClass);
            expect(error.message).toBe(message);
        });

        it("sleeps before each poll and polls getSignature on a fixed interval with no backoff", async () => {
            mockApiClient.getSignature
                .mockResolvedValueOnce({ id: "sig-loop", status: "pending" } as any)
                .mockResolvedValueOnce({ id: "sig-loop", status: "pending" } as any)
                .mockResolvedValue({ id: "sig-loop", status: "success", outputSignature: "0xpolledsig" } as any);
            const calls = () => mockApiClient.getSignature.mock.calls.length;
            const promise = pollSig("sig-loop");

            await vi.advanceTimersByTimeAsync(0);
            expect(calls()).toBe(0);
            await vi.advanceTimersByTimeAsync(199); // t=199
            expect(calls()).toBe(0);
            await vi.advanceTimersByTimeAsync(1); // t=200
            expect(calls()).toBe(1);

            await vi.advanceTimersByTimeAsync(199); // t=399
            expect(calls()).toBe(1);
            await vi.advanceTimersByTimeAsync(1); // t=400
            expect(calls()).toBe(2);
            await vi.advanceTimersByTimeAsync(200); // t=600
            expect(calls()).toBe(3);

            await vi.advanceTimersByTimeAsync(0);
            expect(await promise).toEqual({ signature: "0xpolledsig", signatureId: "sig-loop" });
            expect(calls()).toBe(3);
            expect(mockApiClient.getSignature).toHaveBeenCalledWith("me:evm:smart", "sig-loop");
        });

        it("times out after the default 60s when the signature stays pending", async () => {
            mockApiClient.getSignature.mockResolvedValue({ id: "sig-forever", status: "pending" } as any);
            const error = await settleError(pollSig("sig-forever"));
            expect(error).toBeInstanceOf(SignatureConfirmationTimeoutError);
            expect(error.message).toBe("Signature confirmation timeout");
        });

        it("throws SignatureNotAvailableError when getSignature returns an error during polling", async () => {
            const errorResponse = { error: { message: "signature exploded" } };
            mockApiClient.getSignature
                .mockResolvedValueOnce({ id: "sig-err", status: "pending" } as any)
                .mockResolvedValue(errorResponse as any);
            const error = await settleError(pollSig("sig-err"));
            expect(error).toBeInstanceOf(SignatureNotAvailableError);
            expect(error.message).toBe(JSON.stringify(errorResponse));
            expect(mockApiClient.getSignature).toHaveBeenCalledTimes(2);
        });

        describe("when only quorum members must still approve", () => {
            it("returns the signature id without a signature", async () => {
                const quorum = createQuorumApiEntry({ threshold: 2, memberCount: 3 });
                const [signed, ...others] = quorum.members;
                const entry = createQuorumPendingApproval({
                    quorum,
                    pending: others,
                    submitted: [signed],
                    remaining: 1,
                });
                mockApiClient.getSignature.mockResolvedValue(txAwaiting("sig-quorum", { pending: [entry] }));

                expect(await settleValue(pollSig("sig-quorum"))).toStrictEqual({
                    signature: undefined,
                    signatureId: "sig-quorum",
                });
            });
        });

        describe("when a flat signer must still approve", () => {
            it("throws SignatureNotAvailableError('Signature not available'), as before", async () => {
                mockApiClient.getSignature.mockResolvedValue(txAwaiting("sig-flat", { pending: [FLAT_APPROVAL] }));

                const error = await settleError(pollSig("sig-flat"));

                expect(error).toBeInstanceOf(SignatureNotAvailableError);
                expect(error.message).toBe("Signature not available");
            });
        });

        describe("when the signature expired while polling", () => {
            it("throws TransactionExpiredError with the signature id", async () => {
                mockApiClient.getSignature
                    .mockResolvedValueOnce({ id: "sig-expired", status: "pending" } as any)
                    .mockResolvedValue(createExpiredRequest("sig-expired"));

                const error = await settleError(pollSig("sig-expired"));

                expect(error).toBeInstanceOf(TransactionExpiredError);
                expect(error.signatureId).toBe("sig-expired");
                expect(error.transactionId).toBeUndefined();
                expect(error.message).toBe(TRANSACTION_EXPIRED_API_MESSAGE);
            });
        });
    });
});
