import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Wallet } from "./wallet";
import { WalletFactory } from "./wallet-factory";
import type { ApiClient, GetBalanceSuccessResponse, SendResponse, GetWalletSuccessResponse } from "../api";
import type { ApiSourcedServerSignerConfig, SignerAdapter, SignerConfigForChain } from "../signers/types";
import { AuthRejectedError, OtpValidationError } from "../signers/types";
import { ApiClientError } from "@crossmint/common-sdk-base";
import {
    CollateralFundsInTransitError,
    InvalidAddressError,
    InvalidRecoveryConfigError,
    InvalidSignerError,
    InvalidTransferAmountError,
    TransactionNotCreatedError,
    TransactionNotAvailableError,
    WalletNotAvailableError,
    WalletTypeNotSupportedError,
    SignatureNotAvailableError,
    JWTExpiredError,
    RecoveryMethodRequiredError,
    SignerRequiredError,
    SignerLimitExceededError,
} from "../utils/errors";
import {
    createMockWallet,
    createMockApiClient,
    createMockSigner,
    type MockedApiClient,
} from "./__tests__/test-helpers";
import { walletsLogger } from "../logger";

import { createDeviceSigner } from "@/utils/device-signers";

vi.mock("@/signers/server", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/signers/server")>();
    return {
        ...actual,
        deriveServerSignerDetails: vi.fn().mockReturnValue({
            derivedKeyBytes: new Uint8Array(32),
            derivedAddress: "0xDerivedServerAddress",
        }),
        deriveServerSignerCandidates: vi.fn().mockReturnValue({
            primary: { derivedKeyBytes: new Uint8Array(32), derivedAddress: "0xDerivedServerAddress" },
            legacy: { derivedKeyBytes: new Uint8Array(32).fill(1), derivedAddress: "0xLegacyServerAddress" },
        }),
        assembleServerSigner: vi.fn().mockReturnValue({
            type: "server",
            locator: () => "server:0xDerivedServerAddress",
            address: () => "0xDerivedServerAddress",
            status: undefined,
            signMessage: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
            signTransaction: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
        }),
    };
});

vi.mock("@/utils/device-signers", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/utils/device-signers")>();
    return {
        ...actual,
        createDeviceSigner: vi.fn().mockResolvedValue({
            type: "device",
            publicKey: { x: "0x01", y: "0x02" },
            locator: "device:mockNewKey",
            name: "Test Device",
        }),
    };
});

describe("Wallet - balances()", () => {
    let mockApiClient: MockedApiClient;
    let wallet: Wallet<"base-sepolia">;

    beforeEach(async () => {
        vi.clearAllMocks();
        mockApiClient = createMockApiClient();
        wallet = await createMockWallet("base-sepolia", mockApiClient);
    });

    describe("success cases", () => {
        it("returns balances for EVM chain with native token and USDC", async () => {
            const mockBalanceResponse: GetBalanceSuccessResponse = [
                {
                    symbol: "eth",
                    name: "Ethereum",
                    amount: "1.5",
                    rawAmount: "1500000000000000000",
                    decimals: 18,
                    chains: {
                        "base-sepolia": {
                            locator: "base-sepolia:eth",
                            amount: "1.5",
                            rawAmount: "1500000000000000000",
                        },
                    },
                },
                {
                    symbol: "usdc",
                    name: "USD Coin",
                    amount: "100.0",
                    rawAmount: "100000000",
                    decimals: 6,
                    chains: {
                        "base-sepolia": {
                            locator: "base-sepolia:usdc",
                            amount: "100.0",
                            rawAmount: "100000000",
                            contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
                        },
                    },
                },
            ];

            mockApiClient.getBalance.mockResolvedValue(mockBalanceResponse);

            const balances = await wallet.balances();

            expect(balances.nativeToken).toBeDefined();
            expect(balances.nativeToken.symbol).toBe("eth");
            expect(balances.nativeToken.amount).toBe("1.5");
            expect(balances.usdc).toBeDefined();
            expect(balances.usdc.symbol).toBe("usdc");
            expect(balances.usdc.amount).toBe("100.0");
            expect(mockApiClient.getBalance).toHaveBeenCalledWith(wallet.address, {
                chains: ["base-sepolia"],
                tokens: ["eth", "usdc"],
            });
        });

        it("returns balances for Solana chain", async () => {
            const solanaWallet = await createMockWallet("solana", mockApiClient);
            const mockBalanceResponse: GetBalanceSuccessResponse = [
                {
                    symbol: "sol",
                    name: "Solana",
                    amount: "10.5",
                    rawAmount: "10500000000",
                    decimals: 9,
                    chains: {
                        solana: {
                            locator: "solana:sol",
                            amount: "10.5",
                            rawAmount: "10500000000",
                        },
                    },
                },
                {
                    symbol: "usdc",
                    name: "USD Coin",
                    amount: "50.0",
                    rawAmount: "50000000",
                    decimals: 6,
                    chains: {
                        solana: {
                            locator: "solana:usdc",
                            amount: "50.0",
                            rawAmount: "50000000",
                            mintHash: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
                        },
                    },
                },
            ];

            mockApiClient.getBalance.mockResolvedValue(mockBalanceResponse);

            const balances = await solanaWallet.balances();

            expect(balances.nativeToken.symbol).toBe("sol");
            expect(balances.nativeToken.amount).toBe("10.5");
            expect(mockApiClient.getBalance).toHaveBeenCalledWith(solanaWallet.address, {
                chains: ["solana"],
                tokens: ["sol", "usdc"],
            });
        });

        it("returns balances for Stellar chain", async () => {
            const stellarWallet = await createMockWallet("stellar", mockApiClient);
            const mockBalanceResponse: GetBalanceSuccessResponse = [
                {
                    symbol: "xlm",
                    name: "Stellar Lumens",
                    amount: "100.0",
                    rawAmount: "1000000000",
                    decimals: 7,
                    chains: {
                        stellar: {
                            locator: "stellar:xlm",
                            amount: "100.0",
                            rawAmount: "1000000000",
                        },
                    },
                },
                {
                    symbol: "usdc",
                    name: "USD Coin",
                    amount: "25.0",
                    rawAmount: "25000000",
                    decimals: 6,
                    chains: {
                        stellar: {
                            locator: "stellar:usdc",
                            amount: "25.0",
                            rawAmount: "25000000",
                            contractId: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
                        },
                    },
                },
            ];

            mockApiClient.getBalance.mockResolvedValue(mockBalanceResponse);

            const balances = await stellarWallet.balances();

            expect(balances.nativeToken.symbol).toBe("xlm");
            expect(balances.nativeToken.amount).toBe("100.0");
            expect(mockApiClient.getBalance).toHaveBeenCalledWith(stellarWallet.address, {
                chains: ["stellar"],
                tokens: ["xlm", "usdc"],
            });
        });

        it("includes custom tokens when provided", async () => {
            const mockBalanceResponse: GetBalanceSuccessResponse = [
                {
                    symbol: "eth",
                    name: "Ethereum",
                    amount: "1.0",
                    rawAmount: "1000000000000000000",
                    decimals: 18,
                    chains: {
                        "base-sepolia": {
                            locator: "base-sepolia:eth",
                            amount: "1.0",
                            rawAmount: "1000000000000000000",
                        },
                    },
                },
                {
                    symbol: "usdc",
                    name: "USD Coin",
                    amount: "100.0",
                    rawAmount: "100000000",
                    decimals: 6,
                    chains: {
                        "base-sepolia": {
                            locator: "base-sepolia:usdc",
                            amount: "100.0",
                            rawAmount: "100000000",
                            contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
                        },
                    },
                },
                {
                    symbol: "dai",
                    name: "Dai Stablecoin",
                    amount: "50.0",
                    rawAmount: "50000000000000000000",
                    decimals: 18,
                    chains: {
                        "base-sepolia": {
                            locator: "base-sepolia:dai",
                            amount: "50.0",
                            rawAmount: "50000000000000000000",
                            contractAddress: "0x6B175474E89094C44Da98b954EedeAC495271d0F",
                        },
                    },
                },
            ];

            mockApiClient.getBalance.mockResolvedValue(mockBalanceResponse);

            const balances = await wallet.balances(["dai"]);

            expect(balances.tokens).toHaveLength(1);
            expect(balances.tokens[0].symbol).toBe("dai");
            expect(mockApiClient.getBalance).toHaveBeenCalledWith(wallet.address, {
                chains: ["base-sepolia"],
                tokens: ["eth", "usdc", "dai"],
            });
        });

        it("handles missing native token by returning zero balance", async () => {
            const mockBalanceResponse: GetBalanceSuccessResponse = [
                {
                    symbol: "usdc",
                    name: "USD Coin",
                    amount: "100.0",
                    rawAmount: "100000000",
                    decimals: 6,
                    chains: {
                        "base-sepolia": {
                            locator: "base-sepolia:usdc",
                            amount: "100.0",
                            rawAmount: "100000000",
                            contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
                        },
                    },
                },
            ];

            mockApiClient.getBalance.mockResolvedValue(mockBalanceResponse);

            const balances = await wallet.balances();

            expect(balances.nativeToken.amount).toBe("0");
            expect(balances.usdc.amount).toBe("100.0");
        });
    });

    describe("error cases", () => {
        it("throws error when API returns error response", async () => {
            const errorResponse = {
                error: {
                    message: "Failed to fetch balance",
                    code: "BALANCE_ERROR",
                },
            };

            mockApiClient.getBalance.mockResolvedValue(errorResponse as unknown as GetBalanceSuccessResponse);

            await expect(wallet.balances()).rejects.toThrow("Failed to get balances for wallet");
        });

        it("throws error when API call fails", async () => {
            mockApiClient.getBalance.mockRejectedValue(new Error("Network error"));

            await expect(wallet.balances()).rejects.toThrow("Network error");
        });
    });
});

describe("Wallet - nfts()", () => {
    let mockApiClient: MockedApiClient & { getNfts: ReturnType<typeof vi.fn> };

    beforeEach(() => {
        vi.clearAllMocks();
        mockApiClient = Object.assign(createMockApiClient(), { getNfts: vi.fn() });
    });

    it("resolves the chain for the environment before fetching (polygon -> polygon-amoy in staging)", async () => {
        const wallet = await createMockWallet("polygon", mockApiClient);
        mockApiClient.getNfts.mockResolvedValue([]);

        await wallet.nfts({ perPage: 10, page: 1 });

        expect(mockApiClient.getNfts).toHaveBeenCalledWith(
            expect.objectContaining({ chain: "polygon-amoy", perPage: 10, page: 1 })
        );
    });

    it("throws when the API returns an error response", async () => {
        const wallet = await createMockWallet("base-sepolia", mockApiClient);
        mockApiClient.getNfts.mockResolvedValue({ error: true, message: "Failed to fetch nfts" });

        await expect(wallet.nfts({ perPage: 10, page: 1 })).rejects.toThrow("Failed to get nfts");
    });
});

describe("Wallet - transaction()", () => {
    let mockApiClient: MockedApiClient;
    let wallet: Wallet<"base-sepolia">;

    beforeEach(async () => {
        vi.clearAllMocks();
        mockApiClient = createMockApiClient();
        wallet = await createMockWallet("base-sepolia", mockApiClient);
    });

    it("serializes response.message (not response.error) in the thrown error", async () => {
        mockApiClient.getTransaction.mockResolvedValue({
            error: { internal: "opaque-error-object" },
            message: "Transaction not found",
        } as any);

        await expect(wallet.transaction("txn-missing")).rejects.toThrow("Transaction not found");
        await expect(wallet.transaction("txn-missing")).rejects.not.toThrow("opaque-error-object");
    });
});

describe("Wallet - cancel()", () => {
    let mockApiClient: MockedApiClient;
    let wallet: Wallet<"base-sepolia">;

    beforeEach(async () => {
        vi.clearAllMocks();
        mockApiClient = createMockApiClient();
        wallet = await createMockWallet("base-sepolia", mockApiClient);
    });

    it("cancels a transaction via the API client and returns the updated transaction", async () => {
        const cancelledTx = { id: "txn-123", status: "cancelled" } as any;
        mockApiClient.cancelTransaction.mockResolvedValue(cancelledTx);

        const result = await wallet.cancel("txn-123");

        expect(result).toBe(cancelledTx);
        expect(mockApiClient.cancelTransaction).toHaveBeenCalledWith(wallet.walletLocator, "txn-123");
    });

    it("throws when the API returns an error response", async () => {
        mockApiClient.cancelTransaction.mockResolvedValue({
            error: true,
            message: "Transaction 'txn-123' is no longer awaiting approval",
        } as any);

        await expect(wallet.cancel("txn-123")).rejects.toThrow(
            "Failed to cancel transaction: \"Transaction 'txn-123' is no longer awaiting approval\""
        );
    });
});

