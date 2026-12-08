import { describe, expect, it } from "vitest";
import type { Chain } from "../chains/chains";
import { mlDsa65LocatorOf, randomMlDsa65PublicKey } from "../wallets/__tests__/test-helpers";
import { InvalidSignerError } from "./errors";
import { assertMlDsa65Chain, mlDsa65PublicKeyBytes, mlDsa65SignerLocator } from "./ml-dsa-65";

const PUBLIC_KEY_ERROR = new InvalidSignerError(
    "ML-DSA-65 signer requires its public key as base64 of 1952 bytes (standard alphabet, padded)"
);
// `head -c 1952 /dev/zero | shasum -a 256`, computed outside the SDK.
const ZERO_PUBLIC_KEY_LOCATOR = "ml-dsa-65:77917b9816677102d29f8d1da6bf584cfaea16ff2df7b1645bd7c8a9ff1202b0";

// Every byte is 0xfb, so the base64 text is "+/v7" repeated: it holds both characters base64url spells differently.
const PUBLIC_KEY_WITH_PLUS_AND_SLASH = Buffer.alloc(1952, 0xfb).toString("base64");
const base64OfBytes = (length: number) => Buffer.alloc(length, 0xfb).toString("base64");

describe("mlDsa65PublicKeyBytes", () => {
    it("returns the 1,952 bytes of a key given as standard padded base64", () => {
        const bytes = crypto.getRandomValues(new Uint8Array(1952));

        const decoded = mlDsa65PublicKeyBytes(Buffer.from(bytes).toString("base64"));

        expect(decoded).toEqual(bytes);
    });

    it.each([
        ["is one byte short", base64OfBytes(1951)],
        ["is one byte long", base64OfBytes(1953)],
        ["is empty", ""],
        ["spells + as - (base64url)", PUBLIC_KEY_WITH_PLUS_AND_SLASH.replace("+", "-")],
        ["spells / as _ (base64url)", PUBLIC_KEY_WITH_PLUS_AND_SLASH.replace("/", "_")],
        ["has no padding", PUBLIC_KEY_WITH_PLUS_AND_SLASH.replace(/=+$/, "")],
        ["has a character outside the alphabet", `!${PUBLIC_KEY_WITH_PLUS_AND_SLASH.slice(1)}`],
        ["ends with a line break", `${PUBLIC_KEY_WITH_PLUS_AND_SLASH}\n`],
        ["is hex", Buffer.alloc(1952, 0xfb).toString("hex")],
        ["is the bytes and not their base64", new Uint8Array(1952)],
        ["is missing", undefined],
    ])("refuses a public key that %s", (_case, publicKey) => {
        expect(() => mlDsa65PublicKeyBytes(publicKey)).toThrow(PUBLIC_KEY_ERROR);
    });
});

describe("mlDsa65SignerLocator", () => {
    it("is ml-dsa-65: and the lowercase hex sha256 of the public key", () => {
        const publicKey = randomMlDsa65PublicKey();

        expect(mlDsa65SignerLocator({ publicKey })).toBe(mlDsa65LocatorOf(publicKey));
    });

    it("matches the locator of the all-zero key, hashed outside the SDK", () => {
        const publicKey = Buffer.alloc(1952).toString("base64");

        expect(mlDsa65SignerLocator({ publicKey })).toBe(ZERO_PUBLIC_KEY_LOCATOR);
    });

    it("differs for two public keys", () => {
        expect(mlDsa65SignerLocator({ publicKey: randomMlDsa65PublicKey() })).not.toBe(
            mlDsa65SignerLocator({ publicKey: randomMlDsa65PublicKey() })
        );
    });

    describe("when the signer has a public key and a locator", () => {
        it("derives the locator from the public key", () => {
            const publicKey = randomMlDsa65PublicKey();
            const otherLocator = mlDsa65LocatorOf(randomMlDsa65PublicKey());

            expect(mlDsa65SignerLocator({ publicKey, locator: otherLocator })).toBe(mlDsa65LocatorOf(publicKey));
        });

        it("refuses a public key of the wrong length", () => {
            const locator = mlDsa65LocatorOf(randomMlDsa65PublicKey());

            expect(() => mlDsa65SignerLocator({ publicKey: base64OfBytes(1951), locator })).toThrow(PUBLIC_KEY_ERROR);
        });
    });

    describe("when the signer has a locator only", () => {
        it("returns that locator", () => {
            const locator = mlDsa65LocatorOf(randomMlDsa65PublicKey());

            expect(mlDsa65SignerLocator({ locator })).toBe(locator);
        });

        it("refuses the locator of another signer type", () => {
            expect(() => mlDsa65SignerLocator({ locator: "external-wallet:GABC123" })).toThrow(
                new InvalidSignerError("ML-DSA-65 signer has neither a public key nor a locator")
            );
        });
    });

    describe("when the signer has neither", () => {
        it("is refused", () => {
            expect(() => mlDsa65SignerLocator({})).toThrow(
                new InvalidSignerError("ML-DSA-65 signer has neither a public key nor a locator")
            );
        });
    });
});

describe("assertMlDsa65Chain", () => {
    it("accepts Stellar", () => {
        expect(() => assertMlDsa65Chain("stellar")).not.toThrow();
    });

    it.each<Chain>(["base-sepolia", "base", "solana"])("refuses %s", (chain) => {
        expect(() => assertMlDsa65Chain(chain)).toThrow(
            new InvalidSignerError("ML-DSA-65 signers are supported on Stellar only")
        );
    });
});
