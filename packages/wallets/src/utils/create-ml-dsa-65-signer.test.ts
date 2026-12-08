import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { Base64 } from "ox";
import { describe, expect, it } from "vitest";
import { createMlDsa65Signer } from "./create-ml-dsa-65-signer";
import { InvalidSignerError } from "./errors";

const EMPTY_CONTEXT = new Uint8Array(0);
const ML_DSA_65_SIGNATURE_BYTES = 3309;

// A Stellar approval payload: the base64 of a 32-byte auth entry preimage hash.
function randomApprovalPayload(): string {
    return Base64.fromBytes(crypto.getRandomValues(new Uint8Array(32)));
}

describe("createMlDsa65Signer", () => {
    describe("when the key pair comes from ml_dsa65.keygen()", () => {
        const keypair = ml_dsa65.keygen();
        const signer = createMlDsa65Signer(keypair);

        it("returns an ml-dsa-65 config with the public key as standard padded base64", () => {
            expect(signer.type).toBe("ml-dsa-65");
            expect(signer.publicKey).toBe(Buffer.from(keypair.publicKey).toString("base64"));
        });

        it("signs the decoded payload with the empty context", async () => {
            const payload = randomApprovalPayload();

            const signature = Base64.toBytes(await signer.onSign(payload));

            expect(signature).toHaveLength(ML_DSA_65_SIGNATURE_BYTES);
            expect(
                ml_dsa65.verify(signature, Base64.toBytes(payload), keypair.publicKey, { context: EMPTY_CONTEXT })
            ).toBe(true);
        });

        it("returns a signature that the public key of another key pair rejects", async () => {
            const payload = randomApprovalPayload();
            const otherKeypair = ml_dsa65.keygen();

            const signature = Base64.toBytes(await signer.onSign(payload));

            expect(
                ml_dsa65.verify(signature, Base64.toBytes(payload), otherKeypair.publicKey, {
                    context: EMPTY_CONTEXT,
                })
            ).toBe(false);
        });

        it("returns a signature that another payload rejects", async () => {
            const signature = Base64.toBytes(await signer.onSign(randomApprovalPayload()));

            expect(
                ml_dsa65.verify(signature, Base64.toBytes(randomApprovalPayload()), keypair.publicKey, {
                    context: EMPTY_CONTEXT,
                })
            ).toBe(false);
        });
    });

    describe("when a key has the wrong length", () => {
        const { publicKey, secretKey } = ml_dsa65.keygen();

        it.each([
            ["public key is one byte short", publicKey.slice(1), secretKey, "ML-DSA-65 public key must be 1952 bytes"],
            [
                "public key is one byte long",
                new Uint8Array(publicKey.length + 1),
                secretKey,
                "ML-DSA-65 public key must be 1952 bytes",
            ],
            ["secret key is one byte short", publicKey, secretKey.slice(1), "ML-DSA-65 secret key must be 4032 bytes"],
            [
                "secret key is one byte long",
                publicKey,
                new Uint8Array(secretKey.length + 1),
                "ML-DSA-65 secret key must be 4032 bytes",
            ],
            ["keys are swapped", secretKey, publicKey, "ML-DSA-65 public key must be 1952 bytes"],
        ])("refuses a key pair whose %s", (_case, givenPublicKey, givenSecretKey, message) => {
            expect(() => createMlDsa65Signer({ publicKey: givenPublicKey, secretKey: givenSecretKey })).toThrow(
                new InvalidSignerError(message)
            );
        });

        it("refuses a public key given as base64 text", () => {
            const keypair = { publicKey: Base64.fromBytes(publicKey) as unknown as Uint8Array, secretKey };

            expect(() => createMlDsa65Signer(keypair)).toThrow(
                new InvalidSignerError("ML-DSA-65 public key must be 1952 bytes")
            );
        });
    });
});
