import { Base64 } from "ox";
import { describe, expect, it, vi } from "vitest";
// The SDK entry point, as a consumer loads it: every module the package loads on import is loaded here.
import { createMlDsa65Signer } from "../index";

// Counts how many times `@noble/post-quantum/ml-dsa.js` is loaded: vitest runs the factory when a module first
// imports it, so a static import anywhere in the SDK would run it while the import above resolves.
const postQuantum = vi.hoisted(() => ({
    loads: 0,
    sign: vi.fn(() => Uint8Array.of(1, 2, 3)),
}));

vi.mock("@noble/post-quantum/ml-dsa.js", () => {
    postQuantum.loads += 1;
    return { ml_dsa65: { sign: postQuantum.sign } };
});

// One test: the load count only grows, so its steps must run in this order.
describe("@noble/post-quantum", () => {
    it("loads on the first signature of a createMlDsa65Signer key, not when the SDK loads", async () => {
        expect(postQuantum.loads).toBe(0);

        const secretKey = new Uint8Array(4032).fill(7);
        const signer = createMlDsa65Signer({ publicKey: new Uint8Array(1952), secretKey });
        expect(postQuantum.loads).toBe(0);

        const payload = Base64.fromBytes(Uint8Array.of(9, 8, 7));
        const signature = await signer.onSign(payload);

        expect(postQuantum.loads).toBe(1);
        expect(postQuantum.sign).toHaveBeenCalledExactlyOnceWith(Uint8Array.of(9, 8, 7), secretKey, {
            context: new Uint8Array(0),
        });
        expect(signature).toBe(Base64.fromBytes(Uint8Array.of(1, 2, 3)));

        await signer.onSign(payload);
        expect(postQuantum.loads).toBe(1);
    });
});