describe("Wallet - send()", () => {
    let mockApiClient: MockedApiClient;
    let wallet: Wallet<"base-sepolia">;

    beforeEach(async () => {
        vi.clearAllMocks();
        vi.useFakeTimers();
        walletsLogger.debug = vi.fn();
        mockApiClient = createMockApiClient();
        wallet = await createMockWallet("base-sepolia", mockApiClient, "api-key");
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe("success cases", () => {
        it("throws the typed collateral error when the API answers a 503 with a collateral code", async () => {
            const body = {
                error: true,
                code: "COLLATERAL_FUNDS_IN_TRANSIT",
                message: "Could not pull the shortfall from the card's collateral yet",
            };
            mockApiClient.send.mockRejectedValue(
                new ApiClientError(
                    "API request failed: 503 Service Unavailable",
                    503,
                    "Service Unavailable",
                    JSON.stringify(body)
                )
            );

            const sendPromise = wallet.send("0x1111111111111111111111111111111111111111", "usdc", "10.0");

            await expect(sendPromise).rejects.toBeInstanceOf(CollateralFundsInTransitError);
            await expect(sendPromise).rejects.toMatchObject({
                apiErrorCode: "COLLATERAL_FUNDS_IN_TRANSIT",
                retryable: true,
                message: `Failed to send token: ${JSON.stringify(body)}`,
            });
        });

        it("rethrows a 5xx without a wallets API code untouched", async () => {
            const transportError = new ApiClientError(
                "API request failed: 502 Bad Gateway",
                502,
                "Bad Gateway",
                "<html>"
            );
            mockApiClient.send.mockRejectedValue(transportError);

            await expect(wallet.send("0x1111111111111111111111111111111111111111", "usdc", "10.0")).rejects.toBe(
                transportError
            );
        });
        it("sends tokens successfully and return transaction by default", async () => {
            const mockSendResponse = {
                id: "txn-123",
            } as unknown as SendResponse;

            const mockTransactionResponse = {
                id: "txn-123",
                status: "success",
                onChain: {
                    txId: "0xabcdef123456",
                    explorerLink: "https://explorer.example.com/tx/0xabcdef123456",
                },
            };

            mockApiClient.send.mockResolvedValue(mockSendResponse);
            mockApiClient.getTransaction.mockResolvedValue(mockTransactionResponse as any);

            const sendPromise = wallet.send("0x1111111111111111111111111111111111111111", "usdc", "10.0");
            await vi.runAllTimersAsync();
            const result = await sendPromise;

            expect(result.hash).toBe("0xabcdef123456");
            expect(result.transactionId).toBe("txn-123");
            expect(mockApiClient.send).toHaveBeenCalledWith(
                "me:evm:smart",
                "base-sepolia:usdc",
                expect.objectContaining({
                    recipient: "0x1111111111111111111111111111111111111111",
                    amount: "10.0",
                })
            );
        });

        it("returns prepared transaction with prepareOnly", async () => {
            const mockSendResponse = {
                id: "txn-123",
            } as unknown as SendResponse;

            mockApiClient.send.mockResolvedValue(mockSendResponse);

            const result = await wallet.send("0x1111111111111111111111111111111111111111", "usdc", "10.0", {
                prepareOnly: true,
            });

            expect(result.hash).toBeUndefined();
            expect(result.transactionId).toBe("txn-123");
            expect(mockApiClient.getTransaction).not.toHaveBeenCalled();
        });

        it("handles user locator as recipient", async () => {
            const mockSendResponse = {
                id: "txn-456",
            } as unknown as SendResponse;

            const mockTransactionResponse = {
                id: "txn-456",
                status: "success",
                onChain: {
                    txId: "0x789abc",
                    explorerLink: "https://explorer.example.com/tx/0x789abc",
                },
            };

            mockApiClient.send.mockResolvedValue(mockSendResponse);
            mockApiClient.getTransaction.mockResolvedValue(mockTransactionResponse as any);

            const sendPromise = wallet.send({ email: "user@example.com" }, "usdc", "5.0");
            await vi.runAllTimersAsync();
            const result = await sendPromise;

            expect(result.hash).toBe("0x789abc");
            expect(mockApiClient.send).toHaveBeenCalledWith(
                "me:evm:smart",
                "base-sepolia:usdc",
                expect.objectContaining({
                    recipient: "email:user@example.com",
                    amount: "5.0",
                })
            );
        });
    });

    describe("error cases", () => {
        it("throws TransactionNotCreatedError when API returns error", async () => {
            const errorResponse = {
                error: {
                    reason: "unknown",
                    message: "Insufficient balance",
                },
                message: "Insufficient balance",
            };

            mockApiClient.send.mockResolvedValue(errorResponse as unknown as SendResponse);

            await expect(wallet.send("0x1111111111111111111111111111111111111111", "usdc", "10.0")).rejects.toThrow(
                TransactionNotCreatedError
            );
        });

        it("includes the API error object in the thrown error", async () => {
            const errorResponse = {
                message: "Transaction reverted during execution",
                error: {
                    reason: "execution_reverted",
                    message: "Transaction reverted during execution",
                    revert: {
                        type: "contract_call",
                        reason: "ERC20: transfer amount exceeds balance",
                        simulationLink: "https://simulation.example.com/abc",
                    },
                },
            };

            mockApiClient.send.mockResolvedValue(errorResponse as unknown as SendResponse);

            await expect(wallet.send("0x1111111111111111111111111111111111111111", "usdc", "10.0")).rejects.toThrow(
                /simulation\.example\.com\/abc/
            );
        });

        it("throws InvalidAddressError for invalid recipient address", async () => {
            await expect(wallet.send("not-a-valid-address", "usdc", "10.0")).rejects.toThrow(InvalidAddressError);
            expect(mockApiClient.send).not.toHaveBeenCalled();
        });

        it("throws InvalidAddressError for short hex address", async () => {
            await expect(wallet.send("0xrecipient123", "usdc", "10.0")).rejects.toThrow(InvalidAddressError);
            expect(mockApiClient.send).not.toHaveBeenCalled();
        });

        it("throws error when transaction approval fails", async () => {
            const mockSendResponse = {
                id: "txn-123",
            } as unknown as SendResponse;

            mockApiClient.send.mockResolvedValue(mockSendResponse);
            mockApiClient.getTransaction.mockResolvedValue({
                id: "txn-123",
                status: "failed",
                error: "Transaction failed",
            } as any);

            await expect(wallet.send("0x1111111111111111111111111111111111111111", "usdc", "10.0")).rejects.toThrow();
        });

        it("throws InvalidTransferAmountError when amount is zero", async () => {
            await expect(wallet.send("0x1111111111111111111111111111111111111111", "usdc", "0")).rejects.toThrow(
                InvalidTransferAmountError
            );
            expect(mockApiClient.send).not.toHaveBeenCalled();
        });

        it("throws InvalidTransferAmountError when amount is negative", async () => {
            await expect(wallet.send("0x1111111111111111111111111111111111111111", "usdc", "-5.0")).rejects.toThrow(
                InvalidTransferAmountError
            );
            expect(mockApiClient.send).not.toHaveBeenCalled();
        });

        it("throws InvalidTransferAmountError when amount is not a valid number", async () => {
            await expect(wallet.send("0x1111111111111111111111111111111111111111", "usdc", "abc")).rejects.toThrow(
                InvalidTransferAmountError
            );
            expect(mockApiClient.send).not.toHaveBeenCalled();
        });

        it("throws InvalidTransferAmountError when amount is 0.0", async () => {
            await expect(wallet.send("0x1111111111111111111111111111111111111111", "usdc", "0.0")).rejects.toThrow(
                InvalidTransferAmountError
            );
            expect(mockApiClient.send).not.toHaveBeenCalled();
        });

        it("does not remap chain when amount is invalid (validates before resolving chain)", async () => {
            const polygonWallet = await createMockWallet("polygon", mockApiClient, "api-key");
            expect(polygonWallet.chain).toBe("polygon");

            await expect(
                polygonWallet.send("0x1111111111111111111111111111111111111111", "usdc", "-5")
            ).rejects.toThrow(InvalidTransferAmountError);

            expect(mockApiClient.send).not.toHaveBeenCalled();
            expect(polygonWallet.chain).toBe("polygon");
        });

        it("does not remap chain when the recipient address is invalid (validates before resolving chain)", async () => {
            const polygonWallet = await createMockWallet("polygon", mockApiClient, "api-key");
            expect(polygonWallet.chain).toBe("polygon");

            await expect(polygonWallet.send("not-a-valid-address", "usdc", "10.0")).rejects.toThrow(
                InvalidAddressError
            );

            expect(mockApiClient.send).not.toHaveBeenCalled();
            expect(polygonWallet.chain).toBe("polygon");
        });
    });

    describe("chain resolution", () => {
        it("remaps a staging mainnet chain to its testnet equivalent on a valid send", async () => {
            const polygonWallet = await createMockWallet("polygon", mockApiClient, "api-key");
            expect(polygonWallet.chain).toBe("polygon");

            mockApiClient.send.mockResolvedValue({ id: "txn-123" } as unknown as SendResponse);

            const sendPromise = polygonWallet.send("0x1111111111111111111111111111111111111111", "usdc", "10.0", {
                prepareOnly: true,
            });
            await vi.runAllTimersAsync();
            await sendPromise;

            expect(polygonWallet.chain).toBe("polygon-amoy");
            expect(mockApiClient.send).toHaveBeenCalledWith(
                "me:evm:smart",
                "polygon-amoy:usdc",
                expect.objectContaining({ amount: "10.0" })
            );
        });
    });
});

describe("Wallet - approve()", () => {
    let mockApiClient: MockedApiClient;
    let wallet: Wallet<"base-sepolia">;

    beforeEach(async () => {
        vi.clearAllMocks();
        vi.useFakeTimers();
        mockApiClient = createMockApiClient();
        wallet = await createMockWallet("base-sepolia", mockApiClient, "api-key");
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe("transaction approval", () => {
        it("approves transaction successfully", async () => {
            const mockTransactionResponse = {
                id: "txn-123",
                status: "success",
                onChain: {
                    txId: "0xabcdef",
                    explorerLink: "https://explorer.example.com/tx/0xabcdef",
                },
            };

            mockApiClient.getTransaction.mockResolvedValue(mockTransactionResponse as any);

            const approvePromise = wallet.approve({ transactionId: "txn-123" });
            await vi.runAllTimersAsync();
            const result = await approvePromise;

            expect(result.hash).toBe("0xabcdef");
            expect(result.transactionId).toBe("txn-123");
            expect(mockApiClient.getTransaction).toHaveBeenCalledWith("me:evm:smart", "txn-123");
        });

        it("throws error when transaction not found", async () => {
            const errorResponse = {
                error: {
                    message: "Transaction not found",
                },
            };

            mockApiClient.getTransaction.mockResolvedValue(errorResponse as any);

            await expect(wallet.approve({ transactionId: "txn-123" })).rejects.toThrow(TransactionNotAvailableError);
        });

        it("surfaces the JWT expiry instead of a generic transaction error", async () => {
            const expiredAt = "2026-07-07T21:28:41.000Z";
            const errorResponse = {
                error: true,
                message: `JWT provided expired at timestamp ${expiredAt}`,
                code: "ERROR_JWT_EXPIRED",
                expiredAt,
            };

            mockApiClient.getTransaction.mockResolvedValue(errorResponse as any);

            const approvePromise = wallet.approve({ transactionId: "txn-123" });
            await expect(approvePromise).rejects.toBeInstanceOf(JWTExpiredError);
            await expect(approvePromise).rejects.toMatchObject({
                code: "not-authorized.jwt-expired",
                expiredAt,
            });
        });
    });

    describe("signature approval", () => {
        it("approves signature successfully", async () => {
            const mockSignatureResponse = {
                id: "sig-123",
                status: "success",
                outputSignature: "0xsigned",
            };

            mockApiClient.getSignature.mockResolvedValue(mockSignatureResponse as any);

            const approvePromise = wallet.approve({ signatureId: "sig-123" });
            await vi.runAllTimersAsync();
            const result = await approvePromise;

            expect(result.signature).toBe("0xsigned");
            expect(result.signatureId).toBe("sig-123");
        });

        it("throws error when signature not found", async () => {
            const errorResponse = {
                error: {
                    message: "Signature not found",
                },
            };

            mockApiClient.getSignature.mockResolvedValue(errorResponse as any);

            await expect(wallet.approve({ signatureId: "sig-123" })).rejects.toThrow(SignatureNotAvailableError);
        });
    });

    describe("error cases", () => {
        it("throws error when neither transactionId nor signatureId is provided", async () => {
            await expect(wallet.approve({} as any)).rejects.toThrow(
                "Either transactionId or signatureId must be provided"
            );
        });
    });

    describe("empty pending approvals", () => {
        let externalWallet: Wallet<"base-sepolia">;

        beforeEach(async () => {
            externalWallet = await createMockWallet("base-sepolia", mockApiClient, "external-wallet");
        });

        it("should not submit an approval when transaction.approvals.pending is empty", async () => {
            const mockTransactionResponse = {
                id: "txn-empty",
                status: "success",
                approvals: { pending: [], submitted: [{ signer: "external-wallet:0x123" }] },
                onChain: {
                    txId: "0xabcdef",
                    explorerLink: "https://explorer.example.com/tx/0xabcdef",
                },
            };

            mockApiClient.getTransaction.mockResolvedValue(mockTransactionResponse as any);

            const approvePromise = externalWallet.approve({ transactionId: "txn-empty" });
            await vi.runAllTimersAsync();
            const result = await approvePromise;

            expect(result.hash).toBe("0xabcdef");
            expect(result.transactionId).toBe("txn-empty");
            expect(mockApiClient.approveTransaction).not.toHaveBeenCalled();
        });

        it("should not submit an approval when signature.approvals.pending is empty", async () => {
            const mockSignatureResponse = {
                id: "sig-empty",
                status: "success",
                outputSignature: "0xsigned",
                approvals: { pending: [], submitted: [{ signer: "external-wallet:0x123" }] },
            };

            mockApiClient.getSignature.mockResolvedValue(mockSignatureResponse as any);

            const approvePromise = externalWallet.approve({ signatureId: "sig-empty" });
            await vi.runAllTimersAsync();
            const result = await approvePromise;

            expect(result.signature).toBe("0xsigned");
            expect(result.signatureId).toBe("sig-empty");
            expect(mockApiClient.approveSignature).not.toHaveBeenCalled();
        });
    });

    describe("device signer fallback", () => {
        let fallbackWallet: Wallet<"base-sepolia">;
        let mockStorage: ReturnType<typeof createMockDeviceKeyStorage>;

        function createMockDeviceKeyStorage() {
            return {
                generateKey: vi.fn().mockResolvedValue("mockPublicKeyBase64"),
                getKey: vi.fn().mockResolvedValue(null),
                hasKey: vi.fn().mockResolvedValue(false),
                mapAddressToKey: vi.fn().mockResolvedValue(undefined),
                deleteKey: vi.fn().mockResolvedValue(undefined),
                signMessage: vi.fn().mockResolvedValue({ r: "0x1", s: "0x2" }),
                getDeviceName: vi.fn().mockReturnValue("Test Device"),
                apiKey: "test-api-key",
            };
        }

        beforeEach(async () => {
            mockStorage = createMockDeviceKeyStorage();

            fallbackWallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );

            vi.spyOn(fallbackWallet, "signers").mockResolvedValue([
                {
                    type: "external-wallet",
                    address: "0x123",
                    locator: "external-wallet:0x123",
                    status: "success",
                } as any,
            ]);

            await fallbackWallet.useSigner(createMockSigner("external-wallet", "base-sepolia"));
        });

        it("resolves a locally-held device signer missing from the assembled signers array (signature)", async () => {
            mockApiClient.getSignature.mockResolvedValue({
                id: "sig-1",
                status: "pending",
                approvals: {
                    pending: [{ signer: { locator: "device:localkey456" }, message: "message-to-sign" }],
                    submitted: [],
                },
            } as any);
            mockApiClient.approveSignature.mockResolvedValue({
                id: "sig-1",
                status: "success",
                outputSignature: "0xsigned",
            } as any);
            mockStorage.hasKey.mockResolvedValue(true);

            const approvePromise = fallbackWallet.approve({ signatureId: "sig-1" });
            await vi.runAllTimersAsync();
            const result = await approvePromise;

            expect(result.signature).toBe("0xsigned");
            expect(mockStorage.hasKey).toHaveBeenCalledWith("localkey456");
            expect(mockApiClient.approveSignature).toHaveBeenCalled();
        });

        it("resolves a locally-held device signer missing from the assembled signers array (transaction)", async () => {
            mockApiClient.getTransaction.mockResolvedValue({
                id: "txn-1",
                status: "success",
                chainType: "evm",
                approvals: {
                    pending: [{ signer: { locator: "device:localkey456" }, message: "message-to-sign" }],
                    submitted: [],
                },
                onChain: {
                    txId: "0xabcdef",
                    explorerLink: "https://explorer.example.com/tx/0xabcdef",
                },
            } as any);
            mockApiClient.approveTransaction.mockResolvedValue({ id: "txn-1", status: "success" } as any);
            mockStorage.hasKey.mockResolvedValue(true);

            const approvePromise = fallbackWallet.approve({ transactionId: "txn-1" });
            await vi.runAllTimersAsync();
            const result = await approvePromise;

            expect(result.hash).toBe("0xabcdef");
            expect(mockStorage.hasKey).toHaveBeenCalledWith("localkey456");
            expect(mockApiClient.approveTransaction).toHaveBeenCalled();
        });

        it("throws InvalidSignerError when the local device key store does not have the required key", async () => {
            mockApiClient.getSignature.mockResolvedValue({
                id: "sig-2",
                status: "pending",
                approvals: {
                    pending: [{ signer: { locator: "device:missingkey" }, message: "message-to-sign" }],
                    submitted: [],
                },
            } as any);
            mockStorage.hasKey.mockResolvedValue(false);

            await expect(fallbackWallet.approve({ signatureId: "sig-2" })).rejects.toThrow(InvalidSignerError);
            expect(mockStorage.hasKey).toHaveBeenCalledWith("missingkey");
            expect(mockApiClient.approveSignature).not.toHaveBeenCalled();
        });

        it("logs a warning instead of silently swallowing when hasKey itself throws", async () => {
            mockApiClient.getSignature.mockResolvedValue({
                id: "sig-3",
                status: "pending",
                approvals: {
                    pending: [{ signer: { locator: "device:brokenkey" }, message: "message-to-sign" }],
                    submitted: [],
                },
            } as any);
            mockStorage.hasKey.mockRejectedValue(new Error("keystore access failed"));

            await expect(fallbackWallet.approve({ signatureId: "sig-3" })).rejects.toThrow(InvalidSignerError);
            expect(walletsLogger.warn).toHaveBeenCalledWith(
                "wallet.deviceRecovery.tryResolveLocallyAvailableSigner.failed",
                expect.objectContaining({ signerLocator: "device:brokenkey" })
            );
        });
    });
});

describe("Wallet - addSigner()", () => {
    let mockApiClient: MockedApiClient;
    let evmWallet: Wallet<"base-sepolia">;
    let solanaWallet: Wallet<"solana">;

    beforeEach(async () => {
        vi.clearAllMocks();
        vi.useFakeTimers();
        mockApiClient = createMockApiClient();
        evmWallet = await createMockWallet("base-sepolia", mockApiClient, "api-key");
        solanaWallet = await createMockWallet("solana", mockApiClient, "api-key");
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe("EVM chains", () => {
        it("adds signer successfully for EVM", async () => {
            const mockRegisterResponse = {
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": {
                        id: "sig-123",
                        status: "success",
                    },
                },
            };

            mockApiClient.registerSigner.mockResolvedValue(mockRegisterResponse as any);

            const result = await evmWallet.addSigner({ type: "external-wallet", address: "0x456" });

            expect(mockApiClient.registerSigner).toHaveBeenCalledWith(
                "me:evm:smart",
                expect.objectContaining({
                    signer: "external-wallet:0x456",
                    chain: "base-sepolia",
                    deployImmediately: true,
                })
            );
            expect(result.type).toBe("external-wallet");
            expect(result.locator).toBe("external-wallet:0x456");
            expect(result.status).toBe("success");
        });

        it("passes deployImmediately: false when explicitly set", async () => {
            const mockRegisterResponse = {
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": {
                        id: "sig-123",
                        status: "success",
                    },
                },
            };

            mockApiClient.registerSigner.mockResolvedValue(mockRegisterResponse as any);

            await evmWallet.addSigner(
                { type: "external-wallet", address: "0x456" },
                { prepareOnly: false, deployImmediately: false }
            );

            expect(mockApiClient.registerSigner).toHaveBeenCalledWith(
                "me:evm:smart",
                expect.objectContaining({
                    signer: "external-wallet:0x456",
                    chain: "base-sepolia",
                    deployImmediately: false,
                })
            );
        });

        it("approves transaction when deployImmediately response has onChain field", async () => {
            const mockRegisterResponse = {
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": {
                        id: "tx-789",
                        status: "awaiting-approval",
                        onChain: { userOperation: "0xabc", userOperationHash: "0xdef" },
                        chainType: "evm",
                        walletType: "smart",
                    },
                },
            };

            const mockTransactionResponse = {
                id: "tx-789",
                status: "success",
                onChain: {
                    txId: "0xhash",
                    explorerLink: "https://basescan.org/tx/0xhash",
                },
            };

            mockApiClient.registerSigner.mockResolvedValue(mockRegisterResponse as any);
            mockApiClient.getTransaction.mockResolvedValue(mockTransactionResponse as any);

            const addPromise = evmWallet.addSigner({ type: "external-wallet", address: "0x456" });
            await vi.runAllTimersAsync();
            const result = await addPromise;

            expect(result.type).toBe("external-wallet");
            expect(result.status).toBe("success");
        });

        it("returns transactionId with prepareOnly for deployImmediately flow", async () => {
            const mockRegisterResponse = {
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": {
                        id: "tx-789",
                        status: "awaiting-approval",
                        onChain: { userOperation: "0xabc", userOperationHash: "0xdef" },
                        chainType: "evm",
                        walletType: "smart",
                    },
                },
            };

            mockApiClient.registerSigner.mockResolvedValue(mockRegisterResponse as any);

            const result = await evmWallet.addSigner(
                { type: "external-wallet", address: "0x456" },
                { prepareOnly: true }
            );

            expect(result.transactionId).toBe("tx-789");
            expect(result.type).toBe("external-wallet");
            expect(result.status).toBe("awaiting-approval");
        });

        it("returns signatureId with prepareOnly", async () => {
            const mockRegisterResponse = {
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": {
                        id: "sig-123",
                        status: "awaiting-approval",
                    },
                },
            };

            mockApiClient.registerSigner.mockResolvedValue(mockRegisterResponse as any);

            const result = await evmWallet.addSigner(
                { type: "external-wallet", address: "0x456" },
                { prepareOnly: true }
            );

            expect(result.signatureId).toBe("sig-123");
            expect(result.type).toBe("external-wallet");
            expect(result.status).toBe("awaiting-approval");
        });

        it("approves signature when status is awaiting-approval by default", async () => {
            const mockRegisterResponse = {
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": {
                        id: "sig-123",
                        status: "awaiting-approval",
                    },
                },
            };

            const mockSignatureResponse = {
                id: "sig-123",
                status: "success",
                outputSignature: "0xsigned",
            };

            mockApiClient.registerSigner.mockResolvedValue(mockRegisterResponse as any);
            mockApiClient.getSignature.mockResolvedValue(mockSignatureResponse as any);

            const addPromise = evmWallet.addSigner({ type: "external-wallet", address: "0x456" });
            await vi.runAllTimersAsync();
            await addPromise;

            expect(mockApiClient.registerSigner).toHaveBeenCalled();
        });
    });

    describe("Solana chains", () => {
        it("adds signer successfully for Solana", async () => {
            const mockRegisterResponse = {
                type: "external-wallet",
                address: "ABC123",
                locator: "external-wallet:ABC123",
                transaction: {
                    id: "txn-123",
                    status: "pending",
                },
            };

            const mockTransactionResponse = {
                id: "txn-123",
                status: "success",
                onChain: {
                    txId: "sol-tx-hash",
                    explorerLink: "https://explorer.solana.com/tx/sol-tx-hash",
                },
            };

            mockApiClient.registerSigner.mockResolvedValue(mockRegisterResponse as any);
            mockApiClient.getTransaction.mockResolvedValue(mockTransactionResponse as any);

            const addPromise = solanaWallet.addSigner({ type: "external-wallet", address: "ABC123" });
            await vi.runAllTimersAsync();
            const result = await addPromise;

            expect(mockApiClient.registerSigner).toHaveBeenCalledWith(
                "me:solana:smart",
                expect.objectContaining({
                    signer: "external-wallet:ABC123",
                    chain: undefined,
                })
            );
            expect(result.type).toBe("external-wallet");
            expect(result.status).toBe("success");
        });

        it("returns transactionId with prepareOnly", async () => {
            const mockRegisterResponse = {
                type: "external-wallet",
                address: "ABC123",
                locator: "external-wallet:ABC123",
                transaction: {
                    id: "txn-123",
                    status: "pending",
                },
            };

            mockApiClient.registerSigner.mockResolvedValue(mockRegisterResponse as any);

            const result = await solanaWallet.addSigner(
                { type: "external-wallet", address: "ABC123" },
                { prepareOnly: true }
            );

            expect(result.transactionId).toBe("txn-123");
            expect(result.type).toBe("external-wallet");
        });
    });

    describe("passkey signers", () => {
        it("passes full passkey config including publicKey to API", async () => {
            const mockRegisterResponse = {
                type: "passkey",
                locator: "passkey:pk-123",
                chains: {
                    "base-sepolia": {
                        id: "sig-456",
                        status: "success",
                    },
                },
            };

            mockApiClient.registerSigner.mockResolvedValue(mockRegisterResponse as any);

            const passkeyConfig = {
                type: "passkey" as const,
                id: "pk-123",
                name: "My Passkey",
                publicKey: { x: "abc", y: "def" },
            };

            await evmWallet.addSigner(passkeyConfig);

            expect(mockApiClient.registerSigner).toHaveBeenCalledWith(
                "me:evm:smart",
                expect.objectContaining({
                    signer: expect.objectContaining({
                        type: "passkey",
                        id: "pk-123",
                        name: "My Passkey",
                        publicKey: { x: "abc", y: "def" },
                    }),
                    chain: "base-sepolia",
                })
            );
        });

        it("creates the passkey when the config has no credential id, and registers the new credential", async () => {
            const stellarWallet = await createMockWallet("stellar", mockApiClient, "api-key");
            mockApiClient.registerSigner.mockResolvedValue({
                type: "passkey",
                locator: "passkey:new-cred",
                transaction: { id: "txn-passkey", status: "pending" },
            } as any);
            const onCreatePasskey = vi.fn().mockResolvedValue({ id: "new-cred", publicKey: { x: "11", y: "22" } });

            const result = await stellarWallet.addSigner(
                { type: "passkey", name: "Face ID", onCreatePasskey },
                { prepareOnly: true }
            );

            expect(onCreatePasskey).toHaveBeenCalledWith("Face ID");
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
            expect(mockApiClient.registerSigner).toHaveBeenCalledWith(
                expect.any(String),
                expect.objectContaining({
                    signer: { type: "passkey", id: "new-cred", name: "Face ID", publicKey: { x: "11", y: "22" } },
                })
            );
            expect(result).toMatchObject({ locator: "passkey:new-cred", transactionId: "txn-passkey" });
        });

        it("registers nothing when the user cancels the passkey prompt", async () => {
            const stellarWallet = await createMockWallet("stellar", mockApiClient, "api-key");
            const onCreatePasskey = vi.fn().mockRejectedValue(new Error("The user cancelled the passkey prompt"));

            await expect(stellarWallet.addSigner({ type: "passkey", onCreatePasskey })).rejects.toThrow(
                "The user cancelled the passkey prompt"
            );
            expect(mockApiClient.registerSigner).not.toHaveBeenCalled();
        });
    });

    describe("error cases", () => {
        it("throws error when API returns error", async () => {
            const errorResponse = {
                error: {
                    message: "Failed to register signer",
                },
            };

            mockApiClient.registerSigner.mockResolvedValue(errorResponse as any);

            await expect(evmWallet.addSigner({ type: "external-wallet", address: "0x456" })).rejects.toThrow(
                "Failed to register signer"
            );
        });

        it("throws SignerLimitExceededError when the wallet is at its signer limit", async () => {
            mockApiClient.registerSigner.mockResolvedValue({
                error: true,
                message: "A wallet supports at most 16 combined admin and delegated signers, got 17.",
                code: "SIGNER_LIMIT_EXCEEDED",
            } as any);

            const addSigner = evmWallet.addSigner({ type: "external-wallet", address: "0x456" });

            await expect(addSigner).rejects.toBeInstanceOf(SignerLimitExceededError);
            await expect(addSigner).rejects.toBeInstanceOf(InvalidSignerError);
        });

        it("throws error when Solana response missing transaction", async () => {
            const mockRegisterResponse = {
                type: "external-wallet",
                address: "ABC123",
                locator: "external-wallet:ABC123",
                chains: {},
            };

            mockApiClient.registerSigner.mockResolvedValue(mockRegisterResponse as any);

            await expect(solanaWallet.addSigner({ type: "external-wallet", address: "ABC123" })).rejects.toThrow(
                "Expected transaction in response for Solana/Stellar chain"
            );
        });

        it("rejects with RecoveryMethodRequiredError when several recovery methods exist and none is selected", async () => {
            mockApiClient = createMockApiClient();
            mockApiClient.getWallet.mockResolvedValue({
                chainType: "evm",
                type: "smart",
                address: "0x1234567890123456789012345678901234567890",
                config: {
                    recoveryMethods: [{ type: "external-wallet", address: "0xPrimary" }, { type: "api-key" }],
                    delegatedSigners: [],
                },
                createdAt: Date.now(),
            } as unknown as GetWalletSuccessResponse);
            const walletFactory = new WalletFactory(mockApiClient as unknown as ApiClient);
            const wallet = await walletFactory.getWallet({ chain: "base-sepolia" });

            const attempt = wallet.addSigner({ type: "external-wallet", address: "0x456" });

            await expect(attempt).rejects.toBeInstanceOf(RecoveryMethodRequiredError);
            await expect(attempt).rejects.toBeInstanceOf(SignerRequiredError);
            await expect(attempt).rejects.toThrow("external-wallet:0xPrimary");
            expect(mockApiClient.registerSigner).not.toHaveBeenCalled();
        });

        it("throws error when EVM response missing chains", async () => {
            const mockRegisterResponse = {
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                transaction: { id: "txn-123" },
            };

            mockApiClient.registerSigner.mockResolvedValue(mockRegisterResponse as any);

            await expect(evmWallet.addSigner({ type: "external-wallet", address: "0x456" })).rejects.toThrow(
                "Expected chains in response for EVM chain"
            );
        });
    });

    describe("retry / idempotency", () => {
        it("resumes pending EVM signature instead of re-registering", async () => {
            // First call: getSigner returns a pending signer with awaiting-approval signature
            mockApiClient.getSigner.mockResolvedValueOnce({
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": { id: "sig-pending", status: "awaiting-approval" },
                },
            } as any);

            const mockSignatureResponse = {
                id: "sig-pending",
                status: "success",
                outputSignature: "0xsigned",
            };
            mockApiClient.getSignature.mockResolvedValue(mockSignatureResponse as any);

            const addPromise = evmWallet.addSigner({ type: "external-wallet", address: "0x456" });
            await vi.runAllTimersAsync();
            const result = await addPromise;

            // Should NOT have called registerSigner — resumed the pending operation instead
            expect(mockApiClient.registerSigner).not.toHaveBeenCalled();
            expect(result.status).toBe("success");
            expect(result.type).toBe("external-wallet");
        });

        it("resumes pending Solana transaction instead of re-registering", async () => {
            // getSigner returns a pending signer with a pending transaction
            mockApiClient.getSigner.mockResolvedValueOnce({
                type: "external-wallet",
                address: "ABC123",
                locator: "external-wallet:ABC123",
                transaction: { id: "txn-pending", status: "pending" },
            } as any);

            const mockTransactionResponse = {
                id: "txn-pending",
                status: "success",
                onChain: {
                    txId: "sol-tx-hash",
                    explorerLink: "https://explorer.solana.com/tx/sol-tx-hash",
                },
            };
            mockApiClient.getTransaction.mockResolvedValue(mockTransactionResponse as any);

            const addPromise = solanaWallet.addSigner({ type: "external-wallet", address: "ABC123" });
            await vi.runAllTimersAsync();
            const result = await addPromise;

            expect(mockApiClient.registerSigner).not.toHaveBeenCalled();
            expect(result.status).toBe("success");
        });

        it("returns early without registering when signer is already approved", async () => {
            mockApiClient.getSigner.mockResolvedValueOnce({
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": { id: "sig-done", status: "success" },
                },
            } as any);

            const result = await evmWallet.addSigner({ type: "external-wallet", address: "0x456" });

            expect(mockApiClient.registerSigner).not.toHaveBeenCalled();
            expect(result.status).toBe("success");
        });

        it("is idempotent — calling addSigner twice yields the same result", async () => {
            // First addSigner call: signer not found → fresh registration
            mockApiClient.getSigner.mockResolvedValueOnce({ error: { message: "not found" } } as any);
            mockApiClient.registerSigner.mockResolvedValueOnce({
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": { id: "sig-123", status: "success" },
                },
            } as any);

            const result1 = await evmWallet.addSigner({ type: "external-wallet", address: "0x456" });

            // Second addSigner call: signer already approved → early return
            mockApiClient.getSigner.mockResolvedValueOnce({
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": { id: "sig-123", status: "success" },
                },
            } as any);

            const result2 = await evmWallet.addSigner({ type: "external-wallet", address: "0x456" });

            expect(mockApiClient.registerSigner).toHaveBeenCalledTimes(1);
            expect(result1.status).toBe("success");
            expect(result2.status).toBe("success");
            expect(result1.type).toBe(result2.type);
        });

        it("returns prepareOnly result when resuming a pending operation", async () => {
            mockApiClient.getSigner.mockResolvedValueOnce({
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": { id: "sig-pending", status: "awaiting-approval" },
                },
            } as any);

            const result = await evmWallet.addSigner(
                { type: "external-wallet", address: "0x456" },
                { prepareOnly: true }
            );

            expect(mockApiClient.registerSigner).not.toHaveBeenCalled();
            expect(result.signatureId).toBe("sig-pending");
        });

        it("throws and does not re-register when scopes are passed while resuming a pending registration", async () => {
            mockApiClient.getSigner.mockResolvedValueOnce({
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": { id: "sig-pending", status: "awaiting-approval" },
                },
            } as any);

            await expect(
                evmWallet.addSigner(
                    { type: "external-wallet", address: "0x456" },
                    { scopes: [{ type: "transfer", tokenLocator: "base-sepolia:usdc" }] }
                )
            ).rejects.toThrow("Cannot apply scopes when resuming a pending signer registration");

            expect(mockApiClient.registerSigner).not.toHaveBeenCalled();
        });

        it("warns but does not throw when scopes are passed for an already-approved signer", async () => {
            mockApiClient.getSigner.mockResolvedValueOnce({
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": { id: "sig-done", status: "success" },
                },
            } as any);

            const result = await evmWallet.addSigner(
                { type: "external-wallet", address: "0x456" },
                { scopes: [{ type: "transfer", tokenLocator: "base-sepolia:usdc" }] }
            );

            expect(result.status).toBe("success");
            expect(mockApiClient.registerSigner).not.toHaveBeenCalled();
            expect(walletsLogger.warn).toHaveBeenCalledWith(
                "wallet.addSigner.scopesIgnored",
                expect.objectContaining({ reason: "signer already approved" })
            );
        });

        it("falls through to fresh registration when signer is in failed state", async () => {
            // getSigner returns a signer with failed status and no pending op
            mockApiClient.getSigner.mockResolvedValueOnce({
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": { id: "sig-old", status: "failed" },
                },
            } as any);

            mockApiClient.registerSigner.mockResolvedValue({
                type: "external-wallet",
                address: "0x456",
                locator: "external-wallet:0x456",
                chains: {
                    "base-sepolia": { id: "sig-new", status: "success" },
                },
            } as any);

            const result = await evmWallet.addSigner({ type: "external-wallet", address: "0x456" });

            expect(mockApiClient.registerSigner).toHaveBeenCalled();
            expect(result.status).toBe("success");
        });
    });
});

