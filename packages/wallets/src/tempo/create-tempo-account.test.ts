import { randomBytes, randomUUID } from "node:crypto";
import { APIKeyEnvironmentPrefix, BlockchainIncludingTestnet } from "@crossmint/common-sdk-base";
import { bytesToHex } from "@noble/hashes/utils";
import { isAddressEqual, maxUint256, recoverMessageAddress } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { Transaction } from "viem/tempo";
import { afterEach, describe, expect, it, vi } from "vitest";

import { isValidChain } from "../chains/chains";
import { tempoTestnet } from "../chains/definitions/tempoTestnet";
import { deriveKeyBytes } from "../utils/server-key-derivation";
import { createTempoAccount } from "./create-tempo-account";

// Wrapped, not replaced: the zeroing test needs the exact buffer the account was built from.
vi.mock("../utils/server-key-derivation", async (importOriginal) => {
    const actual = await importOriginal<typeof import("../utils/server-key-derivation")>();
    return { ...actual, deriveKeyBytes: vi.fn(actual.deriveKeyBytes) };
});

const ENVIRONMENTS = Object.values(APIKeyEnvironmentPrefix);

function randomParams() {
    return { secret: bytesToHex(randomBytes(32)), projectId: randomUUID(), environment: "staging" as const };
}

function walletSignerAddress(secret: string, projectId: string, environment: string, label: string) {
    return privateKeyToAccount(`0x${bytesToHex(deriveKeyBytes(secret, projectId, environment, label))}`).address;
}

// Computed outside this code base; a mismatch means the derivation changed.
const REFERENCE_SECRET = "11".repeat(32);
const REFERENCE_PROJECT_ID = "00000000-0000-0000-0000-000000000000";
const REFERENCE = [
    {
        environment: "staging",
        account: "0x32DbBD614410b5886B01B7DE2c5Af5Ed071A8520",
        evmWalletSigner: "0x3e666f861DE1E033f74F1B84947fd9667CD18628",
    },
    {
        environment: "production",
        account: "0x8aaBa2d33d2Eed717EA1b7a89CC55e094e40CaD4",
        evmWalletSigner: "0x3E97b6C4667e28799038ae56F375d766E69bC0af",
    },
] as const;

afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(deriveKeyBytes).mockClear();
});

