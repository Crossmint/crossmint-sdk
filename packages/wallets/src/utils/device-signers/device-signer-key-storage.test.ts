import { P256 } from "ox";
import { describe, expect, test } from "vitest";
import { SandboxDeviceSignerKeyStorage } from "../../testing/device-signer-sandbox";
import type { DeviceKeyAlgorithm } from "./device-keys";

const ADDRESS = "0x1234567890123456789012345678901234567890";
const MESSAGE = Buffer.alloc(32, 9).toString("base64");

function bigIntOf(bytes: Buffer): bigint {
    return BigInt(`0x${bytes.toString("hex")}`);
}

describe("DeviceSignerKeyStorage", () => {
    describe("default signature()", () => {
        test("gives r then s as 64 raw bytes that verify against the P-256 key", async () => {
            const storage = new SandboxDeviceSignerKeyStorage("sk_test");
            const publicKey = Buffer.from(await storage.generateKey({ address: ADDRESS }), "base64");

            const signature = Buffer.from(await storage.signature(ADDRESS, MESSAGE), "base64");

            expect(signature).toHaveLength(64);
            expect(
                P256.verify({
                    publicKey: {
                        prefix: 4,
                        x: bigIntOf(publicKey.subarray(1, 33)),
                        y: bigIntOf(publicKey.subarray(33)),
                    },
                    payload: `0x${Buffer.from(MESSAGE, "base64").toString("hex")}`,
                    signature: { r: bigIntOf(signature.subarray(0, 32)), s: bigIntOf(signature.subarray(32)) },
                    hash: false,
                })
            ).toBe(true);
        });

        test("rejects r and s that are not 32 bytes of hex", async () => {
            const storage = new SandboxDeviceSignerKeyStorage("sk_test");
            storage.signMessage = async () => ({ r: "0x1", s: "0x2" });

            await expect(storage.signature(ADDRESS, MESSAGE)).rejects.toThrow(/P-256 signature component/);
        });
    });

    test("lists no keys by default", async () => {
        const storage = new SandboxDeviceSignerKeyStorage("sk_test");
        await storage.generateKey({ address: ADDRESS });

        expect(await storage.publicKeys()).toEqual([]);
    });

    describe("a storage that creates only P-256 keys", () => {
        const accepted: Array<DeviceKeyAlgorithm[] | undefined> = [undefined, ["p256"], ["mlDsa65", "p256"]];
        const refused: DeviceKeyAlgorithm[][] = [["mlDsa65"], []];

        test.each(accepted.map((algorithms) => ({ algorithms })))(
            "creates a P-256 key when the request accepts $algorithms",
            async ({ algorithms }) => {
                const storage = new SandboxDeviceSignerKeyStorage("sk_test");

                const publicKey = await storage.generateKey({ address: ADDRESS, algorithms });

                expect(Buffer.from(publicKey, "base64")).toHaveLength(65);
            }
        );

        test.each(refused.map((algorithms) => ({ algorithms })))(
            "rejects a request that accepts only $algorithms",
            async ({ algorithms }) => {
                const storage = new SandboxDeviceSignerKeyStorage("sk_test");

                await expect(storage.generateKey({ address: ADDRESS, algorithms })).rejects.toThrow(
                    /creates only P-256 keys/
                );
                expect(await storage.getKey(ADDRESS)).toBeNull();
            }
        );
    });
});