describe("Wallet - removeSigner()", () => {
    let mockApiClient: MockedApiClient;
    let evmWallet: Wallet<"base-sepolia">;
    let solanaWallet: Wallet<"solana">;

    beforeEach(async () => {
        vi.clearAllMocks();
        mockApiClient = createMockApiClient();
        evmWallet = await createMockWallet("base-sepolia", mockApiClient);
        solanaWallet = await createMockWallet("solana", mockApiClient);
    });

    describe("success cases", () => {
        it("removes signer for EVM chain", async () => {
            const mockRemoveResponse = {
                id: "txn-123",
                status: "pending",
                approvals: { pending: [], submitted: [] },
            };

            const mockGetTransactionResponse = {
                id: "txn-123",
                status: "success",
                onChain: {
                    txId: "0xhash-123",
                    explorerLink: "https://sepolia.basescan.org/tx/0xhash-123",
                },
            };

            mockApiClient.removeSigner.mockResolvedValue(mockRemoveResponse as any);
            mockApiClient.getTransaction.mockResolvedValue(mockGetTransactionResponse as any);

            const result = await evmWallet.removeSigner({ type: "external-wallet", address: "0x456" });

            expect(mockApiClient.removeSigner).toHaveBeenCalledWith(expect.any(String), "external-wallet:0x456", {
                chain: "base-sepolia",
            });
            expect(result.transactionId).toBe("txn-123");
            expect(result.status).toBe("success");
        });

        it("removes signer with prepareOnly for EVM", async () => {
            const mockRemoveResponse = {
                id: "txn-123",
                status: "awaiting-approval",
                approvals: { pending: [], submitted: [] },
            };

            mockApiClient.removeSigner.mockResolvedValue(mockRemoveResponse as any);

            const result = await evmWallet.removeSigner(
                { type: "external-wallet", address: "0x456" },
                {
                    prepareOnly: true,
                }
            );

            expect(result.transactionId).toBe("txn-123");
            expect(result.status).toBeUndefined();
            expect(mockApiClient.approveSignature).not.toHaveBeenCalled();
        });

        it("removes signer for Solana chain with transaction", async () => {
            const mockRemoveResponse = {
                id: "txn-123",
                status: "pending",
                approvals: { pending: [], submitted: [] },
            };

            mockApiClient.removeSigner.mockResolvedValue(mockRemoveResponse as any);
            mockApiClient.getTransaction.mockResolvedValue({
                id: "txn-123",
                status: "success",
                onChain: { txId: "hash-123", explorerLink: "https://explorer.com/tx/hash-123" },
            } as any);

            const result = await solanaWallet.removeSigner({ type: "external-wallet", address: "ABC123" });

            expect(mockApiClient.removeSigner).toHaveBeenCalledWith(expect.any(String), "external-wallet:ABC123", {
                chain: undefined,
            });
            expect(result.transactionId).toBe("txn-123");
            expect(result.status).toBe("success");
        });

        it("removes signer with prepareOnly for Solana", async () => {
            const mockRemoveResponse = {
                id: "txn-123",
                status: "awaiting-approval",
                approvals: { pending: [], submitted: [] },
            };

            mockApiClient.removeSigner.mockResolvedValue(mockRemoveResponse as any);

            const result = await solanaWallet.removeSigner(
                { type: "external-wallet", address: "ABC123" },
                {
                    prepareOnly: true,
                }
            );

            expect(result.transactionId).toBe("txn-123");
            expect(result.status).toBeUndefined();
            expect(mockApiClient.getTransaction).not.toHaveBeenCalled();
        });
    });

    describe("error cases", () => {
        it("throws error on API failure", async () => {
            mockApiClient.removeSigner.mockResolvedValue({
                error: true,
                message: "Failed to remove signer",
            } as any);

            await expect(evmWallet.removeSigner({ type: "external-wallet", address: "0x456" })).rejects.toThrow(
                "Failed to remove signer"
            );
        });

        it("throws when removeSigner response omits transaction id", async () => {
            mockApiClient.removeSigner.mockResolvedValue({
                status: "pending",
                approvals: { pending: [], submitted: [] },
            } as any);
            mockApiClient.getTransaction.mockResolvedValue({ error: true, message: "not found" } as any);

            await expect(solanaWallet.removeSigner({ type: "external-wallet", address: "ABC123" })).rejects.toThrow(
                TransactionNotAvailableError
            );
        });
    });
});

describe("Wallet - addRecoveryMethod() / removeRecoveryMethod()", () => {
    let mockApiClient: MockedApiClient;
    let evmWallet: Wallet<"base-sepolia">;
    let solanaWallet: Wallet<"solana">;
    let stellarWallet: Wallet<"stellar">;

    const pendingTransaction = {
        id: "txn-recovery",
        status: "awaiting-approval",
        approvals: { pending: [], submitted: [] },
    };
    const successfulTransaction = {
        id: "txn-recovery",
        status: "success",
        onChain: { txId: "hash-recovery", explorerLink: "https://explorer.com/tx/hash-recovery" },
    };

    beforeEach(async () => {
        vi.clearAllMocks();
        mockApiClient = createMockApiClient();
        evmWallet = await createMockWallet("base-sepolia", mockApiClient);
        solanaWallet = await createMockWallet("solana", mockApiClient);
        stellarWallet = await createMockWallet("stellar", mockApiClient);
        mockApiClient.registerRecoveryMethod.mockResolvedValue({
            recoveryMethods: {
                type: "external-wallet",
                address: "NewRecovery555",
                locator: "external-wallet:NewRecovery555",
            },
            tx: pendingTransaction,
        } as any);
        mockApiClient.removeRecoveryMethod.mockResolvedValue(pendingTransaction as any);
        mockApiClient.getTransaction.mockResolvedValue(successfulTransaction as any);
    });

    describe("addRecoveryMethod", () => {
        it("registers the recovery method on Solana with the active recovery method as approver and approves the transaction", async () => {
            const result = await solanaWallet.addRecoveryMethod({ type: "external-wallet", address: "NewRecovery555" });

            expect(mockApiClient.registerRecoveryMethod).toHaveBeenCalledWith(expect.any(String), {
                recoveryMethods: "external-wallet:NewRecovery555",
                approver: "api-key",
            });
            expect(mockApiClient.getTransaction).toHaveBeenCalled();
            expect(result).toEqual({
                transactionId: "txn-recovery",
                status: "success",
                locator: "external-wallet:NewRecovery555",
            });
            expect(solanaWallet.recoveryMethods).toEqual([
                { type: "api-key" },
                { type: "external-wallet", address: "NewRecovery555" },
            ]);
        });

        it("registers the recovery method on Stellar", async () => {
            const result = await stellarWallet.addRecoveryMethod({ type: "external-wallet", address: "GNEWRECOVERY" });

            expect(mockApiClient.registerRecoveryMethod).toHaveBeenCalledWith(expect.any(String), {
                recoveryMethods: "external-wallet:GNEWRECOVERY",
                approver: "api-key",
            });
            expect(result.status).toBe("success");
        });

        it("returns the pending transaction without approving when prepareOnly is set", async () => {
            const result = await solanaWallet.addRecoveryMethod(
                { type: "external-wallet", address: "NewRecovery555" },
                { prepareOnly: true }
            );

            expect(result).toEqual({
                transactionId: "txn-recovery",
                status: undefined,
                locator: "external-wallet:NewRecovery555",
            });
            expect(mockApiClient.approveTransaction).not.toHaveBeenCalled();
            expect(mockApiClient.getTransaction).not.toHaveBeenCalled();
            expect(solanaWallet.recoveryMethods).toEqual([{ type: "api-key" }]);
        });

        it("registers the recovery method on EVM with the wallet's chain and reads the transaction id from tx", async () => {
            mockApiClient.registerRecoveryMethod.mockResolvedValueOnce({
                recoveryMethods: { type: "external-wallet", address: "0x456", locator: "external-wallet:0x456" },
                tx: pendingTransaction,
            } as any);

            const result = await evmWallet.addRecoveryMethod({ type: "external-wallet", address: "0x456" });

            expect(mockApiClient.registerRecoveryMethod).toHaveBeenCalledWith(expect.any(String), {
                recoveryMethods: "external-wallet:0x456",
                approver: "api-key",
                chain: "base-sepolia",
            });
            expect(result).toEqual({
                transactionId: "txn-recovery",
                status: "success",
                locator: "external-wallet:0x456",
            });
            expect(evmWallet.recoveryMethods).toEqual([
                { type: "api-key" },
                { type: "external-wallet", address: "0x456" },
            ]);
        });

        it("creates a passkey recovery method that has no credential id, and keeps it with its id", async () => {
            const onCreatePasskey = vi.fn().mockResolvedValue({ id: "recovery-cred", publicKey: { x: "11", y: "22" } });

            await evmWallet.addRecoveryMethod({ type: "passkey", name: "Recovery passkey", onCreatePasskey });

            const passkey = {
                type: "passkey",
                id: "recovery-cred",
                name: "Recovery passkey",
                publicKey: { x: "11", y: "22" },
            };
            expect(mockApiClient.registerRecoveryMethod).toHaveBeenCalledWith(expect.any(String), {
                recoveryMethods: passkey,
                approver: "api-key",
                chain: "base-sepolia",
            });
            expect(evmWallet.recoveryMethods[1]).toMatchObject(passkey);
        });

        it("registers nothing and keeps the recovery methods when the user cancels the passkey prompt", async () => {
            const before = [...evmWallet.recoveryMethods];
            const onCreatePasskey = vi.fn().mockRejectedValue(new Error("The user cancelled the passkey prompt"));

            await expect(evmWallet.addRecoveryMethod({ type: "passkey", onCreatePasskey })).rejects.toThrow(
                "The user cancelled the passkey prompt"
            );
            expect(mockApiClient.registerRecoveryMethod).not.toHaveBeenCalled();
            expect(evmWallet.recoveryMethods).toEqual(before);
        });

        it("throws on API failure", async () => {
            mockApiClient.registerRecoveryMethod.mockResolvedValue({
                error: true,
                message: "Recovery method already exists",
            } as any);

            await expect(
                solanaWallet.addRecoveryMethod({ type: "external-wallet", address: "NewRecovery555" })
            ).rejects.toThrow("Failed to add recovery method");
        });
    });

    describe("removeRecoveryMethod", () => {
        it("removes the recovery method on Solana with the active recovery method as approver and approves the transaction", async () => {
            const result = await solanaWallet.removeRecoveryMethod({
                type: "external-wallet",
                address: "OldRecovery666",
            });

            expect(mockApiClient.removeRecoveryMethod).toHaveBeenCalledWith(
                expect.any(String),
                "external-wallet:OldRecovery666",
                { approver: "api-key" }
            );
            expect(result).toEqual({ transactionId: "txn-recovery", status: "success" });
        });

        it("removes the recovery method on Stellar", async () => {
            const result = await stellarWallet.removeRecoveryMethod({
                type: "external-wallet",
                address: "GOLDRECOVERY",
            });

            expect(mockApiClient.removeRecoveryMethod).toHaveBeenCalledWith(
                expect.any(String),
                "external-wallet:GOLDRECOVERY",
                { approver: "api-key" }
            );
            expect(result.status).toBe("success");
        });

        it("returns the pending transaction without approving when prepareOnly is set", async () => {
            const result = await solanaWallet.removeRecoveryMethod(
                { type: "external-wallet", address: "OldRecovery666" },
                { prepareOnly: true }
            );

            expect(result).toEqual({ transactionId: "txn-recovery", status: undefined });
            expect(mockApiClient.getTransaction).not.toHaveBeenCalled();
        });

        it("removes the recovery method on EVM with the wallet's chain", async () => {
            const result = await evmWallet.removeRecoveryMethod({ type: "external-wallet", address: "0x456" });

            expect(mockApiClient.removeRecoveryMethod).toHaveBeenCalledWith(
                expect.any(String),
                "external-wallet:0x456",
                { approver: "api-key", chain: "base-sepolia" }
            );
            expect(result).toEqual({ transactionId: "txn-recovery", status: "success" });
        });

        it("throws on API failure", async () => {
            mockApiClient.removeRecoveryMethod.mockResolvedValue({
                error: true,
                message: "Cannot remove the last recovery method",
            } as any);

            await expect(
                solanaWallet.removeRecoveryMethod({ type: "external-wallet", address: "OldRecovery666" })
            ).rejects.toThrow("Cannot remove the last recovery method");
        });
    });
});