describe("createTempoAccount", () => {
    describe("when given the reference secret", () => {
        it.each(REFERENCE.flatMap((row) => ["", "xmsk1_"].map((prefix) => ({ ...row, prefix }))))(
            "derives $account in $environment (prefix '$prefix')",
            ({ environment, account, evmWalletSigner, prefix }) => {
                const params = { secret: `${prefix}${REFERENCE_SECRET}`, projectId: REFERENCE_PROJECT_ID, environment };

                expect(createTempoAccount(params).address).toBe(account);
                expect(walletSignerAddress(params.secret, REFERENCE_PROJECT_ID, environment, "evm")).toBe(
                    evmWalletSigner
                );
            }
        );
    });

    describe("when compared with the wallet signers of the same secret", () => {
        const evmChains = Object.values(BlockchainIncludingTestnet).filter(
            (chain) => isValidChain(chain) && chain !== "solana" && chain !== "stellar"
        );
        const walletSignerLabels = ["evm", ...evmChains];

        it("covers every EVM chain the SDK accepts, including the legacy Tempo labels", () => {
            expect(walletSignerLabels).toEqual(expect.arrayContaining(["evm", "tempo", "tempo-testnet", "base"]));
        });

        it.each(ENVIRONMENTS)("differs from all of them in %s", (environment) => {
            const params = { ...randomParams(), environment };
            const account = createTempoAccount(params);

            const walletSigners = walletSignerLabels.map((label) =>
                walletSignerAddress(params.secret, params.projectId, environment, label)
            );

            expect(walletSigners).not.toContain(account.address);
        });
    });

    describe("when signing a sponsored Tempo transaction", () => {
        it("names its own address as the sender, and the signature recovers to it", async () => {
            const account = createTempoAccount(randomParams());
            const target = privateKeyToAccount(`0x${bytesToHex(randomBytes(32))}`).address;

            const signed = await account.signTransaction({
                type: "tempo",
                chainId: tempoTestnet.id,
                calls: [{ to: target, data: "0x" }],
                nonce: 0,
                nonceKey: maxUint256,
                validBefore: Math.floor(Date.now() / 1000) + 120,
                gas: 500_000n,
                maxFeePerGas: 20_000_000_000n,
                maxPriorityFeePerGas: 1_000_000_000n,
                feePayer: true,
            });

            expect(signed.slice(0, 4)).toBe("0x78");
            const { from, ...unsigned } = Transaction.deserialize(signed);
            expect(isAddressEqual(from as `0x${string}`, account.address)).toBe(true);

            // The 0x78 envelope carries the sender next to the signature, so also recover it from the signature.
            const awaitingFeePayer = Transaction.deserialize(
                await Transaction.serialize({ ...unsigned, feePayerSignature: null } as never)
            );
            expect(isAddressEqual(awaitingFeePayer.from as `0x${string}`, account.address)).toBe(true);
        });
    });

    describe("when signing a login message", () => {
        it("produces an EIP-191 signature that recovers to its address", async () => {
            const account = createTempoAccount(randomParams());
            const message = `sign-in:${account.address.toLowerCase()}:${randomUUID()}`;

            const signature = await account.signMessage({ message });

            expect(await recoverMessageAddress({ message, signature })).toBe(account.address);
        });
    });

    describe("when the secret is malformed", () => {
        it.each([
            { name: "empty", secret: "" },
            { name: "one byte short", secret: "11".repeat(31) },
            { name: "one byte short with prefix", secret: `xmsk1_${"11".repeat(31)}` },
            { name: "one byte long", secret: "ab".repeat(33) },
            { name: "a typo in the first character", secret: `g${bytesToHex(randomBytes(32)).slice(1)}` },
            { name: "a typo in the last character", secret: `${bytesToHex(randomBytes(32)).slice(0, 63)}g` },
        ])("throws for $name with a message that quotes none of it", ({ secret }) => {
            // The exact text proves no part of the secret is echoed, not even the pair around a bad character.
            expect(() => createTempoAccount({ ...randomParams(), secret })).toThrow(
                new Error("Invalid secret: expected 64 hex characters, with or without the xmsk1_ prefix.")
            );
            expect(deriveKeyBytes).not.toHaveBeenCalled();
        });
    });

    describe("when the project or environment is not one the API key can carry", () => {
        it.each([
            { name: "an empty project id", projectId: "", environment: "staging" },
            { name: "a capitalised environment", projectId: randomUUID(), environment: "Staging" },
            { name: "an unknown environment", projectId: randomUUID(), environment: "mainnet" },
        ])("throws for $name instead of deriving another address", ({ projectId, environment }) => {
            const params = { ...randomParams(), projectId, environment } as Parameters<typeof createTempoAccount>[0];

            expect(() => createTempoAccount(params)).toThrow(/projectId|environment/);
            expect(deriveKeyBytes).not.toHaveBeenCalled();
        });
    });

    describe("when running in a browser", () => {
        it("throws before deriving any key", () => {
            vi.stubGlobal("window", {});

            expect(() => createTempoAccount(randomParams())).toThrow("server-side");
            expect(deriveKeyBytes).not.toHaveBeenCalled();
        });
    });

    describe("after the account is built", () => {
        it("has zeroed the derived key bytes", () => {
            createTempoAccount(randomParams());

            expect(deriveKeyBytes).toHaveBeenCalledTimes(1);
            const keyBytes = vi.mocked(deriveKeyBytes).mock.results[0].value as Uint8Array;
            expect(keyBytes).toHaveLength(32);
            expect(keyBytes.every((byte) => byte === 0)).toBe(true);
        });
    });
});
