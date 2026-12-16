import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import type { WalletLocator, WalletsApiClient } from "@crossmint/wallets-sdk";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";
import { createIntegrationApiClient } from "../shared/client";
import { externalWalletSigner, pendingMessage, type TestSigner } from "../shared/signer";
import { TEST_ADDRESSES } from "../wallets/constants";
import { approveTransaction, fundWalletAndWait } from "../wallets/test-utils";
import { expectArray, expectContract, expectErrorShape } from "./contract-assertions";
import { solanaExternalWalletSigner } from "./solana-signer";

type Locator = WalletLocator;
const EVM_CHAIN = "base-sepolia";
const TOKEN = "usdxm";
const ML_DSA_87_PUBLIC_KEY_BYTES = 2592;

describe("Heartbeat — wallets API contract (Real HTTP)", () => {
    let apiClient: WalletsApiClient;
    let evmAdmin: TestSigner;
    let evmWallet: Locator;
    let evmCreation: unknown;
    let solanaAdmin: ReturnType<typeof solanaExternalWalletSigner>;
    let solanaWallet: Locator;

    beforeAll(async () => {
        apiClient = createIntegrationApiClient();
        evmAdmin = externalWalletSigner();
        evmCreation = await apiClient.createWallet({
            chainType: "evm",
            type: "smart",
            owner: `userId:heartbeat-${Date.now()}`,
            config: { adminSigner: evmAdmin.signer },
        } as Parameters<typeof apiClient.createWallet>[0]);
        evmWallet = expectContract<{ address: string }>(evmCreation, { address: "string" }).address as Locator;

        solanaAdmin = solanaExternalWalletSigner();
        const solana = await apiClient.createWallet({
            chainType: "solana",
            type: "smart",
            owner: `userId:heartbeat-solana-${Date.now()}`,
            config: { adminSigner: solanaAdmin.signer },
        } as Parameters<typeof apiClient.createWallet>[0]);
        solanaWallet = expectContract<{ address: string }>(solana, { address: "string" }).address as Locator;
    });

    async function createdTransaction() {
        const created = await apiClient.createTransaction(evmWallet, {
            params: { calls: [{ to: evmWallet, value: "0", data: "0x" }], chain: EVM_CHAIN },
        } as Parameters<typeof apiClient.createTransaction>[1]);
        return expectContract<{ id: string; approvals: unknown }>(created, {
            id: "string",
            status: "string",
            chainType: "string",
        });
    }

    async function createdSignature() {
        const created = await apiClient.createSignature(evmWallet, {
            type: "message",
            params: { message: "heartbeat", chain: EVM_CHAIN },
        } as Parameters<typeof apiClient.createSignature>[1]);
        return expectContract<{ id: string; approvals: unknown }>(created, {
            id: "string",
            status: "string",
            type: "string",
        });
    }

    async function registeredSigner() {
        const address = privateKeyToAccount(generatePrivateKey()).address;
        const result = await apiClient.registerSigner(evmWallet, {
            signer: { type: "external-wallet", address },
            chain: EVM_CHAIN,
        } as Parameters<typeof apiClient.registerSigner>[1]);
        return expectContract<{ locator: string }>(result, { locator: "string", type: "string" });
    }

    it("createWallet", () => {
        expectContract(evmCreation, { address: "string", chainType: "string", type: "string", config: "object" });
    });

    it("getWallet", async () => {
        expectContract(await apiClient.getWallet(evmWallet), {
            address: "string",
            chainType: "string",
            type: "string",
            config: "object",
        });
    });

    it("getWallet (not found) returns the error envelope", async () => {
        expectErrorShape(await apiClient.getWallet(TEST_ADDRESSES.EVM_NON_EXISTENT as Locator));
    });

    it("createWallet with both adminSigner and recoveryMethods returns RECOVERY_ADMIN_SIGNER_CONFLICT", async () => {
        const admin = externalWalletSigner();
        const rejected = await apiClient.createWallet({
            chainType: "evm",
            type: "smart",
            owner: `userId:heartbeat-conflict-${Date.now()}`,
            config: { adminSigner: admin.signer, recoveryMethods: [admin.signer] },
        } as Parameters<typeof apiClient.createWallet>[0]);

        expectErrorShape(rejected, "RECOVERY_ADMIN_SIGNER_CONFLICT");
    });

    it("createWallet on a v2 Stellar wallet with an ML-DSA-87 device key returns DEVICE_SIGNER_KEY_TYPE_NOT_SUPPORTED", async () => {
        const mlDsa87PublicKey = `0x${randomBytes(ML_DSA_87_PUBLIC_KEY_BYTES).toString("hex")}`;
        const rejected = await apiClient.createWallet({
            chainType: "stellar",
            type: "smart",
            owner: `userId:heartbeat-ml-dsa-87-${Date.now()}`,
            config: {
                adminSigner: { type: "email", email: "heartbeat@example.com" },
                delegatedSigners: [{ signer: { type: "device", publicKey: mlDsa87PublicKey, name: "heartbeat" } }],
            },
        } as Parameters<typeof apiClient.createWallet>[0]);

        // The SDK retries wallet creation with a P-256 device key on this code.
        expectErrorShape(rejected, "DEVICE_SIGNER_KEY_TYPE_NOT_SUPPORTED");
    });

    it("createTransaction", async () => {
        await createdTransaction();
    });

    it("getTransaction", async () => {
        const { id } = await createdTransaction();
        expectContract(await apiClient.getTransaction(evmWallet, id), {
            id: "string",
            status: "string",
            chainType: "string",
        });
    });

    it("approveTransaction", async () => {
        const created = await createdTransaction();
        const approval = await evmAdmin.approval(pendingMessage(created));
        expectContract(await apiClient.approveTransaction(evmWallet, created.id, { approvals: [approval] }), {
            id: "string",
            status: "string",
        });
    });

    // The SDK reads the rejected signer's locator from this message (QuorumApprovalRejectedError). Stellar words it
    // `Invalid signature for signer <locator>` instead; this heartbeat has no Stellar wallet to check that one.
    const EVM_APPROVAL_REJECTED = /^Signature '[^']*' on the approval for signer '[^']+' is invalid/;

    it("approveTransaction signed by the wrong key names the rejected signer", async () => {
        const created = await createdTransaction();
        const wrongKey = await externalWalletSigner().approval(pendingMessage(created));

        const rejected = await apiClient.approveTransaction(evmWallet, created.id, {
            approvals: [{ signer: evmAdmin.locator, signature: wrongKey.signature }],
        });

        expectErrorShape(rejected);
        expect((rejected as { message: string }).message).toMatch(EVM_APPROVAL_REJECTED);
    });

    it("approveTransaction with a malformed signature names the rejected signer", async () => {
        const created = await createdTransaction();

        const rejected = await apiClient.approveTransaction(evmWallet, created.id, {
            approvals: [{ signer: evmAdmin.locator, signature: "0xdeadbeef" }],
        });

        expectErrorShape(rejected);
        expect((rejected as { message: string }).message).toMatch(EVM_APPROVAL_REJECTED);
    });

    it("getTransactions", async () => {
        const result = expectContract<{ transactions: unknown }>(await apiClient.getTransactions(evmWallet), {
            transactions: "object",
        });
        expectArray(result.transactions, "transactions");
    });

    it("createSignature", async () => {
        await createdSignature();
    });

    it("getSignature", async () => {
        const { id } = await createdSignature();
        expectContract(await apiClient.getSignature(evmWallet, id), { id: "string", status: "string", type: "string" });
    });

    it("approveSignature", async () => {
        const created = await createdSignature();
        const approval = await evmAdmin.approval(pendingMessage(created));
        expectContract(await apiClient.approveSignature(evmWallet, created.id, { approvals: [approval] }), {
            id: "string",
            status: "string",
        });
    });

    it("fundWallet", async () => {
        const result = await apiClient.fundWallet(evmWallet, {
            amount: 1,
            token: TOKEN,
            chain: EVM_CHAIN,
        } as Parameters<typeof apiClient.fundWallet>[1]);
        expectContract(result, { txId: "string" });
    });

    it("getBalance", async () => {
        await fundWalletAndWait(apiClient, evmWallet, 1, TOKEN, EVM_CHAIN);
        const balances = expectArray<{ symbol: string; amount: string }>(
            await apiClient.getBalance(evmWallet, {
                chains: [EVM_CHAIN] as Parameters<typeof apiClient.getBalance>[1]["chains"],
                tokens: [TOKEN],
            }),
            "balances"
        );
        const entry = balances.find((balance) => balance.symbol === TOKEN);
        expectContract(entry, { symbol: "string", amount: "string" });
    });

    it("send", async () => {
        await fundWalletAndWait(apiClient, evmWallet, 1, TOKEN, EVM_CHAIN);
        const recipient = privateKeyToAccount(generatePrivateKey()).address;
        expectContract(await apiClient.send(evmWallet, `${EVM_CHAIN}:${TOKEN}`, { recipient, amount: "0.01" }), {
            id: "string",
            status: "string",
        });
    });

    it("getTransfers", async () => {
        const result = expectContract<{ data: unknown }>(
            await apiClient.getTransfers(evmWallet, {
                chain: EVM_CHAIN as Parameters<typeof apiClient.getTransfers>[1]["chain"],
                tokens: TOKEN,
                status: "successful",
            }),
            { data: "object" }
        );
        expectArray(result.data, "transfers");
    });

    it("registerSigner", async () => {
        await registeredSigner();
    });

    it("getSigner", async () => {
        const { locator } = await registeredSigner();
        expectContract(await apiClient.getSigner(evmWallet, locator), { locator: "string", type: "string" });
    });

    it("removeSigner", async () => {
        const { locator } = await registeredSigner();
        const result = await apiClient.removeSigner(evmWallet, locator, {
            chain: EVM_CHAIN,
        } as Parameters<typeof apiClient.removeSigner>[2]);
        expectContract(result, { id: "string", status: "string" });
    });

    it("registerRecoveryMethod", async () => {
        const result = await apiClient.registerRecoveryMethod(solanaWallet, {
            recoveryMethods: solanaExternalWalletSigner().signer,
            approver: solanaAdmin.locator,
        } as Parameters<typeof apiClient.registerRecoveryMethod>[1]);
        const body = expectContract<{ tx: unknown }>(result, { tx: "object" });
        expectContract(body.tx, { id: "string" });
    });

    it("removeRecoveryMethod", async () => {
        const second = solanaExternalWalletSigner();
        const registered = await apiClient.registerRecoveryMethod(solanaWallet, {
            recoveryMethods: second.signer,
            approver: solanaAdmin.locator,
        } as Parameters<typeof apiClient.registerRecoveryMethod>[1]);
        const { tx } = expectContract<{ tx: { id: string } }>(registered, { tx: "object" });
        const installed = await approveTransaction(
            apiClient,
            solanaWallet,
            tx.id,
            solanaAdmin as unknown as TestSigner
        );
        expect(installed.status).toBe("success");

        const result = await apiClient.removeRecoveryMethod(solanaWallet, second.locator, {
            approver: solanaAdmin.locator,
        } as Parameters<typeof apiClient.removeRecoveryMethod>[2]);
        expectContract(result, { id: "string" });
    }, 120_000);

    it("removeRecoveryMethod of the wallet's only recovery method returns LAST_RECOVERY_SIGNER", async () => {
        const only = externalWalletSigner();
        const created = await apiClient.createWallet({
            chainType: "evm",
            type: "smart",
            owner: `userId:heartbeat-last-recovery-${Date.now()}`,
            config: { adminSigner: only.signer },
        } as Parameters<typeof apiClient.createWallet>[0]);
        const { address } = expectContract<{ address: string }>(created, { address: "string" });

        const rejected = await apiClient.removeRecoveryMethod(address as Locator, only.locator, {
            chain: EVM_CHAIN,
            approver: only.locator,
        } as Parameters<typeof apiClient.removeRecoveryMethod>[2]);

        // The SDK maps this code to QuorumRequestError.
        expectErrorShape(rejected, "LAST_RECOVERY_SIGNER");
    });

    it.fails("getNfts (known broken: the SDK calls a route the API does not serve)", async () => {
        expectContract(await apiClient.getNfts({ address: evmWallet, chain: EVM_CHAIN, page: 1, perPage: 1 }), {});
    });
});