describe("Wallet - signers()", () => {
    let mockApiClient: MockedApiClient;
    let wallet: Wallet<"base-sepolia">;

    beforeEach(async () => {
        vi.clearAllMocks();
        mockApiClient = createMockApiClient();
        wallet = await createMockWallet("base-sepolia", mockApiClient);
        vi.mocked(wallet.signers).mockRestore();
    });

    describe("success cases", () => {
        function evmWalletWith(delegatedSigners: unknown[]): GetWalletSuccessResponse {
            return {
                chainType: "evm",
                type: "smart",
                address: wallet.address,
                config: {
                    adminSigner: { type: "api-key", address: "0xadmin", locator: "api-key:admin" },
                    delegatedSigners,
                },
                createdAt: Date.now(),
            } as GetWalletSuccessResponse;
        }

        function externalWallet(n: number, chains: Record<string, { status: string; id?: string }>) {
            return {
                type: "external-wallet",
                address: `0xsigner${n}`,
                locator: `external-wallet:0xsigner${n}`,
                chains,
            };
        }

        it("returns each signer with its status on this chain, from the wallet request alone", async () => {
            mockApiClient.getWallet.mockResolvedValue(
                evmWalletWith([
                    externalWallet(1, { "base-sepolia": { status: "success" } }),
                    externalWallet(2, { "base-sepolia": { status: "awaiting-approval", id: "sig-456" } }),
                ])
            );

            const signers = await wallet.signers();

            expect(signers.map((s) => [s.locator, s.status])).toEqual([
                ["external-wallet:0xsigner1", "success"],
                ["external-wallet:0xsigner2", "awaiting-approval"],
            ]);
            expect(mockApiClient.getWallet).toHaveBeenCalledTimes(1);
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
        });

        it("filters out signers without approval for current chain", async () => {
            mockApiClient.getWallet.mockResolvedValue(
                evmWalletWith([
                    externalWallet(1, { "base-sepolia": { status: "success" } }),
                    externalWallet(2, { ethereum: { status: "success" } }),
                ])
            );

            const signers = await wallet.signers();

            expect(signers.map((s) => s.locator)).toEqual(["external-wallet:0xsigner1"]);
        });

        it("returns empty array when no signers", async () => {
            mockApiClient.getWallet.mockResolvedValue(evmWalletWith([]));

            const signers = await wallet.signers();

            expect(signers).toHaveLength(0);
        });

        it("returns signer status for Solana from the signer's transaction", async () => {
            const solanaWallet = await createMockWallet("solana", mockApiClient);
            vi.mocked(solanaWallet.signers).mockRestore();

            mockApiClient.getWallet.mockResolvedValue({
                chainType: "solana",
                type: "smart",
                address: solanaWallet.address,
                config: {
                    adminSigner: { type: "api-key", address: "solana-admin", locator: "api-key:admin" },
                    delegatedSigners: [
                        {
                            type: "device",
                            locator: "device:solana-device",
                            publicKey: { x: "1", y: "2" },
                            transaction: {
                                chainType: "solana",
                                id: "tx-123",
                                status: "pending",
                                onChain: { transaction: "serialized-tx" },
                            },
                        },
                    ],
                },
                createdAt: Date.now(),
            } as GetWalletSuccessResponse);

            const signers = await solanaWallet.signers();

            expect(signers.map((s) => [s.locator, s.status])).toEqual([["device:solana-device", "pending"]]);
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
        });
    });

    describe("error cases", () => {
        it("throws error when wallet not found", async () => {
            const errorResponse = {
                error: {
                    message: "Wallet not found",
                },
            };

            mockApiClient.getWallet.mockResolvedValue(errorResponse as any);

            await expect(wallet.signers()).rejects.toThrow(WalletNotAvailableError);
        });

        it("throws error when wallet type is not smart", async () => {
            const mockWalletResponse: GetWalletSuccessResponse = {
                chainType: "evm",
                type: "mpc",
                address: wallet.address,
                config: {
                    adminSigner: {
                        type: "api-key",
                        address: "0xadmin",
                        locator: "api-key:admin",
                    },
                },
                createdAt: Date.now(),
            } as GetWalletSuccessResponse;

            mockApiClient.getWallet.mockResolvedValue(mockWalletResponse);

            await expect(wallet.signers()).rejects.toThrow(WalletTypeNotSupportedError);
        });

        it("throws error when chain type is not supported", async () => {
            const mockWalletResponse: GetWalletSuccessResponse = {
                chainType: "unsupported" as any,
                type: "smart",
                address: wallet.address,
                config: {
                    adminSigner: {
                        type: "api-key",
                        address: "0xadmin",
                        locator: "api-key:admin",
                    },
                },
                createdAt: Date.now(),
            } as GetWalletSuccessResponse;

            mockApiClient.getWallet.mockResolvedValue(mockWalletResponse);

            await expect(wallet.signers()).rejects.toThrow(WalletTypeNotSupportedError);
        });
    });
});

