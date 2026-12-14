import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { Wallet } from "../wallet";
import { createDeviceSigner } from "../../utils/device-signers/createDeviceSigner";
import { SandboxDeviceSignerKeyStorage } from "../../testing/device-signer-sandbox";
import { tryAssembleLocalDeviceSigner } from "../../signers";
import { createMockApiClient, createMockSigner } from "./test-helpers";
import type { ApiClient } from "../../api";

const WALLET_ADDRESS = "0x1234567890123456789012345678901234567890";
const MESSAGE = `0x${"cd".repeat(32)}`;
const OTHER_ADDRESS = "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd";
const PAYLOAD_HASH_BASE64 = Buffer.alloc(32, 7).toString("base64");

async function storageWithMlDsa87Key() {
    const storage = new SandboxDeviceSignerKeyStorage("sk_test", undefined, { createsMlDsa87: true });
    const publicKey = await storage.generateKey({ address: WALLET_ADDRESS, algorithms: ["mlDsa87", "p256"] });
    const locator = `device:${createHash("sha256").update(Buffer.from(publicKey, "base64")).digest("base64")}`;
    return { storage, locator };
}

function makeDeviceWallet(storage: SandboxDeviceSignerKeyStorage) {
    return new Wallet(
        {
            chain: "base-sepolia",
            address: WALLET_ADDRESS,
            recovery: { type: "api-key" },
            options: { deviceSignerKeyStorage: storage },
        },
        createMockApiClient() as unknown as ApiClient
    );
}

describe("device signer sandbox — SDK integration (no network, no real frame)", () => {
    it("creates a wallet, resolves a registered device signer, and signs", async () => {
        const storage = new SandboxDeviceSignerKeyStorage("sk_test");
        await storage.generateKey({ address: WALLET_ADDRESS });
        const wallet = makeDeviceWallet(storage);

        const descriptor = await createDeviceSigner(storage, WALLET_ADDRESS);
        await wallet.useSigner(descriptor);

        expect(wallet.signer?.type).toBe("device");

        const result = await wallet.signer!.signMessage(MESSAGE);
        expect(result.signature.r).toMatch(/^0x[0-9a-f]{64}$/);
        expect(result.signature.s).toMatch(/^0x[0-9a-f]{64}$/);
    });

    it("surfaces the storage's error when the key is absent at signing time", async () => {
        const storage = new SandboxDeviceSignerKeyStorage("sk_test");
        await storage.generateKey({ address: WALLET_ADDRESS });
        const wallet = makeDeviceWallet(storage);
        const descriptor = await createDeviceSigner(storage, WALLET_ADDRESS);
        await wallet.useSigner(descriptor);

        storage.setFailure("key-absent");

        await expect(wallet.signer!.signMessage(MESSAGE)).rejects.toThrow(/No key mapped/);
    });

    it("surfaces the storage's error when the key is present but unusable", async () => {
        const storage = new SandboxDeviceSignerKeyStorage("sk_test");
        await storage.generateKey({ address: WALLET_ADDRESS });
        const wallet = makeDeviceWallet(storage);
        const descriptor = await createDeviceSigner(storage, WALLET_ADDRESS);
        await wallet.useSigner(descriptor);

        storage.setFailure("key-unusable");

        await expect(wallet.signer!.signMessage(MESSAGE)).rejects.toThrow(/SIGNING_FAILED/);
    });

    it("surfaces the storage's error when it is unreadable at resolution time", async () => {
        const storage = new SandboxDeviceSignerKeyStorage("sk_test");
        await storage.generateKey({ address: WALLET_ADDRESS });
        const descriptor = await createDeviceSigner(storage, WALLET_ADDRESS);

        storage.setFailure("storage-unreadable");
        const wallet = makeDeviceWallet(storage);

        await expect(wallet.useSigner(descriptor)).rejects.toThrow(/unavailable/);
    });

    it("registers a brand-new device signer through the real registration call", async () => {
        const storage = new SandboxDeviceSignerKeyStorage("sk_test");
        const descriptor = await createDeviceSigner(storage);

        const registerSigner = vi.fn(async () => ({
            type: "device" as const,
            locator: descriptor.locator,
            publicKey: descriptor.publicKey,
            name: descriptor.name,
            chains: {},
        }));
        const wallet = new Wallet(
            {
                chain: "base-sepolia",
                address: WALLET_ADDRESS,
                recovery: { type: "api-key" },
                options: { deviceSignerKeyStorage: storage },
            },
            createMockApiClient({ registerSigner }) as unknown as ApiClient
        );

        const result = await wallet.addSigner(descriptor);

        expect(registerSigner).toHaveBeenCalledWith(
            wallet.walletLocator,
            expect.objectContaining({
                signer: expect.objectContaining({ type: "device", publicKey: descriptor.publicKey }),
            })
        );
        expect(result).toMatchObject({ type: "device", status: "success" });
    });

    it("rejects adding a signer with SIGNER_LIMIT_EXCEEDED once the wallet is at its cap", async () => {
        const storage = new SandboxDeviceSignerKeyStorage("sk_test");
        await storage.generateKey({ address: WALLET_ADDRESS });

        const mockApiClient = createMockApiClient({
            registerSigner: async () => ({
                error: true,
                code: "SIGNER_LIMIT_EXCEEDED",
                message: "A wallet supports at most 8 combined admin and delegated signers, got 9.",
            }),
        });
        const wallet = new Wallet(
            {
                chain: "base-sepolia",
                address: WALLET_ADDRESS,
                recovery: { type: "api-key" },
                options: { deviceSignerKeyStorage: storage },
            },
            mockApiClient as unknown as ApiClient
        );
        const descriptor = await createDeviceSigner(storage, WALLET_ADDRESS);
        await wallet.useSigner(descriptor);

        const newSigner = createMockSigner("external-wallet", "base-sepolia");

        await expect(wallet.addSigner(newSigner)).rejects.toThrow(/supports at most \d+ combined/);
    });

    describe("with an ML-DSA-87 device key", () => {
        it("selects the signer under the key's hash locator and signs with 0x and the hex of the raw signature", async () => {
            const { storage, locator } = await storageWithMlDsa87Key();
            const wallet = makeDeviceWallet(storage);

            await wallet.useSigner({ type: "device" });
            const result = await wallet.signer?.signMessage(PAYLOAD_HASH_BASE64);

            expect(wallet.signer?.locator()).toBe(locator);
            expect(result?.signature).toMatch(/^0x[0-9a-f]{9254}$/);
        });

        it("finds the local key for the hash locator through the key mapped to the wallet", async () => {
            const { storage, locator } = await storageWithMlDsa87Key();

            const signer = await tryAssembleLocalDeviceSigner("stellar", locator, WALLET_ADDRESS, storage);

            expect(signer?.locator()).toBe(locator);
        });

        it("finds no local key for the hash locator when the wallet maps another key", async () => {
            const { storage, locator } = await storageWithMlDsa87Key();
            await storage.generateKey({ address: OTHER_ADDRESS });

            const signer = await tryAssembleLocalDeviceSigner("stellar", locator, OTHER_ADDRESS, storage);

            expect(signer).toBeNull();
        });
    });
});
