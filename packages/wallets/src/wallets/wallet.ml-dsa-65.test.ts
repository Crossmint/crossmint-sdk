import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GetWalletSuccessResponse } from "../api";
import type { Chain } from "../chains/chains";
import type { RecoverySignerConfigForChain } from "../signers/types";
import { InvalidRecoveryConfigError, InvalidSignerError } from "../utils/errors";
import type { Wallet } from "./wallet";
import {
    createAwaitingRequest,
    createMlDsa65ApiEntry,
    createMlDsa65TestSigner,
    createMockApiClient,
    createMockWallet,
    createMockWalletWithoutSigner,
    mlDsa65LocatorOf,
    randomMlDsa65PublicKey,
    randomStellarMessage,
    settle,
    signatureOver,
    type MockedApiClient,
} from "./__tests__/test-helpers";

const WALLET_LOCATOR = "me:stellar:smart";
const STELLAR_ONLY_ERROR = new InvalidSignerError("ML-DSA-65 signers are supported on Stellar only");
const PUBLIC_KEY_ERROR = new InvalidSignerError(
    "ML-DSA-65 signer requires its public key as base64 of 1952 bytes (standard alphabet, padded)"
);
const ON_SIGN_ERROR = new InvalidSignerError("ML-DSA-65 signer requires an onSign callback");

// The Ed25519 recovery method a wallet has before its rotation, as the API lists it: this client cannot sign with it.
const LEGACY_RECOVERY = { type: "external-wallet", address: "GLEGACYRECOVERY" };
const LEGACY_RECOVERY_LOCATOR = "external-wallet:GLEGACYRECOVERY";

const base64OfBytes = (length: number) => Buffer.alloc(length, 0xfb).toString("base64");
const INVALID_PUBLIC_KEYS: Array<[name: string, publicKey: unknown]> = [
    ["one byte short", base64OfBytes(1951)],
    ["one byte long", base64OfBytes(1953)],
    ["in base64url", base64OfBytes(1952).replace("+", "-")],
    ["missing", undefined],
];

const landedTransaction = (id: string) => ({
    id,
    status: "success",
    chainType: "stellar",
    onChain: { txHash: `hash-of-${id}`, explorerLink: `https://stellar.explorer/tx/${id}` },
});

// A Stellar wallet with these recovery methods as the API lists them, and no active signer.
function stellarWalletWith(apiClient: MockedApiClient, recoveryMethods: object[]): Promise<Wallet<"stellar">> {
    return createMockWalletWithoutSigner(
        "stellar",
        apiClient,
        recoveryMethods as Array<RecoverySignerConfigForChain<"stellar">>
    );
}

// The wallet as GET wallet returns it, which is where `signers()` and `useSigner()` read the delegated signers.
function listDelegatedSigners(apiClient: MockedApiClient, delegatedSigners: object[]): void {
    apiClient.getWallet.mockResolvedValue({
        chainType: "stellar",
        type: "smart",
        address: "GCKFBEIYTKP6RCZX6LRQW2JVAVLMGGVSNESWKN7L2YGQNI2DCOHVHJVY",
        config: { recoveryMethods: [], delegatedSigners },
        createdAt: Date.now(),
    } as unknown as GetWalletSuccessResponse);
}

// The API's answers while `signerLocator` approves `transactionId`: it waits for a signature over the returned
// message, takes the approval, then reports the transaction landed.
function awaitApprovalOf(apiClient: MockedApiClient, transactionId: string, signerLocator: string): string {
    const message = randomStellarMessage();
    const pending = [{ signer: { type: "ml-dsa-65", locator: signerLocator }, message }];
    apiClient.getTransaction
        .mockResolvedValueOnce(createAwaitingRequest(transactionId, pending, "stellar") as never)
        .mockResolvedValue(landedTransaction(transactionId) as never);
    apiClient.approveTransaction.mockResolvedValue({ id: transactionId, status: "pending" } as never);
    return message;
}

function expectNoApiRequest(apiClient: MockedApiClient): void {
    for (const [name, member] of Object.entries(apiClient)) {
        if (vi.isMockFunction(member)) {
            expect(member, `apiClient.${name}`).not.toHaveBeenCalled();
        }
    }
}