describe("Wallet - useSigner()", () => {
    let mockApiClient: MockedApiClient;

    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe("recovery signer support", () => {
        it("accepts the recovery signer (api-key) without registration check and skip getSigner", async () => {
            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            await wallet.useSigner({ type: "api-key" } as any);

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("api-key");
            expect(wallet.signer?.status).toBe("active");
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
        });

        it("accepts the recovery signer (email) without calling getSigner", async () => {
            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "email", email: "admin@example.com" } as any,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            await wallet.useSigner({ type: "email", email: "admin@example.com" } as any);

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("email");
            expect(wallet.signer?.status).toBe("active");
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
        });

        it("accepts the recovery signer (phone) without calling getSigner", async () => {
            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "phone", phone: "+1234567890" } as any,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            await wallet.useSigner({ type: "phone", phone: "+1234567890" } as any);

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("phone");
            expect(wallet.signer?.status).toBe("active");
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
        });

        it("accepts recovery external-wallet signer without calling getSigner", async () => {
            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "external-wallet", address: "0xRecoveryWallet" } as any,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            await wallet.useSigner({
                type: "external-wallet",
                address: "0xRecoveryWallet",
                onSign: vi.fn().mockResolvedValue("0xsigned"),
            });

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("external-wallet");
            expect(wallet.signer?.status).toBe("active");
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
        });

        it("accepts the recovery signer (passkey) when no delegated passkeys exist", async () => {
            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "passkey" } as any,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            // No delegated passkeys → falls back to recovery signer
            await wallet.useSigner({ type: "passkey" });

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("passkey");
            expect(wallet.signer?.status).toBe("active");
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
        });

        it("accepts a passkey with explicit id as recovery when not found in delegated signers", async () => {
            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "passkey" } as any,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            // Not a registered delegated signer, but matches recovery type → accepted as recovery
            await wallet.useSigner({ type: "passkey", id: "recovery-credential" });

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("passkey");
            expect(wallet.signer?.status).toBe("active");
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
        });

        it("uses passkey with explicit id as delegated when it IS registered, even if recovery is also passkey", async () => {
            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "passkey" } as any,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([
                {
                    type: "passkey",
                    id: "delegated-credential",
                    address: "0xPasskey",
                    locator: "passkey:delegated-credential",
                    status: "success" as const,
                },
            ]);

            // This id matches a registered delegated signer → used as delegated, not recovery
            await wallet.useSigner({ type: "passkey", id: "delegated-credential" });

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("passkey");
        });

        it("still rejects non-recovery, non-registered signers", async () => {
            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            // An email signer that is NOT the recovery signer and NOT registered should fail
            await expect(wallet.useSigner({ type: "email", email: "unknown@example.com" })).rejects.toThrow(
                'Signer "email:unknown@example.com" is not registered in this wallet.'
            );
        });

        it("accepts server recovery signer when recovery config has no secret (API-sourced)", async () => {
            const { deriveServerSignerDetails } = await import("@/signers/server");
            const mockedDerive = vi.mocked(deriveServerSignerDetails);
            // The input signer (with secret) derives to this address
            mockedDerive.mockReturnValue({
                derivedKeyBytes: new Uint8Array(32),
                derivedAddress: "0xDerivedServerAddress",
            });

            mockApiClient = createMockApiClient();
            // API-sourced recovery config: has address but no secret
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "server", address: "0xDerivedServerAddress" } as ApiSourcedServerSignerConfig,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);
            mockApiClient.getSigner.mockResolvedValue({
                type: "server",
                address: "0xDerivedServerAddress",
                locator: "server:0xDerivedServerAddress",
                chains: {
                    "base-sepolia": { status: "active", id: "sig-server" },
                },
            } as any);

            // Should NOT throw TypeError about 'startsWith'
            await wallet.useSigner({ type: "server", secret: "test-secret" });

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("server");
        });

        it("rejects server signer when derived address does not match API-sourced recovery address", async () => {
            const { deriveServerSignerDetails } = await import("@/signers/server");
            const mockedDerive = vi.mocked(deriveServerSignerDetails);
            // The input signer derives to a DIFFERENT address than the recovery
            mockedDerive.mockReturnValue({
                derivedKeyBytes: new Uint8Array(32),
                derivedAddress: "0xDifferentAddress",
            });

            mockApiClient = createMockApiClient();
            // API-sourced recovery config with a different address
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "server", address: "0xRecoveryAddress" } as ApiSourcedServerSignerConfig,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            // Should throw "not registered" rather than a TypeError
            await expect(wallet.useSigner({ type: "server", secret: "wrong-secret" })).rejects.toThrow(
                "is not registered in this wallet"
            );
        });

        it("accepts server recovery signer when recovery config has a secret (user-provided)", async () => {
            const { deriveServerSignerDetails } = await import("@/signers/server");
            const mockedDerive = vi.mocked(deriveServerSignerDetails);
            // Both input and recovery derive to the same address
            mockedDerive.mockReturnValue({
                derivedKeyBytes: new Uint8Array(32),
                derivedAddress: "0xDerivedServerAddress",
            });

            mockApiClient = createMockApiClient();
            // User-provided recovery config: has a secret
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "server", secret: "recovery-secret" },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);
            mockApiClient.getSigner.mockResolvedValue({
                type: "server",
                address: "0xDerivedServerAddress",
                locator: "server:0xDerivedServerAddress",
                chains: {
                    "base-sepolia": { status: "active", id: "sig-server" },
                },
            } as any);

            await wallet.useSigner({ type: "server", secret: "test-secret" });

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("server");
        });

        it("still allows registered delegated signers that are not the recovery signer", async () => {
            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([
                {
                    type: "email",
                    email: "delegated@example.com",
                    address: "0xDelegated",
                    locator: "email:delegated@example.com",
                    status: "success" as const,
                },
            ]);
            mockApiClient.getSigner.mockResolvedValue({
                type: "email",
                email: "delegated@example.com",
                address: "0xDelegated",
                locator: "email:delegated@example.com",
                chains: {
                    "base-sepolia": { status: "awaiting-approval", id: "sig-789" },
                },
            } as any);

            await wallet.useSigner({ type: "email", email: "delegated@example.com" });

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("email");
            expect(wallet.signer?.status).toBe("awaiting-approval");
        });

        it("addSigner should succeed after useSigner with matching server signer and API-sourced recovery", async () => {
            const { deriveServerSignerDetails, deriveServerSignerCandidates, assembleServerSigner } = await import(
                "@/signers/server"
            );
            const mockedDerive = vi.mocked(deriveServerSignerDetails);
            mockedDerive.mockReturnValue({
                derivedKeyBytes: new Uint8Array(32),
                derivedAddress: "0xRecoveryAddress",
            });
            const mockedCandidates = vi.mocked(deriveServerSignerCandidates);
            mockedCandidates.mockReturnValue({
                primary: { derivedKeyBytes: new Uint8Array(32), derivedAddress: "0xRecoveryAddress" },
                legacy: null,
            });
            // Override assembleServerSigner so the assembled signer address matches recovery
            const mockedAssemble = vi.mocked(assembleServerSigner);
            mockedAssemble.mockReturnValue({
                type: "server",
                locator: () => "server:0xRecoveryAddress",
                address: () => "0xRecoveryAddress",
                status: undefined,
                signMessage: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
                signTransaction: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
            } as any);

            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "server", address: "0xRecoveryAddress" } as ApiSourcedServerSignerConfig,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            // Set the matching recovery server signer
            await wallet.useSigner({ type: "server", secret: "recovery-secret" } as any);

            // Now addSigner should succeed — resolveApprover validates the active signer matches
            mockApiClient.registerSigner.mockResolvedValue({
                type: "email",
                address: "0xNewEmail",
                locator: "email:new@example.com",
                chains: { "base-sepolia": { id: "sig-new", status: "success" } },
            } as any);

            const result = await wallet.addSigner({ type: "email", email: "new@example.com" } as any);
            expect(result.type).toBe("email");
            expect(result.locator).toBe("email:new@example.com");
        });

        it("addSigner should throw when no signer is set and recovery is API-sourced (no secret)", async () => {
            const { deriveServerSignerDetails } = await import("@/signers/server");
            const mockedDerive = vi.mocked(deriveServerSignerDetails);
            mockedDerive.mockReturnValue({
                derivedKeyBytes: new Uint8Array(32),
                derivedAddress: "0xNewSignerAddress",
            });

            mockApiClient = createMockApiClient();
            // API-sourced recovery with no secret
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "server", address: "0xRecoveryAddress" } as ApiSourcedServerSignerConfig,
                },
                mockApiClient as unknown as ApiClient
            );

            // Don't call useSigner — #recovery still has no secret, so resolveApprover
            // will fail when trying to build the internal config.
            await expect(wallet.addSigner({ type: "server", secret: "new-signer-secret" } as any)).rejects.toThrow(
                "no secret available"
            );
        });

        it("addSigner should throw when active signer is not recovery and recovery is API-sourced (no secret)", async () => {
            const { deriveServerSignerDetails } = await import("@/signers/server");
            const mockedDerive = vi.mocked(deriveServerSignerDetails);
            mockedDerive.mockReturnValue({
                derivedKeyBytes: new Uint8Array(32),
                derivedAddress: "0xNewSignerAddress",
            });

            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "server", address: "0xRecoveryAddress" } as ApiSourcedServerSignerConfig,
                },
                mockApiClient as unknown as ApiClient
            );

            // Set an email delegated signer via useSigner (registered as delegated)
            vi.spyOn(wallet, "signers").mockResolvedValue([
                {
                    type: "email",
                    email: "delegated@example.com",
                    address: "0xDelegated",
                    locator: "email:delegated@example.com",
                    status: "success" as const,
                },
            ]);
            mockApiClient.getSigner.mockResolvedValue({
                type: "email",
                email: "delegated@example.com",
                address: "0xDelegated",
                locator: "email:delegated@example.com",
                chains: {
                    "base-sepolia": { status: "active", id: "sig-email" },
                },
            } as any);
            await wallet.useSigner({ type: "email", email: "delegated@example.com" } as any);

            // #recovery still has no secret (useSigner with email didn't upgrade it),
            // so resolveApprover will fail when trying to build the internal config.
            await expect(wallet.addSigner({ type: "server", secret: "new-signer-secret" } as any)).rejects.toThrow(
                "no secret available"
            );
        });

        it("addSigner should succeed when recovery is external-wallet and useSigner was called with onSign", async () => {
            mockApiClient = createMockApiClient();

            // Fetch the wallet from the API — recovery comes in as {type, address} with no onSign
            mockApiClient.getWallet.mockResolvedValue({
                chainType: "evm",
                type: "smart",
                address: "0x1234567890123456789012345678901234567890",
                config: {
                    adminSigner: { type: "external-wallet", address: "0xRecoveryWallet" },
                    delegatedSigners: [],
                },
                createdAt: Date.now(),
            } as unknown as GetWalletSuccessResponse);
            const walletFactory = new WalletFactory(mockApiClient as unknown as ApiClient);
            const wallet = await walletFactory.getWallet({ chain: "base-sepolia" });

            // No delegated signers — useSigner will fall through to isRecoverySigner
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            // Call useSigner with the full config including onSign — upgrades #recovery
            const onSign = vi.fn().mockResolvedValue("0xsigned");
            await wallet.useSigner({
                type: "external-wallet",
                address: "0xRecoveryWallet",
                onSign,
            } as unknown as SignerConfigForChain<"base-sepolia">);

            // registerSigner returns a pending signature that requires the recovery signer to approve
            mockApiClient.registerSigner.mockResolvedValue({
                type: "email",
                address: "0xNewEmail",
                locator: "email:new@example.com",
                chains: {
                    "base-sepolia": { id: "sig-new", status: "awaiting-approval" },
                },
            } as any);

            // getSignature returns a pending approval addressed to the recovery signer
            mockApiClient.getSignature.mockResolvedValue({
                id: "sig-new",
                status: "awaiting-approval",
                approvals: {
                    pending: [
                        {
                            message: "0xdeadbeef",
                            signer: { locator: "external-wallet:0xRecoveryWallet" },
                        },
                    ],
                },
            } as any);

            // approveSignature returns success immediately so no polling is needed
            mockApiClient.approveSignature.mockResolvedValue({
                id: "sig-new",
                status: "success",
                outputSignature: "0xfinalsig",
            } as any);

            const result = await wallet.addSigner({
                type: "email",
                email: "new@example.com",
            } as unknown as SignerConfigForChain<"base-sepolia">);

            expect(onSign).toHaveBeenCalledWith("0xdeadbeef");
            expect(result.type).toBe("email");
            expect(result.locator).toBe("email:new@example.com");
        });

        it("recovery and recoveryMethods[0] follow the live recovery signer when useSigner adopts a fuller recovery config", async () => {
            mockApiClient = createMockApiClient();

            mockApiClient.getWallet.mockResolvedValue({
                chainType: "solana",
                type: "smart",
                address: "5FHwkrdxntdK24hgQU8qgBjn35Y1zwhz1GZwCkP2UJnM",
                config: {
                    recoveryMethods: [{ type: "external-wallet", address: "RecoveryWallet111" }, { type: "api-key" }],
                    delegatedSigners: [],
                },
                createdAt: Date.now(),
            } as unknown as GetWalletSuccessResponse);
            const walletFactory = new WalletFactory(mockApiClient as unknown as ApiClient);
            const wallet = await walletFactory.getWallet({ chain: "solana" });

            // No delegated signers — useSigner will fall through to isRecoverySigner and adopt the config
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            const onSign = vi.fn().mockResolvedValue("signed");
            await wallet.useSigner({
                type: "external-wallet",
                address: "RecoveryWallet111",
                onSign,
            } as unknown as SignerConfigForChain<"solana">);

            expect(wallet.recovery).toEqual(
                expect.objectContaining({ type: "external-wallet", address: "RecoveryWallet111" })
            );
            expect("onSign" in wallet.recovery).toBe(true);
            expect(wallet.recoveryMethods[1]).toEqual({ type: "api-key" });
        });

        it("useSigner resolves a secondary recovery signer from the list as an admin signer", async () => {
            mockApiClient = createMockApiClient();

            mockApiClient.getWallet.mockResolvedValue({
                chainType: "solana",
                type: "smart",
                address: "5FHwkrdxntdK24hgQU8qgBjn35Y1zwhz1GZwCkP2UJnM",
                config: {
                    recoveryMethods: [{ type: "api-key" }, { type: "external-wallet", address: "SecondRecovery222" }],
                    delegatedSigners: [],
                },
                createdAt: Date.now(),
            } as unknown as GetWalletSuccessResponse);
            const walletFactory = new WalletFactory(mockApiClient as unknown as ApiClient);
            const wallet = await walletFactory.getWallet({ chain: "solana" });

            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            const onSign = vi.fn().mockResolvedValue("signed");
            await wallet.useSigner({
                type: "external-wallet",
                address: "SecondRecovery222",
                onSign,
            } as unknown as SignerConfigForChain<"solana">);

            expect(wallet.signer?.locator()).toBe("external-wallet:SecondRecovery222");
            // Admin signers skip the getSigner registration check and are active immediately
            expect(wallet.signer?.status).toBe("active");
            expect(wallet.recovery).toEqual({ type: "api-key" });
            expect("onSign" in wallet.recoveryMethods[1]).toBe(true);
        });

        it("a caller-provided server recovery secret is exposed address-only yet still drives addSigner", async () => {
            const { deriveServerSignerDetails, deriveServerSignerCandidates, assembleServerSigner } = await import(
                "@/signers/server"
            );
            vi.mocked(deriveServerSignerDetails).mockReturnValue({
                derivedKeyBytes: new Uint8Array(32),
                derivedAddress: "0xDerivedServerAddress",
            });
            vi.mocked(deriveServerSignerCandidates).mockReturnValue({
                primary: { derivedKeyBytes: new Uint8Array(32), derivedAddress: "0xDerivedServerAddress" },
                legacy: null,
            });
            vi.mocked(assembleServerSigner).mockReturnValue({
                type: "server",
                locator: () => "server:0xDerivedServerAddress",
                address: () => "0xDerivedServerAddress",
                status: undefined,
                signMessage: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
                signTransaction: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
            } as any);
            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "server", secret: "recovery-secret" },
                },
                mockApiClient as unknown as ApiClient
            );
            await wallet.waitForInit();
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            expect(wallet.recovery).toEqual({ type: "server", address: "0xDerivedServerAddress" });
            expect(wallet.recoveryMethods).toEqual([{ type: "server", address: "0xDerivedServerAddress" }]);
            expect(JSON.stringify(wallet.recoveryMethods)).not.toContain("recovery-secret");
            expect(wallet.signer?.locator()).toBe("server:0xDerivedServerAddress");

            mockApiClient.registerSigner.mockResolvedValue({
                type: "email",
                address: "0xNewEmail",
                locator: "email:new@example.com",
                chains: { "base-sepolia": { id: "sig-new", status: "success" } },
            } as any);
            const result = await wallet.addSigner({ type: "email", email: "new@example.com" } as any);
            expect(result.locator).toBe("email:new@example.com");
        });

        it("useSigner with a secondary server recovery signer never stores the secret in the list", async () => {
            const { deriveServerSignerDetails, deriveServerSignerCandidates, assembleServerSigner } = await import(
                "@/signers/server"
            );
            vi.mocked(deriveServerSignerDetails).mockReturnValue({
                derivedKeyBytes: new Uint8Array(32),
                derivedAddress: "0xDerivedServerAddress",
            });
            vi.mocked(deriveServerSignerCandidates).mockReturnValue({
                primary: { derivedKeyBytes: new Uint8Array(32), derivedAddress: "0xDerivedServerAddress" },
                legacy: null,
            });
            vi.mocked(assembleServerSigner).mockReturnValue({
                type: "server",
                locator: () => "server:0xDerivedServerAddress",
                address: () => "0xDerivedServerAddress",
                status: undefined,
                signMessage: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
                signTransaction: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
            } as any);
            mockApiClient = createMockApiClient();

            mockApiClient.getWallet.mockResolvedValue({
                chainType: "solana",
                type: "smart",
                address: "5FHwkrdxntdK24hgQU8qgBjn35Y1zwhz1GZwCkP2UJnM",
                config: {
                    recoveryMethods: [{ type: "api-key" }, { type: "server", address: "0xDerivedServerAddress" }],
                    delegatedSigners: [],
                },
                createdAt: Date.now(),
            } as unknown as GetWalletSuccessResponse);
            const walletFactory = new WalletFactory(mockApiClient as unknown as ApiClient);
            const wallet = await walletFactory.getWallet({ chain: "solana" });

            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            await wallet.useSigner({
                type: "server",
                secret: "test-secret",
            } as unknown as SignerConfigForChain<"solana">);

            expect(wallet.signer?.locator()).toBe("server:0xDerivedServerAddress");
            expect(wallet.recoveryMethods[1]).toEqual({ type: "server", address: "0xDerivedServerAddress" });
        });

        describe("addSigner / removeSigner on a wallet with several recovery signers", () => {
            const secondRecovery = {
                type: "external-wallet",
                address: "SecondRecovery222",
                onSign: vi.fn().mockResolvedValue("signed"),
            } as unknown as SignerConfigForChain<"solana">;
            const operationalSigner = {
                type: "external-wallet",
                address: "Delegated333",
                onSign: vi.fn().mockResolvedValue("signed"),
            } as unknown as SignerConfigForChain<"solana">;

            async function makeWallet() {
                mockApiClient = createMockApiClient();
                mockApiClient.getWallet.mockResolvedValue({
                    chainType: "solana",
                    type: "smart",
                    address: "5FHwkrdxntdK24hgQU8qgBjn35Y1zwhz1GZwCkP2UJnM",
                    config: {
                        recoveryMethods: [
                            { type: "api-key" },
                            { type: "external-wallet", address: "SecondRecovery222" },
                        ],
                        delegatedSigners: [],
                    },
                    createdAt: Date.now(),
                } as unknown as GetWalletSuccessResponse);
                const wallet = await new WalletFactory(mockApiClient as unknown as ApiClient).getWallet({
                    chain: "solana",
                });
                vi.spyOn(wallet, "signers").mockResolvedValue([
                    {
                        type: "external-wallet",
                        address: "Delegated333",
                        locator: "external-wallet:Delegated333",
                        status: "success" as const,
                    },
                ]);
                mockApiClient.registerSigner.mockResolvedValue({
                    type: "external-wallet",
                    address: "NewSigner444",
                    locator: "external-wallet:NewSigner444",
                    transaction: { id: "txn-add", status: "awaiting-approval" },
                } as any);
                mockApiClient.removeSigner.mockResolvedValue({
                    id: "txn-remove",
                    status: "awaiting-approval",
                    approvals: { pending: [], submitted: [] },
                } as any);
                return wallet;
            }

            it("sends the recovery signer selected with useSigner as the approver of both operations", async () => {
                const wallet = await makeWallet();
                await wallet.useSigner(secondRecovery);

                await wallet.addSigner({ type: "external-wallet", address: "NewSigner444" }, { prepareOnly: true });
                await wallet.removeSigner({ type: "external-wallet", address: "Delegated333" }, { prepareOnly: true });

                expect(mockApiClient.registerSigner).toHaveBeenCalledWith(
                    expect.any(String),
                    expect.objectContaining({ approver: "external-wallet:SecondRecovery222" })
                );
                expect(mockApiClient.removeSigner).toHaveBeenCalledWith(
                    expect.any(String),
                    "external-wallet:Delegated333",
                    expect.objectContaining({ approver: "external-wallet:SecondRecovery222" })
                );
                expect(wallet.signer?.locator()).toBe("external-wallet:SecondRecovery222");
            });

            it("rejects both operations before calling the API when an operational signer is selected", async () => {
                const wallet = await makeWallet();
                await wallet.useSigner(operationalSigner);

                const rejection = /"external-wallet:Delegated333" is not one of this wallet's recovery methods/;
                await expect(
                    wallet.addSigner({ type: "external-wallet", address: "NewSigner444" }, { prepareOnly: true })
                ).rejects.toThrow(rejection);
                await expect(
                    wallet.removeSigner({ type: "external-wallet", address: "NewSigner444" }, { prepareOnly: true })
                ).rejects.toThrow(rejection);

                expect(mockApiClient.registerSigner).not.toHaveBeenCalled();
                expect(mockApiClient.removeSigner).not.toHaveBeenCalled();
                expect(wallet.signer?.locator()).toBe("external-wallet:Delegated333");
            });

            it("sends the recovery signer selected with useSigner as the approver of addRecoveryMethod / removeRecoveryMethod", async () => {
                const wallet = await makeWallet();
                mockApiClient.registerRecoveryMethod.mockResolvedValue({
                    recoveryMethods: {
                        type: "external-wallet",
                        address: "ThirdRecovery777",
                        locator: "external-wallet:ThirdRecovery777",
                    },
                    tx: { id: "txn-add-recovery", status: "awaiting-approval" },
                } as any);
                mockApiClient.removeRecoveryMethod.mockResolvedValue({
                    id: "txn-remove-recovery",
                    status: "awaiting-approval",
                    approvals: { pending: [], submitted: [] },
                } as any);
                await wallet.useSigner(secondRecovery);

                await wallet.addRecoveryMethod(
                    { type: "external-wallet", address: "ThirdRecovery777" },
                    { prepareOnly: true }
                );
                await wallet.removeRecoveryMethod({ type: "api-key" }, { prepareOnly: true });

                expect(mockApiClient.registerRecoveryMethod).toHaveBeenCalledWith(expect.any(String), {
                    recoveryMethods: "external-wallet:ThirdRecovery777",
                    approver: "external-wallet:SecondRecovery222",
                });
                expect(mockApiClient.removeRecoveryMethod).toHaveBeenCalledWith(expect.any(String), "api-key", {
                    approver: "external-wallet:SecondRecovery222",
                });
                expect(wallet.signer?.locator()).toBe("external-wallet:SecondRecovery222");
            });

            it("forgets a removed recovery method once its transaction completes", async () => {
                const wallet = await makeWallet();
                mockApiClient.removeRecoveryMethod.mockResolvedValue({
                    id: "txn-remove-recovery",
                    status: "awaiting-approval",
                    approvals: { pending: [], submitted: [] },
                } as any);
                mockApiClient.getTransaction.mockResolvedValue({
                    id: "txn-remove-recovery",
                    status: "success",
                    onChain: { txId: "hash", explorerLink: "https://explorer.com/tx/hash" },
                } as any);

                await wallet.removeRecoveryMethod({ type: "external-wallet", address: "SecondRecovery222" });

                expect(wallet.recoveryMethods).toEqual([{ type: "api-key" }]);
            });

            it("uses the auto-assembled primary recovery signer as approver when none was selected", async () => {
                const wallet = await makeWallet();

                await wallet.addSigner({ type: "external-wallet", address: "NewSigner444" }, { prepareOnly: true });

                expect(mockApiClient.registerSigner).toHaveBeenCalledWith(
                    expect.any(String),
                    expect.objectContaining({ approver: "api-key" })
                );
            });

            describe("useRecoveryMethod", () => {
                it("selects the approver of admin operations without changing the active signer", async () => {
                    const wallet = await makeWallet();
                    mockApiClient.removeRecoveryMethod.mockResolvedValue({
                        id: "txn-remove-recovery",
                        status: "awaiting-approval",
                        approvals: { pending: [], submitted: [] },
                    } as any);
                    await wallet.useSigner(operationalSigner);

                    await wallet.useRecoveryMethod(secondRecovery);
                    await wallet.addSigner({ type: "external-wallet", address: "NewSigner444" }, { prepareOnly: true });
                    await wallet.removeRecoveryMethod({ type: "api-key" }, { prepareOnly: true });

                    expect(mockApiClient.registerSigner).toHaveBeenCalledWith(
                        expect.any(String),
                        expect.objectContaining({ approver: "external-wallet:SecondRecovery222" })
                    );
                    expect(mockApiClient.removeRecoveryMethod).toHaveBeenCalledWith(expect.any(String), "api-key", {
                        approver: "external-wallet:SecondRecovery222",
                    });
                    expect(wallet.signer?.locator()).toBe("external-wallet:Delegated333");
                    expect("onSign" in wallet.recoveryMethods[1]).toBe(true);
                });

                it("takes precedence over a recovery signer selected with useSigner", async () => {
                    const wallet = await makeWallet();
                    await wallet.useSigner(secondRecovery);

                    await wallet.useRecoveryMethod({ type: "api-key" });
                    await wallet.addSigner({ type: "external-wallet", address: "NewSigner444" }, { prepareOnly: true });

                    expect(mockApiClient.registerSigner).toHaveBeenCalledWith(
                        expect.any(String),
                        expect.objectContaining({ approver: "api-key" })
                    );
                    expect(wallet.signer?.locator()).toBe("external-wallet:SecondRecovery222");
                });

                it("rejects a config that is not one of the wallet's recovery methods", async () => {
                    const wallet = await makeWallet();

                    await expect(wallet.useRecoveryMethod(operationalSigner)).rejects.toThrow(
                        InvalidRecoveryConfigError
                    );
                    await expect(wallet.useRecoveryMethod(operationalSigner)).rejects.toThrow(
                        /"external-wallet:Delegated333" is not one of this wallet's recovery methods \(api-key, external-wallet:SecondRecovery222\)/
                    );
                });

                it("clears the selection when the selected recovery method is removed", async () => {
                    const wallet = await makeWallet();
                    mockApiClient.removeRecoveryMethod.mockResolvedValue({
                        id: "txn-remove-recovery",
                        status: "awaiting-approval",
                        approvals: { pending: [], submitted: [] },
                    } as any);
                    mockApiClient.getTransaction.mockResolvedValue({
                        id: "txn-remove-recovery",
                        status: "success",
                        onChain: { txId: "hash", explorerLink: "https://explorer.com/tx/hash" },
                    } as any);
                    await wallet.useRecoveryMethod(secondRecovery);

                    await wallet.removeRecoveryMethod(secondRecovery);
                    await wallet.addSigner({ type: "external-wallet", address: "NewSigner444" }, { prepareOnly: true });

                    expect(wallet.recoveryMethods).toEqual([{ type: "api-key" }]);
                    expect(mockApiClient.registerSigner.mock.calls[0][1]).not.toHaveProperty("approver");
                });
            });
        });

        it("useRecoveryMethod keeps the caller's passkey credential for authorization without rewriting the id-less recovery record", async () => {
            mockApiClient = createMockApiClient();
            mockApiClient.getWallet.mockResolvedValue({
                chainType: "solana",
                type: "smart",
                address: "5FHwkrdxntdK24hgQU8qgBjn35Y1zwhz1GZwCkP2UJnM",
                config: {
                    recoveryMethods: [{ type: "api-key" }, { type: "passkey" }],
                    delegatedSigners: [],
                },
                createdAt: Date.now(),
            } as unknown as GetWalletSuccessResponse);
            mockApiClient.registerSigner.mockResolvedValue({
                type: "external-wallet",
                address: "NewSigner444",
                locator: "external-wallet:NewSigner444",
                transaction: { id: "txn-add", status: "awaiting-approval" },
            } as any);
            const wallet = await new WalletFactory(mockApiClient as unknown as ApiClient).getWallet({
                chain: "solana",
            });
            vi.spyOn(wallet, "signers").mockResolvedValue([]);
            const activeLocator = wallet.signer?.locator();

            await wallet.useRecoveryMethod({ type: "passkey", id: "recovery-credential" });
            await wallet.addSigner({ type: "external-wallet", address: "NewSigner444" }, { prepareOnly: true });

            expect(mockApiClient.registerSigner).toHaveBeenCalledWith(
                expect.any(String),
                expect.objectContaining({ approver: "passkey:recovery-credential" })
            );
            expect(wallet.recoveryMethods[1]).toEqual({ type: "passkey" });
            expect(wallet.signer?.locator()).toBe(activeLocator);
        });

        describe("useRecoveryMethod with an id-less passkey on Stellar", () => {
            const STELLAR_ADDRESS = "GCKFBEIYTKP6RCZX6LRQW2JVAVLMGGVSNESWKN7L2YGQNI2DCOHVHJVY";
            const storedPasskey = (id: string) => ({
                type: "passkey",
                id,
                name: "Recovery passkey",
                locator: `passkey:${id}`,
            });

            async function stellarWalletWith(recoveryMethods: unknown[]) {
                mockApiClient = createMockApiClient();
                mockApiClient.getWallet.mockResolvedValue({
                    chainType: "stellar",
                    type: "smart",
                    address: STELLAR_ADDRESS,
                    config: { recoveryMethods, delegatedSigners: [] },
                    createdAt: Date.now(),
                } as unknown as GetWalletSuccessResponse);
                mockApiClient.registerSigner.mockResolvedValue({
                    type: "external-wallet",
                    address: "GNEWSIGNER",
                    locator: "external-wallet:GNEWSIGNER",
                    transaction: { id: "txn-add", status: "awaiting-approval" },
                } as any);
                const wallet = await new WalletFactory(mockApiClient as unknown as ApiClient).getWallet({
                    chain: "stellar",
                });
                vi.spyOn(wallet, "signers").mockResolvedValue([]);
                return wallet;
            }

            it("signs with the stored recovery method's credential id", async () => {
                const wallet = await stellarWalletWith([{ type: "api-key" }, storedPasskey("stored-credential")]);

                await wallet.useRecoveryMethod({ type: "passkey" });
                await wallet.addSigner({ type: "external-wallet", address: "GNEWSIGNER" }, { prepareOnly: true });

                expect(mockApiClient.registerSigner).toHaveBeenCalledWith(
                    expect.any(String),
                    expect.objectContaining({ approver: "passkey:stored-credential" })
                );
            });

            it("asks for the credential id when several passkey recovery methods exist", async () => {
                const wallet = await stellarWalletWith([storedPasskey("first"), storedPasskey("second")]);

                await expect(wallet.useRecoveryMethod({ type: "passkey" })).rejects.toThrow(
                    "Multiple passkey recovery methods are registered on this wallet"
                );
            });

            it("asks for the credential id when the recovery method has none", async () => {
                const wallet = await stellarWalletWith([{ type: "api-key" }, { type: "passkey" }]);

                await expect(wallet.useRecoveryMethod({ type: "passkey" })).rejects.toThrow(
                    "The passkey recovery method has no credential id"
                );
            });
        });

        it("removing the selected passkey by credential id also forgets its id-less recovery record", async () => {
            mockApiClient = createMockApiClient();
            mockApiClient.getWallet.mockResolvedValue({
                chainType: "solana",
                type: "smart",
                address: "5FHwkrdxntdK24hgQU8qgBjn35Y1zwhz1GZwCkP2UJnM",
                config: {
                    recoveryMethods: [{ type: "api-key" }, { type: "passkey" }],
                    delegatedSigners: [],
                },
                createdAt: Date.now(),
            } as unknown as GetWalletSuccessResponse);
            mockApiClient.removeRecoveryMethod.mockResolvedValue({
                id: "txn-remove-recovery",
                status: "awaiting-approval",
                approvals: { pending: [], submitted: [] },
            } as any);
            mockApiClient.getTransaction.mockResolvedValue({
                id: "txn-remove-recovery",
                status: "success",
                onChain: { txId: "hash", explorerLink: "https://explorer.com/tx/hash" },
            } as any);
            mockApiClient.registerSigner.mockResolvedValue({
                type: "external-wallet",
                address: "NewSigner444",
                locator: "external-wallet:NewSigner444",
                transaction: { id: "txn-add", status: "awaiting-approval" },
            } as any);
            const wallet = await new WalletFactory(mockApiClient as unknown as ApiClient).getWallet({
                chain: "solana",
            });
            vi.spyOn(wallet, "signers").mockResolvedValue([]);
            await wallet.useRecoveryMethod({ type: "passkey", id: "recovery-credential" });

            await wallet.removeRecoveryMethod({ type: "passkey", id: "recovery-credential" });
            await wallet.addSigner({ type: "external-wallet", address: "NewSigner444" }, { prepareOnly: true });

            expect(mockApiClient.removeRecoveryMethod).toHaveBeenCalledWith(
                expect.any(String),
                "passkey:recovery-credential",
                { approver: "passkey:recovery-credential" }
            );
            expect(wallet.recoveryMethods).toEqual([{ type: "api-key" }]);
            expect(mockApiClient.registerSigner.mock.calls[0][1]).not.toHaveProperty("approver");
        });

        it("useRecoveryMethod with a server recovery secret keeps the list address-only and authorizes addSigner", async () => {
            const { deriveServerSignerDetails, deriveServerSignerCandidates, assembleServerSigner } = await import(
                "@/signers/server"
            );
            vi.mocked(deriveServerSignerDetails).mockReturnValue({
                derivedKeyBytes: new Uint8Array(32),
                derivedAddress: "0xDerivedServerAddress",
            });
            vi.mocked(deriveServerSignerCandidates).mockReturnValue({
                primary: { derivedKeyBytes: new Uint8Array(32), derivedAddress: "0xDerivedServerAddress" },
                legacy: null,
            });
            vi.mocked(assembleServerSigner).mockReturnValue({
                type: "server",
                locator: () => "server:0xDerivedServerAddress",
                address: () => "0xDerivedServerAddress",
                status: undefined,
                signMessage: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
                signTransaction: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
            } as any);
            mockApiClient = createMockApiClient();
            mockApiClient.getWallet.mockResolvedValue({
                chainType: "solana",
                type: "smart",
                address: "5FHwkrdxntdK24hgQU8qgBjn35Y1zwhz1GZwCkP2UJnM",
                config: {
                    recoveryMethods: [{ type: "api-key" }, { type: "server", address: "0xDerivedServerAddress" }],
                    delegatedSigners: [],
                },
                createdAt: Date.now(),
            } as unknown as GetWalletSuccessResponse);
            mockApiClient.registerSigner.mockResolvedValue({
                type: "external-wallet",
                address: "NewSigner444",
                locator: "external-wallet:NewSigner444",
                transaction: { id: "txn-add", status: "awaiting-approval" },
            } as any);
            const wallet = await new WalletFactory(mockApiClient as unknown as ApiClient).getWallet({
                chain: "solana",
            });
            vi.spyOn(wallet, "signers").mockResolvedValue([]);
            const activeLocator = wallet.signer?.locator();

            await wallet.useRecoveryMethod({
                type: "server",
                secret: "test-secret",
            } as unknown as SignerConfigForChain<"solana">);
            await wallet.addSigner({ type: "external-wallet", address: "NewSigner444" }, { prepareOnly: true });

            expect(wallet.recoveryMethods[1]).toEqual({ type: "server", address: "0xDerivedServerAddress" });
            expect(JSON.stringify(wallet.recoveryMethods)).not.toContain("test-secret");
            expect(mockApiClient.registerSigner).toHaveBeenCalledWith(
                expect.any(String),
                expect.objectContaining({ approver: "server:0xDerivedServerAddress" })
            );
            expect(wallet.signer?.locator()).toBe(activeLocator);
        });

        it("useSigner rejects a signer that matches no recovery signer in the list", async () => {
            mockApiClient = createMockApiClient();

            mockApiClient.getWallet.mockResolvedValue({
                chainType: "solana",
                type: "smart",
                address: "5FHwkrdxntdK24hgQU8qgBjn35Y1zwhz1GZwCkP2UJnM",
                config: {
                    recoveryMethods: [{ type: "api-key" }, { type: "external-wallet", address: "SecondRecovery222" }],
                    delegatedSigners: [],
                },
                createdAt: Date.now(),
            } as unknown as GetWalletSuccessResponse);
            const walletFactory = new WalletFactory(mockApiClient as unknown as ApiClient);
            const wallet = await walletFactory.getWallet({ chain: "solana" });

            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            await expect(
                wallet.useSigner({
                    type: "external-wallet",
                    address: "NotARecoverySigner333",
                    onSign: vi.fn(),
                } as unknown as SignerConfigForChain<"solana">)
            ).rejects.toThrow('Signer "external-wallet:NotARecoverySigner333" is not registered in this wallet.');
        });

        it("useSigner resolves a secondary server recovery signer with its own (legacy) derivation and never exposes the secret", async () => {
            const { deriveServerSignerCandidates, assembleServerSigner } = await import("@/signers/server");
            vi.mocked(deriveServerSignerCandidates).mockReturnValue({
                primary: { derivedKeyBytes: new Uint8Array(32), derivedAddress: "SecondaryPrimaryDerivation" },
                legacy: { derivedKeyBytes: new Uint8Array(32).fill(1), derivedAddress: "SecondaryLegacyDerivation" },
            });
            const mockedAssemble = vi.mocked(assembleServerSigner);
            mockedAssemble.mockReturnValue({
                type: "server",
                locator: () => "server:SecondaryLegacyDerivation",
                address: () => "SecondaryLegacyDerivation",
                status: undefined,
                signMessage: vi.fn(),
                signTransaction: vi.fn(),
            } as any);

            mockApiClient = createMockApiClient();
            mockApiClient.getWallet.mockResolvedValue({
                chainType: "solana",
                type: "smart",
                address: "5FHwkrdxntdK24hgQU8qgBjn35Y1zwhz1GZwCkP2UJnM",
                config: {
                    recoveryMethods: [
                        { type: "external-wallet", address: "PrimaryRecovery111" },
                        { type: "server", address: "SecondaryLegacyDerivation" },
                    ],
                    delegatedSigners: [],
                },
                createdAt: Date.now(),
            } as unknown as GetWalletSuccessResponse);
            const walletFactory = new WalletFactory(mockApiClient as unknown as ApiClient);
            const wallet = await walletFactory.getWallet({ chain: "solana" });
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            await wallet.useSigner({ type: "server", secret: "super-secret" } as any);

            expect(wallet.signer?.status).toBe("active");
            expect(mockedAssemble).toHaveBeenCalledWith(
                "solana",
                expect.objectContaining({ address: "SecondaryLegacyDerivation" })
            );
            expect(wallet.recovery).toEqual({ type: "external-wallet", address: "PrimaryRecovery111" });
            expect(wallet.recoveryMethods[1]).toEqual({ type: "server", address: "SecondaryLegacyDerivation" });
            expect(JSON.stringify(wallet.recoveryMethods)).not.toContain("super-secret");
        });

        it("useSigner rejects a passkey whose credential id matches no passkey recovery signer", async () => {
            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: [{ type: "api-key" }, { type: "passkey", id: "recovery-credential" }] as any,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            await expect(wallet.useSigner({ type: "passkey", id: "unrelated-credential" })).rejects.toThrow(
                'Signer "passkey:unrelated-credential" is not registered in this wallet.'
            );
        });

        it("useSigner resolves a secondary passkey recovery signer by credential id as an admin signer", async () => {
            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: [{ type: "api-key" }, { type: "passkey", id: "recovery-credential" }] as any,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            await wallet.useSigner({ type: "passkey", id: "recovery-credential" });

            expect(wallet.signer?.locator()).toBe("passkey:recovery-credential");
            expect(wallet.signer?.status).toBe("active");
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
        });

        it("useSigner keeps the credential id of a locator-only passkey that matches a recovery signer", async () => {
            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: [{ type: "api-key" }, { type: "passkey", id: "recovery-credential" }] as any,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            await wallet.useSigner({ type: "passkey", locator: "passkey:recovery-credential" });

            expect(wallet.signer?.locator()).toBe("passkey:recovery-credential");
            expect(wallet.signer?.status).toBe("active");
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
        });

        it("constructor rejects an empty recovery signer list", () => {
            mockApiClient = createMockApiClient();
            expect(
                () =>
                    new Wallet(
                        {
                            chain: "solana" as const,
                            address: "5FHwkrdxntdK24hgQU8qgBjn35Y1zwhz1GZwCkP2UJnM",
                            recovery: [],
                        },
                        mockApiClient as unknown as ApiClient
                    )
            ).toThrow(InvalidRecoveryConfigError);
        });

        it("addSigner should throw when recovery is external-wallet but useSigner was never called (no onSign)", async () => {
            mockApiClient = createMockApiClient();

            // Fetch the wallet from the API — recovery comes in as {type, address} with no onSign
            mockApiClient.getWallet.mockResolvedValue({
                chainType: "evm",
                type: "smart",
                address: "0x1234567890123456789012345678901234567890",
                config: {
                    adminSigner: { type: "external-wallet", address: "0xRecoveryWallet" },
                    delegatedSigners: [],
                },
                createdAt: Date.now(),
            } as unknown as GetWalletSuccessResponse);
            const walletFactory = new WalletFactory(mockApiClient as unknown as ApiClient);
            const wallet = await walletFactory.getWallet({ chain: "base-sepolia" });

            // registerSigner returns a pending signature that requires the recovery signer to approve
            mockApiClient.registerSigner.mockResolvedValue({
                type: "email",
                address: "0xNewEmail",
                locator: "email:new@example.com",
                chains: {
                    "base-sepolia": { id: "sig-new", status: "awaiting-approval" },
                },
            } as any);

            // getSignature returns a pending approval addressed to the recovery signer
            mockApiClient.getSignature.mockResolvedValue({
                id: "sig-new",
                status: "awaiting-approval",
                approvals: {
                    pending: [
                        {
                            message: "0xdeadbeef",
                            signer: { locator: "external-wallet:0xRecoveryWallet" },
                        },
                    ],
                },
            } as any);

            // useSigner is never called — #recovery has no onSign callback
            await expect(wallet.addSigner({ type: "email", email: "new@example.com" })).rejects.toThrow(
                "Cannot assemble external wallet signer: no onSign callback available."
            );
        });
    });

    describe("server signer EVM normalization fallback", () => {
        it("useSigner works when only the primary (evm) derivation is registered", async () => {
            const { deriveServerSignerCandidates } = await import("@/signers/server");
            const mockedCandidates = vi.mocked(deriveServerSignerCandidates);
            mockedCandidates.mockReturnValue({
                primary: { derivedKeyBytes: new Uint8Array(32), derivedAddress: "0xPrimaryAddress" },
                legacy: { derivedKeyBytes: new Uint8Array(32).fill(1), derivedAddress: "0xLegacyAddress" },
            });

            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                },
                mockApiClient as unknown as ApiClient
            );
            // Primary is registered in the signers list
            vi.spyOn(wallet, "signers").mockResolvedValue([
                {
                    type: "server",
                    address: "0xPrimaryAddress",
                    locator: "server:0xPrimaryAddress",
                    status: "success" as const,
                } as any,
            ]);

            await wallet.useSigner({ type: "server", secret: "test-secret" } as any);

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("server");
        });

        it("useSigner falls back to legacy derivation when primary is not registered", async () => {
            const { deriveServerSignerCandidates, assembleServerSigner } = await import("@/signers/server");
            const mockedCandidates = vi.mocked(deriveServerSignerCandidates);
            mockedCandidates.mockReturnValue({
                primary: { derivedKeyBytes: new Uint8Array(32), derivedAddress: "0xPrimaryAddress" },
                legacy: { derivedKeyBytes: new Uint8Array(32).fill(1), derivedAddress: "0xLegacyAddress" },
            });
            const mockedAssemble = vi.mocked(assembleServerSigner);
            mockedAssemble.mockReturnValue({
                type: "server",
                locator: () => "server:0xLegacyAddress",
                address: () => "0xLegacyAddress",
                status: undefined,
                signMessage: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
                signTransaction: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
            } as any);

            mockApiClient = createMockApiClient();
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                },
                mockApiClient as unknown as ApiClient
            );
            // Only legacy is in the signers list (not primary)
            vi.spyOn(wallet, "signers").mockResolvedValue([
                {
                    type: "server",
                    address: "0xLegacyAddress",
                    locator: "server:0xLegacyAddress",
                    status: "success" as const,
                } as any,
            ]);

            await wallet.useSigner({ type: "server", secret: "test-secret" } as any);

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("server");
        });

        it("isRecoverySigner matches when recovery address matches legacy derivation and uses legacy key", async () => {
            const { deriveServerSignerCandidates, assembleServerSigner } = await import("@/signers/server");
            const mockedCandidates = vi.mocked(deriveServerSignerCandidates);
            mockedCandidates.mockReturnValue({
                primary: { derivedKeyBytes: new Uint8Array(32), derivedAddress: "0xPrimaryAddress" },
                legacy: { derivedKeyBytes: new Uint8Array(32).fill(1), derivedAddress: "0xLegacyAddress" },
            });
            const mockedAssemble = vi.mocked(assembleServerSigner);
            mockedAssemble.mockReturnValue({
                type: "server",
                locator: () => "server:0xLegacyAddress",
                address: () => "0xLegacyAddress",
                status: undefined,
                signMessage: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
                signTransaction: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
            } as any);

            mockApiClient = createMockApiClient();
            // Recovery was registered with the legacy address
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "server", address: "0xLegacyAddress" } as ApiSourcedServerSignerConfig,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);

            // Neither primary nor legacy registered as delegated — falls through to isRecoverySigner
            mockApiClient.getSigner.mockRejectedValue(new Error("Signer not found"));

            // Should succeed because legacy derivation matches the API-sourced recovery address
            await wallet.useSigner({ type: "server", secret: "test-secret" } as any);

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("server");
            // The signer should use the legacy address (not primary), since that matches on-chain
            expect(wallet.signer?.address()).toBe("0xLegacyAddress");
        });

        it("recovery server signer uses primary derivation when recovery address matches primary", async () => {
            const { deriveServerSignerCandidates, assembleServerSigner } = await import("@/signers/server");
            const mockedCandidates = vi.mocked(deriveServerSignerCandidates);
            mockedCandidates.mockReturnValue({
                primary: { derivedKeyBytes: new Uint8Array(32), derivedAddress: "0xPrimaryAddress" },
                legacy: { derivedKeyBytes: new Uint8Array(32).fill(1), derivedAddress: "0xLegacyAddress" },
            });
            const mockedAssemble = vi.mocked(assembleServerSigner);
            mockedAssemble.mockReturnValue({
                type: "server",
                locator: () => "server:0xPrimaryAddress",
                address: () => "0xPrimaryAddress",
                status: undefined,
                signMessage: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
                signTransaction: vi.fn().mockResolvedValue({ signature: "0xmocksig" }),
            } as any);

            mockApiClient = createMockApiClient();
            // Recovery was registered with the primary (evm) address
            const wallet = new Wallet(
                {
                    chain: "base-sepolia" as const,
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "server", address: "0xPrimaryAddress" } as ApiSourcedServerSignerConfig,
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([]);
            mockApiClient.getSigner.mockRejectedValue(new Error("Signer not found"));

            await wallet.useSigner({ type: "server", secret: "test-secret" } as any);

            expect(wallet.signer).toBeDefined();
            expect(wallet.signer?.type).toBe("server");
            expect(wallet.signer?.address()).toBe("0xPrimaryAddress");
        });
    });
});

