import { createHash, randomBytes } from "node:crypto";
import { describe, expect, test } from "vitest";
import { SandboxDeviceSignerKeyStorage } from "../../testing/device-signer-sandbox";
import { createDeviceSigner } from "./createDeviceSigner";
import type { DeviceSignerKeyStorage } from "./DeviceSignerKeyStorage";

const ADDRESS = "0x1234567890123456789012345678901234567890";

function storageHolding(key: Buffer): DeviceSignerKeyStorage {
    return {
        getKey: async () => key.toString("base64"),
        getDeviceName: () => "Test Device",
    } as unknown as DeviceSignerKeyStorage;
}

describe("createDeviceSigner", () => {
    test("gives a P-256 key's x and y and a locator with the whole key", async () => {
        const x = randomBytes(32);
        const y = randomBytes(32);
        const key = Buffer.concat([Buffer.from([0x04]), x, y]);

        const signer = await createDeviceSigner(storageHolding(key), ADDRESS);

        expect(signer.publicKey).toEqual({ x: `0x${x.toString("hex")}`, y: `0x${y.toString("hex")}` });
        expect(signer.locator).toBe(`device:${key.toString("base64")}`);
    });

    test("gives an ML-DSA-87 key as 0x hex and a locator with the SHA-256 hash of the key", async () => {
        const key = randomBytes(2592);

        const signer = await createDeviceSigner(storageHolding(key), ADDRESS);

        expect(signer.publicKey).toBe(`0x${key.toString("hex")}`);
        expect(signer.locator).toBe(`device:${createHash("sha256").update(key).digest("base64")}`);
    });

    test.each([
        { key: "64 bytes", bytes: randomBytes(64) },
        { key: "65 bytes without the 0x04 prefix", bytes: Buffer.concat([Buffer.from([0x02]), randomBytes(64)]) },
        { key: "an ML-DSA-65 key (1952 bytes)", bytes: randomBytes(1952) },
    ])("rejects $key", async ({ bytes }) => {
        await expect(createDeviceSigner(storageHolding(bytes), ADDRESS)).rejects.toThrow(
            /Unsupported device signer public key/
        );
    });

    test("creates a P-256 key when the storage holds no key for the address, even if it can create ML-DSA-87 keys", async () => {
        const storage = new SandboxDeviceSignerKeyStorage("sk_test", undefined, { createsMlDsa87: true });

        const signer = await createDeviceSigner(storage, ADDRESS);

        expect(signer.publicKey).toEqual({
            x: expect.stringMatching(/^0x[0-9a-f]{64}$/),
            y: expect.stringMatching(/^0x[0-9a-f]{64}$/),
        });
    });
});