describe("Wallet with ML-DSA-65 signers", () => {
    let apiClient: MockedApiClient;

    beforeEach(() => {
        vi.useFakeTimers();
        apiClient = createMockApiClient();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe("addSigner", () => {
        it("registers the public key without the onSign callback and returns the signer the API listed", async () => {
            const wallet = await createMockWallet("stellar", apiClient);
            const signer = createMlDsa65TestSigner();
            const locator = mlDsa65LocatorOf(signer.publicKey);
            apiClient.registerSigner.mockResolvedValue({
                ...createMlDsa65ApiEntry(signer.publicKey),
                transaction: { id: "txn-add", status: "awaiting-approval" },
            } as never);
            apiClient.getTransaction.mockResolvedValue(landedTransaction("txn-add") as never);

            const { value, error } = await settle(wallet.addSigner(signer));

            expect(error).toBeUndefined();
            expect(apiClient.registerSigner).toHaveBeenCalledExactlyOnceWith(WALLET_LOCATOR, {
                signer: { type: "ml-dsa-65", publicKey: signer.publicKey },
            });
            expect(value).toEqual({ type: "ml-dsa-65", publicKey: signer.publicKey, locator, status: "success" });
            expect(signer.onSign).not.toHaveBeenCalled();
        });

        it("looks for an earlier registration under the sha256 locator of the public key", async () => {
            const wallet = await createMockWallet("stellar", apiClient);
            const signer = createMlDsa65TestSigner();
            apiClient.registerSigner.mockResolvedValue({
                ...createMlDsa65ApiEntry(signer.publicKey),
                transaction: { id: "txn-add", status: "awaiting-approval" },
            } as never);

            await wallet.addSigner(signer, { prepareOnly: true });

            expect(apiClient.getSigner).toHaveBeenCalledExactlyOnceWith(
                WALLET_LOCATOR,
                mlDsa65LocatorOf(signer.publicKey)
            );
        });

        it("returns the registration with its transaction id and signs nothing when prepareOnly is set", async () => {
            const wallet = await createMockWallet("stellar", apiClient);
            const signer = createMlDsa65TestSigner();
            apiClient.registerSigner.mockResolvedValue({
                ...createMlDsa65ApiEntry(signer.publicKey),
                transaction: { id: "txn-add", status: "awaiting-approval" },
            } as never);

            const result = await wallet.addSigner(signer, { prepareOnly: true });

            expect(result).toEqual({
                type: "ml-dsa-65",
                publicKey: signer.publicKey,
                locator: mlDsa65LocatorOf(signer.publicKey),
                status: "awaiting-approval",
                transactionId: "txn-add",
            });
            expect(apiClient.getTransaction).not.toHaveBeenCalled();
            expect(apiClient.approveTransaction).not.toHaveBeenCalled();
        });

        it("registers a public key given without an onSign callback, as another client can hold the key", async () => {
            const wallet = await createMockWallet("stellar", apiClient);
            const publicKey = randomMlDsa65PublicKey();
            apiClient.registerSigner.mockResolvedValue({
                ...createMlDsa65ApiEntry(publicKey),
                transaction: { id: "txn-add", status: "awaiting-approval" },
            } as never);

            await wallet.addSigner({ type: "ml-dsa-65", publicKey } as never, { prepareOnly: true });

            expect(apiClient.registerSigner).toHaveBeenCalledExactlyOnceWith(WALLET_LOCATOR, {
                signer: { type: "ml-dsa-65", publicKey },
            });
        });

        describe("when the wallet already lists the signer", () => {
            it("returns the listed signer and registers nothing", async () => {
                const wallet = await createMockWallet("stellar", apiClient);
                const signer = createMlDsa65TestSigner();
                apiClient.getSigner.mockResolvedValue(createMlDsa65ApiEntry(signer.publicKey) as never);

                const result = await wallet.addSigner(signer);

                expect(result).toEqual({
                    type: "ml-dsa-65",
                    publicKey: signer.publicKey,
                    locator: mlDsa65LocatorOf(signer.publicKey),
                    status: "success",
                });
                expect(apiClient.registerSigner).not.toHaveBeenCalled();
            });
        });

        describe("when an ML-DSA-65 recovery method approves it", () => {
            it("sends that recovery method as the approver and submits the signature its onSign returns", async () => {
                const admin = createMlDsa65TestSigner();
                const adminLocator = mlDsa65LocatorOf(admin.publicKey);
                const delegated = createMlDsa65TestSigner();
                const wallet = await stellarWalletWith(apiClient, [
                    LEGACY_RECOVERY,
                    createMlDsa65ApiEntry(admin.publicKey),
                ]);
                await wallet.useRecoveryMethod(admin);
                apiClient.registerSigner.mockResolvedValue({
                    ...createMlDsa65ApiEntry(delegated.publicKey),
                    transaction: { id: "txn-add", status: "awaiting-approval" },
                } as never);
                const message = awaitApprovalOf(apiClient, "txn-add", adminLocator);

                const { value, error } = await settle(wallet.addSigner(delegated));

                expect(error).toBeUndefined();
                expect(apiClient.registerSigner).toHaveBeenCalledExactlyOnceWith(WALLET_LOCATOR, {
                    signer: { type: "ml-dsa-65", publicKey: delegated.publicKey },
                    approver: adminLocator,
                });
                expect(admin.onSign).toHaveBeenCalledExactlyOnceWith(message);
                expect(delegated.onSign).not.toHaveBeenCalled();
                expect(apiClient.approveTransaction).toHaveBeenCalledExactlyOnceWith(WALLET_LOCATOR, "txn-add", {
                    approvals: [{ signature: signatureOver(message), signer: adminLocator }],
                });
                expect(value).toMatchObject({ locator: mlDsa65LocatorOf(delegated.publicKey), status: "success" });
            });
        });

        describe("when the only recovery method is an ML-DSA-65 key the API listed, without its onSign callback", () => {
            it("refuses before any request and says to call useRecoveryMethod with the callback", async () => {
                const wallet = await stellarWalletWith(apiClient, [createMlDsa65ApiEntry(randomMlDsa65PublicKey())]);

                await expect(wallet.addSigner(createMlDsa65TestSigner())).rejects.toThrow(
                    "Cannot assemble ML-DSA-65 signer: no onSign callback available."
                );
                expectNoApiRequest(apiClient);
            });
        });
    });

    describe("addRecoveryMethod", () => {
        it("registers the public key without the onSign callback and lists the caller's config", async () => {
            const wallet = await createMockWallet("stellar", apiClient);
            const admin = createMlDsa65TestSigner();
            const locator = mlDsa65LocatorOf(admin.publicKey);
            apiClient.registerRecoveryMethod.mockResolvedValue({
                recoveryMethods: createMlDsa65ApiEntry(admin.publicKey),
                tx: { id: "txn-recovery", status: "awaiting-approval", approvals: { pending: [], submitted: [] } },
            } as never);
            apiClient.getTransaction.mockResolvedValue(landedTransaction("txn-recovery") as never);

            const { value, error } = await settle(wallet.addRecoveryMethod(admin));

            expect(error).toBeUndefined();
            expect(apiClient.registerRecoveryMethod).toHaveBeenCalledExactlyOnceWith(WALLET_LOCATOR, {
                recoveryMethods: { type: "ml-dsa-65", publicKey: admin.publicKey },
                approver: "api-key",
            });
            expect(value).toEqual({ transactionId: "txn-recovery", status: "success", locator });
            expect(wallet.recoveryMethods).toHaveLength(2);
            expect(wallet.recoveryMethods[1]).toBe(admin);
            expect(admin.onSign).not.toHaveBeenCalled();
        });

        it("returns the transaction id and keeps the recovery methods as they were when prepareOnly is set", async () => {
            const wallet = await createMockWallet("stellar", apiClient);
            const admin = createMlDsa65TestSigner();
            apiClient.registerRecoveryMethod.mockResolvedValue({
                recoveryMethods: createMlDsa65ApiEntry(admin.publicKey),
                tx: { id: "txn-recovery", status: "awaiting-approval", approvals: { pending: [], submitted: [] } },
            } as never);

            const result = await wallet.addRecoveryMethod(admin, { prepareOnly: true });

            expect(result).toEqual({
                transactionId: "txn-recovery",
                status: undefined,
                locator: mlDsa65LocatorOf(admin.publicKey),
            });
            expect(wallet.recoveryMethods).toEqual([{ type: "api-key" }]);
        });
    });

    describe("useRecoveryMethod", () => {
        it("selects the recovery method with the same public key and keeps the caller's config for it", async () => {
            const admin = createMlDsa65TestSigner();
            const wallet = await stellarWalletWith(apiClient, [
                LEGACY_RECOVERY,
                createMlDsa65ApiEntry(admin.publicKey),
            ]);

            await wallet.useRecoveryMethod(admin);

            expect(wallet.recoveryMethods[0]).toEqual(LEGACY_RECOVERY);
            expect(wallet.recoveryMethods[1]).toBe(admin);
            expectNoApiRequest(apiClient);
        });

        it("picks the recovery method with its public key among several ML-DSA-65 recovery methods", async () => {
            const first = createMlDsa65TestSigner();
            const second = createMlDsa65TestSigner();
            const firstEntry = createMlDsa65ApiEntry(first.publicKey);
            const wallet = await stellarWalletWith(apiClient, [firstEntry, createMlDsa65ApiEntry(second.publicKey)]);
            apiClient.removeRecoveryMethod.mockResolvedValue({
                id: "txn-remove",
                status: "awaiting-approval",
            } as never);
            const message = awaitApprovalOf(apiClient, "txn-remove", mlDsa65LocatorOf(second.publicKey));

            await wallet.useRecoveryMethod(second);
            const { value, error } = await settle(wallet.removeRecoveryMethod(first));

            expect(error).toBeUndefined();
            expect(apiClient.removeRecoveryMethod).toHaveBeenCalledExactlyOnceWith(
                WALLET_LOCATOR,
                mlDsa65LocatorOf(first.publicKey),
                { approver: mlDsa65LocatorOf(second.publicKey) }
            );
            expect(second.onSign).toHaveBeenCalledExactlyOnceWith(message);
            expect(first.onSign).not.toHaveBeenCalled();
            expect(value).toEqual({ transactionId: "txn-remove", status: "success" });
            expect(wallet.recoveryMethods).toEqual([second]);
        });

        it("signs the removal of the legacy recovery method with the selected ML-DSA-65 key", async () => {
            const admin = createMlDsa65TestSigner();
            const adminLocator = mlDsa65LocatorOf(admin.publicKey);
            const wallet = await stellarWalletWith(apiClient, [
                LEGACY_RECOVERY,
                createMlDsa65ApiEntry(admin.publicKey),
            ]);
            apiClient.removeRecoveryMethod.mockResolvedValue({
                id: "txn-remove",
                status: "awaiting-approval",
            } as never);
            const message = awaitApprovalOf(apiClient, "txn-remove", adminLocator);

            await wallet.useRecoveryMethod(admin);
            const { value, error } = await settle(wallet.removeRecoveryMethod(LEGACY_RECOVERY as never));

            expect(error).toBeUndefined();
            expect(apiClient.removeRecoveryMethod).toHaveBeenCalledExactlyOnceWith(
                WALLET_LOCATOR,
                LEGACY_RECOVERY_LOCATOR,
                { approver: adminLocator }
            );
            expect(apiClient.approveTransaction).toHaveBeenCalledExactlyOnceWith(WALLET_LOCATOR, "txn-remove", {
                approvals: [{ signature: signatureOver(message), signer: adminLocator }],
            });
            expect(value).toEqual({ transactionId: "txn-remove", status: "success" });
            expect(wallet.recoveryMethods).toEqual([admin]);
        });

        describe("when the wallet has an ML-DSA-65 recovery method with another public key only", () => {
            it("refuses the key, names the recovery methods the wallet has, and leaves them as they were", async () => {
                const listed = createMlDsa65ApiEntry(randomMlDsa65PublicKey());
                const wallet = await stellarWalletWith(apiClient, [LEGACY_RECOVERY, listed]);
                const other = createMlDsa65TestSigner();

                await expect(wallet.useRecoveryMethod(other)).rejects.toThrow(
                    new InvalidRecoveryConfigError(
                        `Signer "${mlDsa65LocatorOf(other.publicKey)}" is not one of this wallet's recovery methods (${LEGACY_RECOVERY_LOCATOR}, ${listed.locator}).`
                    )
                );
                expect(wallet.recoveryMethods).toEqual([LEGACY_RECOVERY, listed]);
            });
        });
    });

    describe("useSigner", () => {
        it("activates the delegated signer the wallet lists for the public key, and its onSign signs approvals", async () => {
            const delegated = createMlDsa65TestSigner();
            const locator = mlDsa65LocatorOf(delegated.publicKey);
            const wallet = await stellarWalletWith(apiClient, [LEGACY_RECOVERY]);
            listDelegatedSigners(apiClient, [createMlDsa65ApiEntry(delegated.publicKey)]);
            apiClient.getSigner.mockResolvedValue(createMlDsa65ApiEntry(delegated.publicKey) as never);
            const message = awaitApprovalOf(apiClient, "txn-transfer", locator);

            await wallet.useSigner(delegated);
            const { value, error } = await settle(wallet.approve({ transactionId: "txn-transfer" }));

            expect(error).toBeUndefined();
            expect(wallet.signer?.type).toBe("ml-dsa-65");
            expect(wallet.signer?.locator()).toBe(locator);
            expect(wallet.signer?.status).toBe("success");
            expect(delegated.onSign).toHaveBeenCalledExactlyOnceWith(message);
            expect(apiClient.approveTransaction).toHaveBeenCalledExactlyOnceWith(WALLET_LOCATOR, "txn-transfer", {
                approvals: [{ signature: signatureOver(message), signer: locator }],
            });
            expect(value).toMatchObject({ transactionId: "txn-transfer", hash: "hash-of-txn-transfer" });
        });

        it("activates a recovery method with the same public key as the admin signer, with no signer lookup", async () => {
            const admin = createMlDsa65TestSigner();
            const wallet = await stellarWalletWith(apiClient, [createMlDsa65ApiEntry(admin.publicKey)]);

            await wallet.useSigner(admin);

            expect(wallet.signer?.locator()).toBe(mlDsa65LocatorOf(admin.publicKey));
            expect(wallet.signer?.status).toBe("active");
            expect(wallet.recoveryMethods).toEqual([admin]);
            expectNoApiRequest(apiClient);
        });

        describe("when the wallet has an ML-DSA-65 recovery method and a delegated ML-DSA-65 signer", () => {
            it("activates the delegated key as a delegated signer and keeps the recovery method's own config", async () => {
                const admin = createMlDsa65TestSigner();
                const delegated = createMlDsa65TestSigner();
                const delegatedLocator = mlDsa65LocatorOf(delegated.publicKey);
                const wallet = await stellarWalletWith(apiClient, [admin]);
                listDelegatedSigners(apiClient, [createMlDsa65ApiEntry(delegated.publicKey)]);
                apiClient.getSigner.mockResolvedValue(createMlDsa65ApiEntry(delegated.publicKey) as never);
                const message = awaitApprovalOf(apiClient, "txn-transfer", delegatedLocator);

                await wallet.useSigner(delegated);
                const { error } = await settle(wallet.approve({ transactionId: "txn-transfer" }));

                expect(error).toBeUndefined();
                expect(wallet.signer?.locator()).toBe(delegatedLocator);
                expect(wallet.recoveryMethods).toEqual([admin]);
                expect(wallet.recoveryMethods[0]).toBe(admin);
                expect(delegated.onSign).toHaveBeenCalledExactlyOnceWith(message);
                expect(admin.onSign).not.toHaveBeenCalled();
            });
        });

        describe("when the wallet lists no signer and no recovery method for the public key", () => {
            it("refuses the key and names its locator", async () => {
                const wallet = await stellarWalletWith(apiClient, [LEGACY_RECOVERY]);
                listDelegatedSigners(apiClient, [createMlDsa65ApiEntry(randomMlDsa65PublicKey())]);
                const unknown = createMlDsa65TestSigner();

                await expect(wallet.useSigner(unknown)).rejects.toThrow(
                    `Signer "${mlDsa65LocatorOf(unknown.publicKey)}" is not registered in this wallet.`
                );
                expect(wallet.signer).toBeUndefined();
            });
        });
    });

    describe("signers", () => {
        it("lists an ML-DSA-65 signer with its public key, its locator and its status", async () => {
            const wallet = await stellarWalletWith(apiClient, [LEGACY_RECOVERY]);
            const landed = createMlDsa65ApiEntry(randomMlDsa65PublicKey());
            const pending = createMlDsa65ApiEntry(randomMlDsa65PublicKey());
            listDelegatedSigners(apiClient, [
                landed,
                { ...pending, transaction: { id: "txn-add", status: "awaiting-approval" } },
            ]);

            const signers = await wallet.signers();

            expect(signers).toEqual([
                { ...landed, status: "success" },
                { ...pending, status: "awaiting-approval" },
            ]);
        });

        it.each([
            ["its public key", { type: "ml-dsa-65", locator: mlDsa65LocatorOf(randomMlDsa65PublicKey()) }],
            ["its locator", { type: "ml-dsa-65", publicKey: randomMlDsa65PublicKey() }],
        ])("refuses an ML-DSA-65 signer the API listed without %s", async (_field, entry) => {
            const wallet = await stellarWalletWith(apiClient, [LEGACY_RECOVERY]);
            listDelegatedSigners(apiClient, [entry]);

            await expect(wallet.signers()).rejects.toThrow(
                new InvalidSignerError("The API returned an ML-DSA-65 signer without its public key or its locator")
            );
        });
    });

    describe.each<[name: string, call: (wallet: Wallet<Chain>, signer: object) => Promise<unknown>]>([
        ["addSigner", (wallet, signer) => wallet.addSigner(signer as never)],
        ["addRecoveryMethod", (wallet, signer) => wallet.addRecoveryMethod(signer as never)],
        ["useSigner", (wallet, signer) => wallet.useSigner(signer as never)],
        ["useRecoveryMethod", (wallet, signer) => wallet.useRecoveryMethod(signer as never)],
    ])("%s", (_name, call) => {
        it.each<Chain>(["base-sepolia", "solana"])(
            "refuses an ML-DSA-65 signer on %s before any request",
            async (chain) => {
                const wallet = await createMockWallet<Chain>(chain, apiClient);

                await expect(call(wallet, createMlDsa65TestSigner())).rejects.toThrow(STELLAR_ONLY_ERROR);
                expectNoApiRequest(apiClient);
            }
        );

        it.each(INVALID_PUBLIC_KEYS)("refuses a public key %s before any request", async (_case, publicKey) => {
            const wallet = await createMockWallet<Chain>("stellar", apiClient);

            await expect(call(wallet, { ...createMlDsa65TestSigner(), publicKey })).rejects.toThrow(PUBLIC_KEY_ERROR);
            expectNoApiRequest(apiClient);
        });
    });

    describe.each<[name: string, call: (wallet: Wallet<"stellar">, signer: object) => Promise<unknown>]>([
        ["useSigner", (wallet, signer) => wallet.useSigner(signer as never)],
        ["useRecoveryMethod", (wallet, signer) => wallet.useRecoveryMethod(signer as never)],
    ])("%s", (_name, call) => {
        it("refuses a public key given without an onSign callback, as the key has to sign", async () => {
            const wallet = await createMockWallet("stellar", apiClient);

            await expect(call(wallet, { type: "ml-dsa-65", publicKey: randomMlDsa65PublicKey() })).rejects.toThrow(
                ON_SIGN_ERROR
            );
            expectNoApiRequest(apiClient);
        });
    });
});