describe("Wallet - recover()", () => {
    let mockApiClient: MockedApiClient;

    // Helper: create a mock DeviceSignerKeyStorage
    const createMockDeviceKeyStorage = () => ({
        generateKey: vi.fn().mockResolvedValue("mockPublicKeyBase64"),
        getKey: vi.fn().mockResolvedValue(null),
        hasKey: vi.fn().mockResolvedValue(false),
        mapAddressToKey: vi.fn().mockResolvedValue(undefined),
        deleteKey: vi.fn().mockResolvedValue(undefined),
        signMessage: vi.fn().mockResolvedValue({ r: "0x1", s: "0x2" }),
        getDeviceName: vi.fn().mockReturnValue("Test Device"),
        saveApprovingMembers: vi.fn().mockResolvedValue(undefined),
        getSavedApprovingMembers: vi.fn().mockResolvedValue(null),
        apiKey: "test-api-key",
    });

    // Helper: create a mock SignerAdapter for device type
    const createDeviceSignerAdapter = (
        locatorValue = "device:testkey123",
        status?: string
    ): SignerAdapter<"device"> => ({
        type: "device",
        status: status as any,
        locator: () => locatorValue as any,
        signMessage: vi.fn(),
        signTransaction: vi.fn(),
    });

    // Helper: mock getSigner to return an approved EVM device signer
    const mockGetSignerApproved = (chain: string, locator = "device:testkey123") => {
        if (chain === "stellar" || chain === "solana") {
            mockApiClient.getSigner.mockResolvedValue({
                type: "device",
                locator,
                publicKey: { x: "1", y: "2" },
                transaction: { id: "tx-1", status: "success" },
            } as any);
        } else {
            mockApiClient.getSigner.mockResolvedValue({
                type: "device",
                locator,
                publicKey: { x: "1", y: "2" },
                chains: { "base-sepolia": { status: "success" } },
            } as any);
        }
    };

    // Helper: mock getSigner to return a pending EVM device signer with a signature op
    const mockGetSignerPendingSignature = (sigId = "sig-pending-1") => {
        mockApiClient.getSigner.mockResolvedValue({
            type: "device",
            locator: "device:testkey123",
            publicKey: { x: "1", y: "2" },
            chains: {
                "base-sepolia": { status: "awaiting-approval", id: sigId },
            },
        } as any);
    };

    // Helper: mock getSigner to return a pending Stellar device signer with a transaction op
    const mockGetSignerPendingTransaction = (txId = "tx-pending-1") => {
        mockApiClient.getSigner.mockResolvedValue({
            type: "device",
            locator: "device:testkey123",
            publicKey: { x: "1", y: "2" },
            transaction: {
                chainType: "stellar",
                id: txId,
                status: "pending",
                onChain: { transaction: "serialized-tx" },
            },
        } as any);
    };

    // Helper: mock getSigner to return a signer with no approval / not approved
    const mockGetSignerNotApproved = () => {
        mockApiClient.getSigner.mockResolvedValue({
            type: "device",
            locator: "device:testkey123",
            publicKey: { x: "1", y: "2" },
            chains: {},
        } as any);
    };

    // Helper: mock successful signature approval flow
    const mockSignatureApprovalSuccess = (sigId = "sig-pending-1") => {
        mockApiClient.getSignature.mockResolvedValue({
            id: sigId,
            status: "success",
            outputSignature: "0xapprovedsig",
        } as any);
    };

    // Helper: mock successful transaction approval flow
    const mockTransactionApprovalSuccess = (txId = "tx-pending-1") => {
        mockApiClient.getTransaction.mockResolvedValue({
            id: txId,
            status: "success",
            chainType: "stellar",
            onChain: {
                txEnvelope: "envelope-xdr",
                txHash: "stellar-hash",
                explorerLink: "https://stellar.explorer/tx",
            },
        } as any);
    };

    beforeEach(() => {
        vi.clearAllMocks();
        mockApiClient = createMockApiClient();
    });

    describe("early return paths", () => {
        it("skips recovery when deviceSignerApproved is already cached", async () => {
            // Use undefined status so first recover() must call getSigner to verify approval
            const deviceSigner = createDeviceSignerAdapter("device:testkey123", undefined);
            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    signer: deviceSigner,
                },
                mockApiClient as unknown as ApiClient
            );

            // First call — signer status is unknown, so it checks via API and caches the flag
            mockGetSignerApproved("base-sepolia");
            await wallet.recover();
            expect(mockApiClient.getSigner).toHaveBeenCalledTimes(1);

            // Second call — should return immediately from cache without API call
            mockApiClient.getSigner.mockClear();
            await wallet.recover();
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
        });

        it("skips recovery and reset needsRecovery when current signer is non-device type (email)", async () => {
            const emailSigner: SignerAdapter = {
                type: "email",
                status: "success",
                locator: () => "email:user@example.com" as any,
                signMessage: vi.fn(),
                signTransaction: vi.fn(),
            };
            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    signer: emailSigner,
                },
                mockApiClient as unknown as ApiClient
            );

            await wallet.recover();

            // Should not call getSigner at all — non-device signer is skipped
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
            // needsRecovery should be reset to false even on the non-device early-return path
            expect(wallet.needsRecovery()).toBe(false);
        });

        it("returns silently when no deviceSignerKeyStorage and !needsRecovery", async () => {
            // Wallet with no signer and no deviceSignerKeyStorage — needsRecovery defaults false
            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                },
                mockApiClient as unknown as ApiClient
            );

            // Flush init so any constructor-driven API calls complete first
            await new Promise((resolve) => setTimeout(resolve, 0));
            mockApiClient.getSigner.mockClear();

            // Should not throw and recover itself should not call getSigner
            await wallet.recover();
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
        });

        it("proceeds with recovery for Solana chain when backend accepts device-signer registration", async () => {
            const mockStorage = createMockDeviceKeyStorage();
            const wallet = new Wallet(
                {
                    chain: "solana",
                    address: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([] as any);

            mockApiClient.getSigner.mockResolvedValueOnce({ error: { message: "not found" } } as any);

            mockApiClient.registerSigner.mockResolvedValue({
                type: "device",
                locator: "device:mockNewKey",
                publicKey: { x: "0x01", y: "0x02" },
                transaction: { id: "tx-1", status: "pending", onChain: { transaction: "serialized-tx" } },
            } as any);

            mockApiClient.getTransaction.mockResolvedValue({
                id: "tx-1",
                status: "success",
                chainType: "solana",
                onChain: { txId: "solana-hash", explorerLink: "https://explorer.solana.com/tx/solana-hash" },
            } as any);

            mockGetSignerApproved("solana", "device:mockNewKey");

            await wallet.recover();

            expect(mockApiClient.registerSigner).toHaveBeenCalled();
            expect(wallet.signer?.type).toBe("device");
            expect(wallet.needsRecovery()).toBe(false);
        });

        describe("when a quorum member is selected with useRecoveryMethod", () => {
            const alice = { type: "external-wallet", address: "AliceMember1111111111111111111111111111111" };
            const recoveryQuorum = {
                type: "quorum",
                locator: "quorum:0d3b3f6c-2c2a-8f43-9a2e-4b6a3c5d7e8f",
                threshold: 2,
                members: [
                    { ...alice, locator: `external-wallet:${alice.address}` },
                    { type: "email", email: "bob@acme.com", locator: "email:bob@acme.com" },
                ],
            };
            const newSigner = { type: "external-wallet", address: "NewSigner444" };
            // Solana takes the members that approve a quorum's change when it is created (EDD 008).
            const approvingMembers = recoveryQuorum.members.map((member) => member.locator) as never;

            async function walletWithSelectedMember(mockStorage: ReturnType<typeof createMockDeviceKeyStorage>) {
                const wallet = new Wallet(
                    {
                        chain: "solana",
                        address: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
                        recovery: [{ type: "api-key" }, recoveryQuorum] as any,
                        options: { deviceSignerKeyStorage: mockStorage as any },
                    },
                    mockApiClient as unknown as ApiClient
                );
                vi.spyOn(wallet, "signers").mockResolvedValue([] as any);
                await wallet.useRecoveryMethod({ ...alice, onSign: vi.fn() } as any);
                mockApiClient.getTransaction.mockResolvedValue({
                    id: "tx-1",
                    status: "success",
                    chainType: "solana",
                    onChain: { txId: "solana-hash", explorerLink: "https://explorer.solana.com/tx/solana-hash" },
                } as any);
                return wallet;
            }

            const staleDevice = {
                type: "device",
                locator: "device:oldKey",
                publicKey: { x: "0x03", y: "0x04" },
                name: "Test Device",
                status: "success",
            };
            const storageWithOldDevice = () => ({
                ...createMockDeviceKeyStorage(),
                getSavedSignerLocator: vi.fn().mockResolvedValue(staleDevice.locator),
                saveSignerLocator: vi.fn().mockResolvedValue(undefined),
            });
            const registrationAwaitingQuorum = {
                type: "device",
                locator: "device:mockNewKey",
                publicKey: { x: "0x01", y: "0x02" },
                transaction: { id: "tx-1", status: "awaiting-approval" },
            };

            it("registers the device signer through the member's quorum and removes nothing while it waits", async () => {
                const mockStorage = storageWithOldDevice();
                const wallet = await walletWithSelectedMember(mockStorage);
                vi.spyOn(wallet, "signers").mockResolvedValue([staleDevice] as any);
                mockApiClient.getSigner.mockResolvedValue({ error: { message: "not found" } } as any);
                mockApiClient.registerSigner.mockResolvedValue(registrationAwaitingQuorum as any);

                await expect(wallet.recover({ approvingMembers })).resolves.toEqual({ transactionId: "tx-1" });

                expect(mockApiClient.registerSigner.mock.calls[0][1].approver).toBe(recoveryQuorum.locator);
                expect(mockApiClient.removeSigner).not.toHaveBeenCalled();
                expect(mockStorage.deleteKey).not.toHaveBeenCalled();
            });

            it("sends the member's quorum when the member is selected while the key is made", async () => {
                const mockStorage = createMockDeviceKeyStorage();
                const wallet = new Wallet(
                    {
                        chain: "solana",
                        address: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
                        recovery: [{ type: "api-key" }, recoveryQuorum] as any,
                        options: { deviceSignerKeyStorage: mockStorage as any },
                    },
                    mockApiClient as unknown as ApiClient
                );
                vi.spyOn(wallet, "signers").mockResolvedValue([] as any);
                await wallet.useRecoveryMethod({ type: "api-key" } as any);
                mockApiClient.getSigner.mockResolvedValue({ error: { message: "not found" } } as any);
                mockApiClient.registerSigner.mockResolvedValue(registrationAwaitingQuorum as any);
                let finishKey: (key: unknown) => void = () => {};
                vi.mocked(createDeviceSigner).mockImplementationOnce(
                    () => new Promise((resolve) => (finishKey = resolve)) as never
                );

                const recovering = wallet.recover({ approvingMembers });
                await vi.waitFor(() => expect(createDeviceSigner).toHaveBeenCalled());
                await wallet.useRecoveryMethod({ ...alice, onSign: vi.fn() } as any);
                finishKey({ type: "device", publicKey: { x: "0x01", y: "0x02" }, locator: "device:mockNewKey" });

                await expect(recovering).resolves.toEqual({ transactionId: "tx-1" });
                expect(mockApiClient.registerSigner.mock.calls[0][1].approver).toBe(recoveryQuorum.locator);
                expect(mockStorage.deleteKey).not.toHaveBeenCalled();
            });

            it("removes the old device signer through the member's quorum when the member is selected mid-recovery", async () => {
                const mockStorage = storageWithOldDevice();
                const wallet = new Wallet(
                    {
                        chain: "solana",
                        address: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
                        recovery: [{ type: "api-key" }, recoveryQuorum] as any,
                        options: { deviceSignerKeyStorage: mockStorage as any },
                    },
                    mockApiClient as unknown as ApiClient
                );
                vi.spyOn(wallet, "signers").mockResolvedValue([staleDevice] as any);
                await wallet.useRecoveryMethod({ type: "api-key" } as any);
                mockApiClient.getSigner.mockResolvedValue({ error: { message: "not found" } } as any);
                mockApiClient.getTransaction.mockResolvedValue({
                    id: "tx-1",
                    status: "success",
                    chainType: "solana",
                    onChain: { txId: "solana-hash", explorerLink: "https://explorer.solana.com/tx/solana-hash" },
                } as any);
                mockApiClient.removeSigner.mockResolvedValue({ id: "tx-remove", status: "awaiting-approval" } as any);
                let finishRegistration: (response: unknown) => void = () => {};
                mockApiClient.registerSigner.mockImplementationOnce(
                    () => new Promise((resolve) => (finishRegistration = resolve)) as never
                );

                const recovering = wallet.recover({ approvingMembers });
                await vi.waitFor(() => expect(mockApiClient.registerSigner).toHaveBeenCalled());
                await wallet.useRecoveryMethod({ ...alice, onSign: vi.fn() } as any);
                finishRegistration({
                    type: "device",
                    locator: "device:mockNewKey",
                    publicKey: { x: "0x01", y: "0x02" },
                    transaction: { id: "tx-1", status: "pending", onChain: { transaction: "serialized-tx" } },
                });

                // The registration was approved with api-key; the removal goes through the quorum selected since.
                await expect(recovering).resolves.toEqual({ transactionId: "tx-remove" });
                expect(mockApiClient.removeSigner.mock.calls[0][1]).toBe(staleDevice.locator);
                expect(mockApiClient.removeSigner.mock.calls[0][2]?.approver).toBe(recoveryQuorum.locator);
                expect(wallet.signer?.locator()).toBe("device:mockNewKey");
            });

            it("keeps the member selection, so the next signer change sends the member's quorum", async () => {
                const mockStorage = createMockDeviceKeyStorage();
                const wallet = await walletWithSelectedMember(mockStorage);
                mockApiClient.getSigner.mockResolvedValue({ error: { message: "not found" } } as any);
                await wallet.recover({ approvingMembers }).catch(() => undefined);
                mockApiClient.registerSigner.mockResolvedValue({
                    ...newSigner,
                    locator: `external-wallet:${newSigner.address}`,
                    transaction: { id: "tx-2", status: "awaiting-approval" },
                } as any);

                await wallet.addSigner(newSigner as any, { prepareOnly: true, approvingMembers });

                expect(mockApiClient.registerSigner.mock.calls.at(-1)?.[1].approver).toBe(recoveryQuorum.locator);
            });
        });

        it("falls back to recovery signer when backend rejects device-signer with DEVICE_SIGNER_NOT_SUPPORTED", async () => {
            const mockStorage = createMockDeviceKeyStorage();
            const wallet = new Wallet(
                {
                    chain: "solana",
                    address: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([] as any);

            mockApiClient.getSigner.mockResolvedValueOnce({ error: { message: "not found" } } as any);

            // Backend rejects device-signer registration with the stable error code.
            mockApiClient.registerSigner.mockResolvedValue({
                error: true,
                message: "Device signers are not currently supported for this Solana wallet.",
                code: "DEVICE_SIGNER_NOT_SUPPORTED",
            } as any);

            await wallet.recover();

            expect(mockApiClient.registerSigner).toHaveBeenCalled();
            // Local device key must be wiped after the backend rejects it.
            expect(mockStorage.deleteKey).toHaveBeenCalledWith("9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM");
            // Fallback completes without throwing; wallet is ready (no further recovery needed).
            expect(wallet.needsRecovery()).toBe(false);
        });

        it("caches DEVICE_SIGNER_NOT_SUPPORTED and skips registration on subsequent recover() calls", async () => {
            const mockStorage = createMockDeviceKeyStorage();
            const wallet = new Wallet(
                {
                    chain: "solana",
                    address: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([] as any);

            mockApiClient.getSigner.mockResolvedValueOnce({ error: { message: "not found" } } as any);

            mockApiClient.registerSigner.mockResolvedValue({
                error: true,
                message: "Device signers are not currently supported for this Solana wallet.",
                code: "DEVICE_SIGNER_NOT_SUPPORTED",
            } as any);

            await wallet.recover();
            expect(mockApiClient.registerSigner).toHaveBeenCalledTimes(1);

            mockApiClient.registerSigner.mockClear();
            mockApiClient.getSigner.mockClear();

            await wallet.recover();

            // Cached unsupported state — no further registration attempts.
            expect(mockApiClient.registerSigner).not.toHaveBeenCalled();
            expect(wallet.needsRecovery()).toBe(false);
        });
    });

    describe("existing device signer on wallet (this.#signer)", () => {
        it("marks approved when assembled device signer has approved status", async () => {
            const deviceSigner = createDeviceSignerAdapter("device:testkey123", "success");
            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    signer: deviceSigner,
                },
                mockApiClient as unknown as ApiClient
            );

            await wallet.recover();

            expect(wallet.signer?.type).toBe("device");
            expect(wallet.needsRecovery()).toBe(false);
            // No API calls needed — status was already approved in-memory
            expect(mockApiClient.getSigner).not.toHaveBeenCalled();
        });

        it("marks approved when assembled device signer has active status", async () => {
            const deviceSigner = createDeviceSignerAdapter("device:testkey123", "active");
            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    signer: deviceSigner,
                },
                mockApiClient as unknown as ApiClient
            );

            await wallet.recover();

            expect(wallet.needsRecovery()).toBe(false);
        });

        it("checks API and approve when signer status is not yet approved", async () => {
            const deviceSigner = createDeviceSignerAdapter("device:testkey123", undefined);
            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    signer: deviceSigner,
                },
                mockApiClient as unknown as ApiClient
            );

            mockGetSignerApproved("base-sepolia");

            await wallet.recover();

            expect(mockApiClient.getSigner).toHaveBeenCalledWith("me:evm:smart", "device:testkey123");
            expect(wallet.signer?.status).toBe("success");
            expect(wallet.needsRecovery()).toBe(false);
        });

        it("resumes pending signature approval on EVM chain", async () => {
            const deviceSigner = createDeviceSignerAdapter("device:testkey123", undefined);
            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    signer: deviceSigner,
                },
                mockApiClient as unknown as ApiClient
            );

            mockGetSignerPendingSignature("sig-resume-1");
            mockSignatureApprovalSuccess("sig-resume-1");

            await wallet.recover();

            expect(mockApiClient.getSigner).toHaveBeenCalled();
            expect(mockApiClient.getSignature).toHaveBeenCalledWith("me:evm:smart", "sig-resume-1");
            expect(wallet.signer?.status).toBe("success");
        });

        it("resumes pending Stellar device signer registration from getSigner", async () => {
            const deviceSigner = createDeviceSignerAdapter("device:stellar-device", "pending");
            const wallet = new Wallet(
                {
                    chain: "stellar",
                    address: "GCKFBEIYTKP6RCZX6LRQW2JVAVLMGGVSNESWKN7L2YGQNI2DCOHVHJVY",
                    recovery: { type: "api-key" } as any,
                    signer: deviceSigner,
                },
                mockApiClient as unknown as ApiClient
            );

            mockApiClient.getSigner.mockResolvedValue({
                type: "device",
                locator: "device:stellar-device",
                publicKey: { x: "1", y: "2" },
                transaction: {
                    chainType: "solana",
                    id: "tx-123",
                    status: "pending",
                    onChain: { transaction: "serialized-tx" },
                },
            } as any);
            mockApiClient.getTransaction.mockResolvedValue({
                id: "tx-123",
                status: "success",
                chainType: "stellar",
                onChain: {
                    txEnvelope: "envelope-xdr",
                    txHash: "stellar-hash",
                    explorerLink: "https://stellar.explorer/tx-123",
                },
            } as any);

            await wallet.recover();

            expect(mockApiClient.getSigner).toHaveBeenCalledWith("me:stellar:smart", "device:stellar-device");
            expect(mockApiClient.getTransaction).toHaveBeenCalledWith("me:stellar:smart", "tx-123");
            expect(wallet.signer?.status).toBe("success");
        });
    });

    describe("findLocalDeviceSigner path", () => {
        it("finds local device signer and mark approved", async () => {
            const mockStorage = createMockDeviceKeyStorage();
            mockStorage.hasKey.mockResolvedValue(true);

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([
                { type: "device", locator: "device:localkey456", publicKey: { x: "1", y: "2" }, status: "success" },
            ] as any);

            mockGetSignerApproved("base-sepolia", "device:localkey456");

            await wallet.recover();

            expect(mockStorage.hasKey).toHaveBeenCalledWith("localkey456");
            expect(mockApiClient.getSigner).toHaveBeenCalledWith("me:evm:smart", "device:localkey456");
            expect(wallet.signer?.type).toBe("device");
            expect(wallet.needsRecovery()).toBe(false);
        });

        it("calls mapAddressToKey after confirming signer is approved", async () => {
            const mockStorage = createMockDeviceKeyStorage();
            mockStorage.hasKey.mockResolvedValue(true);

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([
                { type: "device", locator: "device:localkey456", publicKey: { x: "1", y: "2" }, status: "success" },
            ] as any);

            mockGetSignerApproved("base-sepolia", "device:localkey456");

            await wallet.recover();

            expect(mockStorage.mapAddressToKey).toHaveBeenCalledWith(
                "0x1234567890123456789012345678901234567890",
                "localkey456"
            );
        });

        it("tolerates mapAddressToKey failure without losing signer", async () => {
            const mockStorage = createMockDeviceKeyStorage();
            mockStorage.hasKey.mockImplementation(async (key: string) => key === "localkey456");
            mockStorage.mapAddressToKey.mockRejectedValue(new Error("Storage I/O error"));

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers")
                .mockResolvedValueOnce([
                    { type: "device", locator: "device:localkey456", publicKey: { x: "1", y: "2" }, status: "success" },
                ] as any) // recover's findLocalDeviceSigner
                .mockResolvedValue([] as any); // init's resolveDeviceSignerAvailability

            mockGetSignerApproved("base-sepolia", "device:localkey456");

            await wallet.recover();

            // Signer should still be assigned despite mapAddressToKey failure
            expect(wallet.signer?.type).toBe("device");
            expect(wallet.needsRecovery()).toBe(false);
        });

        it("resumes pending operation on a found local device signer", async () => {
            const mockStorage = createMockDeviceKeyStorage();
            mockStorage.hasKey.mockResolvedValue(true);

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([
                { type: "device", locator: "device:localkey456", publicKey: { x: "1", y: "2" }, status: "pending" },
            ] as any);

            // getSigner returns pending signature
            mockApiClient.getSigner.mockResolvedValue({
                type: "device",
                locator: "device:localkey456",
                publicKey: { x: "1", y: "2" },
                chains: {
                    "base-sepolia": { status: "awaiting-approval", id: "sig-local-1" },
                },
            } as any);
            mockSignatureApprovalSuccess("sig-local-1");

            await wallet.recover();

            expect(mockApiClient.getSignature).toHaveBeenCalledWith("me:evm:smart", "sig-local-1");
            expect(wallet.signer?.type).toBe("device");
            expect(wallet.signer?.status).toBe("success");
        });

        it("skips device signers without local keys and check the next one", async () => {
            const mockStorage = createMockDeviceKeyStorage();
            // Use mockImplementation so both init and recover get consistent key-based behavior
            mockStorage.hasKey.mockImplementation(async (key: string) => key === "mykey789");

            const deviceSigners = [
                {
                    type: "device",
                    locator: "device:otherdevicekey",
                    publicKey: { x: "a", y: "b" },
                    status: "success",
                },
                { type: "device", locator: "device:mykey789", publicKey: { x: "1", y: "2" }, status: "success" },
            ];

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            // recover()'s findLocalDeviceSigner calls signers() FIRST (sync, before init's getKey
            // microtask resolves). Give it the device signers; init gets empty → needsRecovery.
            vi.spyOn(wallet, "signers")
                .mockResolvedValueOnce(deviceSigners as any) // recover's findLocalDeviceSigner
                .mockResolvedValue([] as any); // init's resolveDeviceSignerAvailability

            mockGetSignerApproved("base-sepolia", "device:mykey789");

            await wallet.recover();

            expect(mockStorage.hasKey).toHaveBeenCalledWith("otherdevicekey");
            expect(mockStorage.hasKey).toHaveBeenCalledWith("mykey789");
            expect(mockApiClient.getSigner).toHaveBeenCalledWith("me:evm:smart", "device:mykey789");
            expect(wallet.signer?.type).toBe("device");
        });

        it("continues checking when hasKey throws for one signer", async () => {
            const mockStorage = createMockDeviceKeyStorage();
            mockStorage.hasKey.mockImplementation(async (key: string) => {
                if (key === "badkey") throw new Error("Key check failed");
                return key === "goodkey";
            });

            const deviceSigners = [
                { type: "device", locator: "device:badkey", publicKey: { x: "a", y: "b" }, status: "success" },
                { type: "device", locator: "device:goodkey", publicKey: { x: "1", y: "2" }, status: "success" },
            ];

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers")
                .mockResolvedValueOnce(deviceSigners as any) // recover's findLocalDeviceSigner
                .mockResolvedValue([] as any); // init's resolveDeviceSignerAvailability

            mockGetSignerApproved("base-sepolia", "device:goodkey");

            await wallet.recover();

            expect(mockStorage.hasKey).toHaveBeenCalledTimes(2);
            expect(wallet.signer?.type).toBe("device");
        });

        it("propagates network errors from signers() instead of silently generating new key", async () => {
            const mockStorage = createMockDeviceKeyStorage();

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockRejectedValue(new Error("Network error"));

            await expect(wallet.recover()).rejects.toThrow("Network error");

            // Should NOT have tried to generate a new key
            expect(mockStorage.generateKey).not.toHaveBeenCalled();
        });

        it("ignores non-device signers when searching for local device signer", async () => {
            const mockStorage = createMockDeviceKeyStorage();

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([
                { type: "email", locator: "email:user@example.com", status: "success" },
                { type: "api-key", locator: "api-key", status: "success" },
            ] as any);

            // No device signers found — should proceed to new key generation
            // Mock registerSigner for the createDeviceSigner fallback
            mockApiClient.registerSigner.mockResolvedValue({
                type: "device",
                locator: "device:mockNewKey",
                publicKey: { x: "0x01", y: "0x02" },
                chains: { "base-sepolia": { status: "success" } },
            } as any);
            mockGetSignerApproved("base-sepolia", "device:mockNewKey");

            // hasKey should never be called since there are no device signers
            await wallet.recover();
            expect(mockStorage.hasKey).not.toHaveBeenCalled();
        });
    });

    describe("new key generation fallback (createDeviceSigner + addSigner)", () => {
        it("generates new key and register when no local device signer found", async () => {
            const mockStorage = createMockDeviceKeyStorage();

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([] as any);

            mockApiClient.registerSigner.mockResolvedValue({
                type: "device",
                locator: "device:mockNewKey",
                publicKey: { x: "0x01", y: "0x02" },
                chains: { "base-sepolia": { status: "success" } },
            } as any);
            // addSigner's getSignerState check — signer not yet registered
            mockApiClient.getSigner.mockResolvedValueOnce({ error: { message: "not found" } } as any);
            // assembleFullSigner's getSignerState — signer now approved after registration
            mockGetSignerApproved("base-sepolia", "device:mockNewKey");

            await wallet.recover();

            expect(mockApiClient.registerSigner).toHaveBeenCalled();
            expect(wallet.signer?.type).toBe("device");
            expect(wallet.signer?.status).toBe("success");
            expect(wallet.needsRecovery()).toBe(false);
        });

        it("handles 'already approved' error gracefully during addSigner", async () => {
            const mockStorage = createMockDeviceKeyStorage();

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([] as any);

            // registerSigner returns an error response with "error" field → addSigner throws
            mockApiClient.registerSigner.mockResolvedValue({
                error: true,
                message: "Delegated signer is already 'approved'",
            } as any);
            // addSigner's upfront getSigner check — signer not yet found
            mockApiClient.getSigner.mockResolvedValueOnce({ error: { message: "not found" } } as any);
            // assembleFullSigner after the catch still needs getSigner
            mockGetSignerApproved("base-sepolia", "device:mockNewKey");

            await wallet.recover();

            // Should NOT delete the key
            expect(mockStorage.deleteKey).not.toHaveBeenCalled();
            expect(wallet.signer?.type).toBe("device");
            expect(wallet.signer?.status).toBe("success");
        });

        it("deletes key and rethrows when addSigner fails with non-'already approved' error, allowing retry on next call", async () => {
            const mockStorage = createMockDeviceKeyStorage();

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([] as any);

            // registerSigner returns an error response → addSigner throws
            mockApiClient.registerSigner.mockResolvedValue({
                error: true,
                message: "Internal server error",
            } as any);

            await expect(wallet.recover()).rejects.toThrow("Failed to register signer");

            expect(mockStorage.deleteKey).toHaveBeenCalledWith("0x1234567890123456789012345678901234567890");

            // A second recover() call should retry recovery (attempt addSigner again),
            // not permanently cache a broken state as "approved".
            mockApiClient.registerSigner.mockClear();
            await expect(wallet.recover()).rejects.toThrow("Failed to register signer");
            expect(mockApiClient.registerSigner).toHaveBeenCalled();
        });

        it("preserves local key and rethrow when addSigner fails with AuthRejectedError", async () => {
            const mockStorage = createMockDeviceKeyStorage();

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([] as any);

            // In production the error comes from approveSignatureAndWait (OTP dismissed),
            // but we simulate it as a registerSigner rejection to exercise the catch block.
            mockApiClient.registerSigner.mockRejectedValue(new AuthRejectedError());

            await expect(wallet.recover()).rejects.toThrow(AuthRejectedError);

            // Local key should NOT be deleted — it will be needed to match the
            // server-side pending signer on the next recover() attempt
            expect(mockStorage.deleteKey).not.toHaveBeenCalled();
        });

        it("preserves local key and rethrow when addSigner fails with OtpValidationError", async () => {
            const mockStorage = createMockDeviceKeyStorage();

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([] as any);

            mockApiClient.registerSigner.mockRejectedValue(
                new OtpValidationError("An internal error occurred", "OTP_INVALID")
            );

            await expect(wallet.recover()).rejects.toThrow(OtpValidationError);

            // Local key should NOT be deleted — the user can retry the OTP flow
            // on the next recover() attempt without re-registering the device signer
            expect(mockStorage.deleteKey).not.toHaveBeenCalled();
        });

        it("does not false-positive on error containing 'already' and 'approved' without 'delegated signer'", async () => {
            const mockStorage = createMockDeviceKeyStorage();

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers").mockResolvedValue([] as any);

            // Simulate a JSON-stringified API response that contains "already" and "approved"
            // but is NOT the "delegated signer already approved" error
            mockApiClient.registerSigner.mockResolvedValue({
                error: true,
                message: '{"status":"already","result":"approved","error":"some other failure"}',
            } as any);

            await expect(wallet.recover()).rejects.toThrow("Failed to register signer");
            expect(mockStorage.deleteKey).toHaveBeenCalled();
        });
    });

    describe("resumePendingDeviceSignerApproval error handling", () => {
        it("preserves device signer reference on approval error (not restore null)", async () => {
            const deviceSigner = createDeviceSignerAdapter("device:testkey123", undefined);
            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    signer: deviceSigner,
                },
                mockApiClient as unknown as ApiClient
            );

            // getSigner returns a pending signature
            mockGetSignerPendingSignature("sig-fail-1");
            // But the signature approval fails
            mockApiClient.getSignature.mockResolvedValue({
                error: { message: "Signature not found" },
            } as any);

            await expect(wallet.recover()).rejects.toThrow();

            // The device signer should still be set (not null)
            expect(wallet.signer).toBe(deviceSigner);
            expect(wallet.signer?.type).toBe("device");
        });

        it("resumes pending transaction approval on Stellar chain", async () => {
            const deviceSigner = createDeviceSignerAdapter("device:stellar-device", undefined);
            const wallet = new Wallet(
                {
                    chain: "stellar",
                    address: "GCKFBEIYTKP6RCZX6LRQW2JVAVLMGGVSNESWKN7L2YGQNI2DCOHVHJVY",
                    recovery: { type: "api-key" } as any,
                    signer: deviceSigner,
                },
                mockApiClient as unknown as ApiClient
            );

            mockGetSignerPendingTransaction("tx-stellar-1");
            mockTransactionApprovalSuccess("tx-stellar-1");

            await wallet.recover();

            expect(mockApiClient.getTransaction).toHaveBeenCalledWith("me:stellar:smart", "tx-stellar-1");
            expect(wallet.signer?.status).toBe("success");
        });
    });

    describe("findLocalDeviceSigner with pending op on matched signer that fails check", () => {
        it("falls through to new key generation when local signer is not approved and has no pending op", async () => {
            const mockStorage = createMockDeviceKeyStorage();
            mockStorage.hasKey.mockImplementation(async (key: string) => key === "unapprovedkey");

            const deviceSigners = [
                {
                    type: "device",
                    locator: "device:unapprovedkey",
                    publicKey: { x: "1", y: "2" },
                    status: "pending",
                },
            ];

            const wallet = new Wallet(
                {
                    chain: "base-sepolia",
                    address: "0x1234567890123456789012345678901234567890",
                    recovery: { type: "api-key" } as any,
                    options: { deviceSignerKeyStorage: mockStorage as any },
                },
                mockApiClient as unknown as ApiClient
            );
            vi.spyOn(wallet, "signers")
                .mockResolvedValueOnce(deviceSigners as any) // recover's findLocalDeviceSigner
                .mockResolvedValue([] as any); // init's resolveDeviceSignerAvailability

            // First getSigner call (for findLocalDeviceSigner match) — not approved, no pending op
            mockApiClient.getSigner.mockResolvedValueOnce({
                type: "device",
                locator: "device:unapprovedkey",
                publicKey: { x: "1", y: "2" },
                chains: { "base-sepolia": { status: "failed" } },
            } as any);

            // Second getSigner call (addSigner's getSignerState check — signer not yet registered)
            mockApiClient.getSigner.mockResolvedValueOnce({ error: { message: "not found" } } as any);

            // Third getSigner call (for assembleFullSigner after createDeviceSigner)
            mockApiClient.getSigner.mockResolvedValueOnce({
                type: "device",
                locator: "device:mockNewKey",
                publicKey: { x: "0x01", y: "0x02" },
                chains: { "base-sepolia": { status: "success" } },
            } as any);

            // createDeviceSigner → addSigner path
            mockApiClient.registerSigner.mockResolvedValue({
                type: "device",
                locator: "device:mockNewKey",
                publicKey: { x: "0x01", y: "0x02" },
                chains: { "base-sepolia": { status: "success" } },
            } as any);

            await wallet.recover();

            // Should have attempted findLocalDeviceSigner, failed check, and fallen through
            expect(mockApiClient.registerSigner).toHaveBeenCalled();
            expect(wallet.signer?.type).toBe("device");
        });
    });
});

