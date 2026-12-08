import { beforeEach, describe, expect, it, vi, type MockedFunction } from "vitest";
import type { ApiClient, GetWalletSuccessResponse } from "../api";
import type { Chain } from "../chains/chains";
import { InvalidSignerError, WalletCreationError } from "../utils/errors";
import type { WalletCreateArgs } from "./types";
import { WalletFactory } from "./wallet-factory";
import {
    createMlDsa65ApiEntry,
    createMlDsa65TestSigner,
    createMockApiClient,
    mlDsa65LocatorOf,
    randomMlDsa65PublicKey,
    type MockedApiClient,
} from "./__tests__/test-helpers";

const STELLAR_ADDRESS = "GCKFBEIYTKP6RCZX6LRQW2JVAVLMGGVSNESWKN7L2YGQNI2DCOHVHJVY";
const STELLAR_ONLY_ERROR = new InvalidSignerError("ML-DSA-65 signers are supported on Stellar only");
const PUBLIC_KEY_ERROR = new InvalidSignerError(
    "ML-DSA-65 signer requires its public key as base64 of 1952 bytes (standard alphabet, padded)"
);
const OTHER_CHAINS: Chain[] = ["base-sepolia", "solana"];

const base64OfBytes = (length: number) => Buffer.alloc(length, 0xfb).toString("base64");
const INVALID_PUBLIC_KEYS: Array<[name: string, publicKey: unknown]> = [
    ["one byte short", base64OfBytes(1951)],
    ["one byte long", base64OfBytes(1953)],
    ["in base64url", base64OfBytes(1952).replace("+", "-")],
    ["missing", undefined],
];

type FactoryApiClient = MockedApiClient & {
    projectId: string;
    crossmint: { projectId: string };
    createWallet: MockedFunction<ApiClient["createWallet"]>;
};

// A Stellar smart wallet as the API returns it: every signer by its public key and locator, no callback.
const stellarWalletResponse = (recoveryMethods: object[], delegatedSigners: object[] = []) =>
    ({
        chainType: "stellar",
        type: "smart",
        address: STELLAR_ADDRESS,
        config: { adminSigner: recoveryMethods[0], recoveryMethods, delegatedSigners },
        createdAt: Date.now(),
    }) as unknown as GetWalletSuccessResponse;