describe("Wallet - initDefaultSigner() server-side device signer", () => {
    it("does not attempt to auto-assemble device signer when deviceSignerKeyStorage is unavailable", async () => {
        const mockApiClient = createMockApiClient();

        // Simulate server-side: wallet has a device signer in initialSigners but no deviceSignerKeyStorage
        const wallet = new Wallet(
            {
                chain: "base-sepolia",
                address: "0x1234567890123456789012345678901234567890",
                recovery: { type: "email", email: "test@example.com" } as any,
                signers: [{ type: "device", locator: "device:testkey123", publicKey: { x: "0x1", y: "0x2" } }] as any,
                // No options.deviceSignerKeyStorage — simulates server-side
            },
            mockApiClient as unknown as ApiClient
        );

        // Wait for constructor's initDefaultSigner to complete
        await wallet.waitForInit();

        // The signer should be undefined (not auto-assembled) and no error should have been thrown
        expect(wallet.signer).toBeUndefined();
    });

    it("auto-assembles device signer via isAutoAssemblableSignerConfig when deviceSignerKeyStorage is available", async () => {
        const mockApiClient = createMockApiClient();
        const mockStorage = {
            generateKey: vi.fn().mockResolvedValue("mockPublicKeyBase64"),
            getKey: vi.fn().mockResolvedValue("testkey123"),
            hasKey: vi.fn().mockResolvedValue(true),
            mapAddressToKey: vi.fn().mockResolvedValue(undefined),
            deleteKey: vi.fn().mockResolvedValue(undefined),
            signMessage: vi.fn().mockResolvedValue({ r: "0x1", s: "0x2" }),
            getDeviceName: vi.fn().mockReturnValue("Test Device"),
            apiKey: "test-api-key",
        };

        // Mock getSigner for assembleFullSigner call
        mockApiClient.getSigner.mockResolvedValue({
            type: "device",
            locator: "device:testkey123",
            publicKey: { x: "0x1", y: "0x2" },
            chains: { "base-sepolia": { status: "success" } },
        } as any);

        // Include signers with device entry + deviceSignerKeyStorage to hit isAutoAssemblableSignerConfig("device") -> true
        const wallet = new Wallet(
            {
                chain: "base-sepolia",
                address: "0x1234567890123456789012345678901234567890",
                recovery: { type: "email", email: "test@example.com" } as any,
                signers: [{ type: "device", locator: "device:testkey123", publicKey: { x: "0x1", y: "0x2" } }] as any,
                options: { deviceSignerKeyStorage: mockStorage as any },
            },
            mockApiClient as unknown as ApiClient
        );

        // Wait for constructor's initDefaultSigner to complete
        await wallet.waitForInit();

        // The device signer should have been assembled (via initDeviceSigner)
        expect(wallet.signer).toBeDefined();
        expect(wallet.signer?.type).toBe("device");
    });
});

describe("Wallet - waitForInit()", () => {
    let mockApiClient: MockedApiClient;

    beforeEach(() => {
        vi.clearAllMocks();
        mockApiClient = createMockApiClient();
    });

    it("resolves needsRecovery accurately after waitForInit when no device key exists", async () => {
        const mockStorage = {
            generateKey: vi.fn().mockResolvedValue("mockPublicKeyBase64"),
            getKey: vi.fn().mockResolvedValue(null),
            hasKey: vi.fn().mockResolvedValue(false),
            mapAddressToKey: vi.fn().mockResolvedValue(undefined),
            deleteKey: vi.fn().mockResolvedValue(undefined),
            signMessage: vi.fn().mockResolvedValue({ r: "0x1", s: "0x2" }),
            getDeviceName: vi.fn().mockReturnValue("Test Device"),
        };

        // Mock signers() to return no device signers
        mockApiClient.getWallet.mockResolvedValue({
            type: "smart",
            address: "0x1234567890123456789012345678901234567890",
            config: {
                adminSigner: { type: "api-key", locator: "api-key" },
                delegatedSigners: [],
            },
        } as any);

        const wallet = new Wallet(
            {
                chain: "base-sepolia",
                address: "0x1234567890123456789012345678901234567890",
                recovery: { type: "api-key" } as any,
                options: { deviceSignerKeyStorage: mockStorage as any },
            },
            mockApiClient as unknown as ApiClient
        );

        // After waitForInit, needsRecovery should reflect the real state
        await wallet.waitForInit();
        expect(wallet.needsRecovery()).toBe(true);
    });

    it("resolves needsRecovery as false after waitForInit when device key exists", async () => {
        const mockStorage = {
            generateKey: vi.fn().mockResolvedValue("mockPublicKeyBase64"),
            getKey: vi.fn().mockResolvedValue("existingKeyBase64"),
            hasKey: vi.fn().mockResolvedValue(true),
            mapAddressToKey: vi.fn().mockResolvedValue(undefined),
            deleteKey: vi.fn().mockResolvedValue(undefined),
            signMessage: vi.fn().mockResolvedValue({ r: "0x1", s: "0x2" }),
            getDeviceName: vi.fn().mockReturnValue("Test Device"),
        };

        mockApiClient.getSigner.mockResolvedValue({
            type: "device",
            locator: "device:existingKeyBase64",
            publicKey: { x: "1", y: "2" },
            chains: { "base-sepolia": { status: "success" } },
        } as any);

        const wallet = new Wallet(
            {
                chain: "base-sepolia",
                address: "0x1234567890123456789012345678901234567890",
                recovery: { type: "api-key" } as any,
                options: { deviceSignerKeyStorage: mockStorage as any },
            },
            mockApiClient as unknown as ApiClient
        );

        await wallet.waitForInit();
        expect(wallet.needsRecovery()).toBe(false);
    });

    it("flags needsRecovery=true after waitForInit when local device key exists but backend signer is still pending (interrupted recover)", async () => {
        // Scenario: previous recover() ran createDeviceSigner (wrote local key) and
        // started addSigner, but the app was killed mid-approval. On restart the
        // local key resolves a locator pointing at a still-pending backend signer.
        // Without the fix, resolveDeviceSignerAvailability would leave
        // needsRecovery=false even though the signer is unusable.
        const mockStorage = {
            generateKey: vi.fn().mockResolvedValue("mockPublicKeyBase64"),
            getKey: vi.fn().mockResolvedValue("pendingKeyBase64"),
            hasKey: vi.fn().mockResolvedValue(true),
            mapAddressToKey: vi.fn().mockResolvedValue(undefined),
            deleteKey: vi.fn().mockResolvedValue(undefined),
            signMessage: vi.fn().mockResolvedValue({ r: "0x1", s: "0x2" }),
            getDeviceName: vi.fn().mockReturnValue("Test Device"),
        };

        // Backend reports the device signer as still awaiting approval
        mockApiClient.getSigner.mockResolvedValue({
            type: "device",
            locator: "device:pendingKeyBase64",
            publicKey: { x: "1", y: "2" },
            chains: { "base-sepolia": { status: "awaiting-approval", id: "sig-pending-1" } },
        } as any);

        const wallet = new Wallet(
            {
                chain: "base-sepolia",
                address: "0x1234567890123456789012345678901234567890",
                recovery: { type: "api-key" } as any,
                options: { deviceSignerKeyStorage: mockStorage as any },
            },
            mockApiClient as unknown as ApiClient
        );

        await wallet.waitForInit();

        // needsRecovery must reflect that approval is still pending
        expect(wallet.needsRecovery()).toBe(true);
        // The signer is still assembled so recover() takes the device fast-path
        // and resumes the pending operation via checkAndResumeDeviceSigner rather
        // than generating a brand-new device key.
        expect(wallet.signer?.type).toBe("device");
        expect(wallet.signer?.status).toBe("awaiting-approval");
    });
});
describe("Wallet - isSignerApproved()", () => {
    it("returns true only when signer status is success", async () => {
        const mockApiClient = createMockApiClient();
        const wallet = await createMockWallet("base-sepolia", mockApiClient);
        vi.mocked(wallet.signers).mockRestore();

        mockApiClient.getSigner
            .mockResolvedValueOnce({
                type: "email",
                email: "approved@example.com",
                address: "0xApproved",
                locator: "email:approved@example.com",
                chains: {
                    "base-sepolia": { status: "success" },
                },
            } as any)
            .mockResolvedValueOnce({
                type: "email",
                email: "pending@example.com",
                address: "0xPending",
                locator: "email:pending@example.com",
                chains: {
                    "base-sepolia": { status: "awaiting-approval", id: "sig-pending" },
                },
            } as any);

        await expect(wallet.isSignerApproved("email:approved@example.com")).resolves.toBe(true);
        await expect(wallet.isSignerApproved("email:pending@example.com")).resolves.toBe(false);
    });
});