describe("WalletFactory with ML-DSA-65 signers", () => {
    let apiClient: FactoryApiClient;
    let walletFactory: WalletFactory;

    beforeEach(() => {
        apiClient = {
            ...createMockApiClient(),
            projectId: "test-project",
            crossmint: { projectId: "test-project" },
            createWallet: vi.fn(),
        };
        walletFactory = new WalletFactory(apiClient as unknown as ApiClient);
    });

    describe("getWallet", () => {
        describe("when the wallet has two ML-DSA-65 recovery methods", () => {
            it("gives each recovery method the caller's config with the same public key, whatever the order", async () => {
                const first = createMlDsa65TestSigner();
                const second = createMlDsa65TestSigner();
                apiClient.getWallet.mockResolvedValue(
                    stellarWalletResponse([
                        createMlDsa65ApiEntry(first.publicKey),
                        createMlDsa65ApiEntry(second.publicKey),
                    ])
                );
                const args: WalletCreateArgs<"stellar"> = { chain: "stellar", recoveryMethods: [second, first] };

                const wallet = await walletFactory.getWallet(args);

                expect(wallet.recoveryMethods).toHaveLength(2);
                expect(wallet.recoveryMethods[0]).toBe(first);
                expect(wallet.recoveryMethods[1]).toBe(second);
            });

            it("keeps the API's entry for the recovery method whose key the caller did not pass", async () => {
                const firstEntry = createMlDsa65ApiEntry(randomMlDsa65PublicKey());
                const second = createMlDsa65TestSigner();
                apiClient.getWallet.mockResolvedValue(
                    stellarWalletResponse([firstEntry, createMlDsa65ApiEntry(second.publicKey)])
                );
                const args: WalletCreateArgs<"stellar"> = { chain: "stellar", recoveryMethods: [second] };

                const wallet = await walletFactory.getWallet(args);

                expect(wallet.recoveryMethods[0]).toEqual(firstEntry);
                expect(wallet.recoveryMethods[1]).toBe(second);
            });
        });

        describe("when the wallet has an ML-DSA-65 recovery method with another public key only", () => {
            it("refuses the caller's ML-DSA-65 recovery method", async () => {
                apiClient.getWallet.mockResolvedValue(
                    stellarWalletResponse([createMlDsa65ApiEntry(randomMlDsa65PublicKey())])
                );
                const args: WalletCreateArgs<"stellar"> = {
                    chain: "stellar",
                    recoveryMethods: [createMlDsa65TestSigner()],
                };

                await expect(walletFactory.getWallet(args)).rejects.toThrow(
                    new WalletCreationError(
                        "The ML-DSA-65 recovery method does not match any of the existing wallet's ML-DSA-65 recovery methods: its public key is different"
                    )
                );
            });
        });

        describe("when the wallet has no ML-DSA-65 recovery method", () => {
            it("refuses the caller's ML-DSA-65 recovery method", async () => {
                apiClient.getWallet.mockResolvedValue(
                    stellarWalletResponse([
                        { type: "external-wallet", address: "GLEGACY", locator: "external-wallet:GLEGACY" },
                    ])
                );
                const args: WalletCreateArgs<"stellar"> = {
                    chain: "stellar",
                    recoveryMethods: [createMlDsa65TestSigner()],
                };

                await expect(walletFactory.getWallet(args)).rejects.toThrow(
                    new WalletCreationError(
                        "The wallet recovery signer type does not match the existing wallet's recovery signer type"
                    )
                );
            });
        });

        describe("when the caller passes a delegated ML-DSA-65 signer", () => {
            it("accepts the signer the wallet lists under the locator of its public key", async () => {
                const admin = createMlDsa65TestSigner();
                const delegated = createMlDsa65TestSigner();
                apiClient.getWallet.mockResolvedValue(
                    stellarWalletResponse(
                        [createMlDsa65ApiEntry(admin.publicKey)],
                        [createMlDsa65ApiEntry(delegated.publicKey)]
                    )
                );
                const args: WalletCreateArgs<"stellar"> = {
                    chain: "stellar",
                    recoveryMethods: [admin],
                    signers: [delegated],
                };

                const wallet = await walletFactory.getWallet(args);

                expect(wallet.recoveryMethods).toEqual([admin]);
            });

            it("refuses a signer whose public key the wallet does not list", async () => {
                const admin = createMlDsa65TestSigner();
                const listed = createMlDsa65ApiEntry(randomMlDsa65PublicKey());
                apiClient.getWallet.mockResolvedValue(
                    stellarWalletResponse([createMlDsa65ApiEntry(admin.publicKey)], [listed])
                );
                const args: WalletCreateArgs<"stellar"> = {
                    chain: "stellar",
                    recoveryMethods: [admin],
                    signers: [createMlDsa65TestSigner()],
                };

                await expect(walletFactory.getWallet(args)).rejects.toThrow(
                    `Signer 'ml-dsa-65' does not exist in wallet "${STELLAR_ADDRESS}". Available signers: ${listed.locator}.`
                );
            });
        });

        it.each(OTHER_CHAINS)("refuses an ML-DSA-65 recovery method on %s before any request", async (chain) => {
            const args = { chain, recoveryMethods: [createMlDsa65TestSigner()] } as never;

            await expect(walletFactory.getWallet(args)).rejects.toThrow(STELLAR_ONLY_ERROR);
            expect(apiClient.getWallet).not.toHaveBeenCalled();
        });

        it.each(OTHER_CHAINS)("refuses a delegated ML-DSA-65 signer on %s before any request", async (chain) => {
            const args = { chain, signers: [createMlDsa65TestSigner()] } as never;

            await expect(walletFactory.getWallet(args)).rejects.toThrow(STELLAR_ONLY_ERROR);
            expect(apiClient.getWallet).not.toHaveBeenCalled();
        });

        it.each(INVALID_PUBLIC_KEYS)(
            "refuses a recovery method with a public key %s before any request",
            async (_case, publicKey) => {
                const args = {
                    chain: "stellar",
                    recoveryMethods: [{ ...createMlDsa65TestSigner(), publicKey }],
                } as never;

                await expect(walletFactory.getWallet(args)).rejects.toThrow(PUBLIC_KEY_ERROR);
                expect(apiClient.getWallet).not.toHaveBeenCalled();
            }
        );
    });

    describe("createWallet", () => {
        it("sends each ML-DSA-65 recovery method and signer as its type and public key, without the onSign callback", async () => {
            const admin = createMlDsa65TestSigner();
            const delegated = createMlDsa65TestSigner();
            apiClient.createWallet.mockResolvedValue(
                stellarWalletResponse(
                    [createMlDsa65ApiEntry(admin.publicKey)],
                    [createMlDsa65ApiEntry(delegated.publicKey)]
                )
            );

            const wallet = await walletFactory.createWallet({
                chain: "stellar",
                recoveryMethods: [admin],
                signers: [delegated],
            });

            expect(apiClient.createWallet).toHaveBeenCalledExactlyOnceWith({
                type: "smart",
                chainType: "stellar",
                config: {
                    recoveryMethods: [{ type: "ml-dsa-65", publicKey: admin.publicKey }],
                    delegatedSigners: [{ signer: { type: "ml-dsa-65", publicKey: delegated.publicKey } }],
                },
            });
            expect(wallet.recoveryMethods).toEqual([admin]);
            expect(wallet.recoveryMethods[0]).toBe(admin);
            expect(admin.onSign).not.toHaveBeenCalled();
            expect(delegated.onSign).not.toHaveBeenCalled();
        });

        it("sends a single ML-DSA-65 recovery method under adminSigner", async () => {
            const admin = createMlDsa65TestSigner();
            apiClient.createWallet.mockResolvedValue(stellarWalletResponse([createMlDsa65ApiEntry(admin.publicKey)]));

            await walletFactory.createWallet({ chain: "stellar", recovery: admin });

            expect(apiClient.createWallet).toHaveBeenCalledExactlyOnceWith({
                type: "smart",
                chainType: "stellar",
                config: { adminSigner: { type: "ml-dsa-65", publicKey: admin.publicKey }, delegatedSigners: [] },
            });
        });

        it("activates the single ML-DSA-65 recovery method as the wallet's signer, under its locator", async () => {
            const admin = createMlDsa65TestSigner();
            apiClient.createWallet.mockResolvedValue(stellarWalletResponse([createMlDsa65ApiEntry(admin.publicKey)]));

            const wallet = await walletFactory.createWallet({ chain: "stellar", recoveryMethods: [admin] });

            expect(wallet.signer?.type).toBe("ml-dsa-65");
            expect(wallet.signer?.locator()).toBe(mlDsa65LocatorOf(admin.publicKey));
        });

        it.each(OTHER_CHAINS)("refuses an ML-DSA-65 recovery method on %s before any request", async (chain) => {
            const onWalletCreationStart = vi.fn();
            const args = {
                chain,
                recoveryMethods: [createMlDsa65TestSigner()],
                options: { callbacks: { onWalletCreationStart } },
            } as never;

            await expect(walletFactory.createWallet(args)).rejects.toThrow(STELLAR_ONLY_ERROR);
            expect(onWalletCreationStart).not.toHaveBeenCalled();
            expect(apiClient.createWallet).not.toHaveBeenCalled();
        });

        it.each(OTHER_CHAINS)("refuses a delegated ML-DSA-65 signer on %s before any request", async (chain) => {
            const args = {
                chain,
                recoveryMethods: [{ type: "external-wallet", address: "RecoveryAddress123" }],
                signers: [createMlDsa65TestSigner()],
            } as never;

            await expect(walletFactory.createWallet(args)).rejects.toThrow(STELLAR_ONLY_ERROR);
            expect(apiClient.createWallet).not.toHaveBeenCalled();
        });

        it.each(INVALID_PUBLIC_KEYS)(
            "refuses a recovery method with a public key %s before any request",
            async (_case, publicKey) => {
                const args = {
                    chain: "stellar",
                    recoveryMethods: [{ ...createMlDsa65TestSigner(), publicKey }],
                } as never;

                await expect(walletFactory.createWallet(args)).rejects.toThrow(PUBLIC_KEY_ERROR);
                expect(apiClient.createWallet).not.toHaveBeenCalled();
            }
        );

        it.each(INVALID_PUBLIC_KEYS)(
            "refuses a delegated signer with a public key %s before any request",
            async (_case, publicKey) => {
                const args = {
                    chain: "stellar",
                    recoveryMethods: [createMlDsa65TestSigner()],
                    signers: [{ ...createMlDsa65TestSigner(), publicKey }],
                } as never;

                await expect(walletFactory.createWallet(args)).rejects.toThrow(PUBLIC_KEY_ERROR);
                expect(apiClient.createWallet).not.toHaveBeenCalled();
            }
        );
    });
});
