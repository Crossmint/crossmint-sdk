import { describe, expect, it } from "vitest";
import type { Chain, StellarChain } from "../../chains/chains";
import { InvalidSignerError, UnknownSignerTypeError } from "../../utils/errors";
import {
    createMlDsa65ApiEntry,
    createMlDsa65TestSigner,
    createQuorumApiEntry,
    mlDsa65LocatorOf,
    randomMlDsa65PublicKey,
} from "../../wallets/__tests__/test-helpers";
import type { RecoverySignerConfigForChain, SignerConfigForChain } from "../types";
import {
    type SignerDescriptorContext,
    assertSignerSupportedOnChain,
    getSignerDescriptor,
    validateSignerRegistration,
} from "./index";

const PUBLIC_KEY_ERROR = new InvalidSignerError(
    "ML-DSA-65 signer requires its public key as base64 of 1952 bytes (standard alphabet, padded)"
);
const STELLAR_ONLY_ERROR = new InvalidSignerError("ML-DSA-65 signers are supported on Stellar only");
const OTHER_CHAINS: Chain[] = ["base-sepolia", "base", "solana"];

const descriptor = getSignerDescriptor<StellarChain>("ml-dsa-65");
const CONTEXT = { chain: "stellar" } as SignerDescriptorContext<StellarChain>;

// Plain JavaScript callers, and entries read from the API, are not held to the config type.
const asConfig = (config: object) => config as unknown as SignerConfigForChain<StellarChain>;
const asRecovery = (entry: object) => entry as unknown as RecoverySignerConfigForChain<StellarChain>;

const base64OfBytes = (length: number) => Buffer.alloc(length, 0xfb).toString("base64");
const INVALID_PUBLIC_KEYS: Array<[name: string, publicKey: unknown]> = [
    ["one byte short", base64OfBytes(1951)],
    ["one byte long", base64OfBytes(1953)],
    ["in base64url", base64OfBytes(1952).replace("+", "-")],
    ["without its padding", base64OfBytes(1952).replace(/=+$/, "")],
    ["missing", undefined],
];

describe("ml-dsa-65 signer descriptor", () => {
    describe("validateConfig", () => {
        it("accepts a public key of 1,952 bytes with an onSign callback", () => {
            expect(() => descriptor.validateConfig(createMlDsa65TestSigner())).not.toThrow();
        });

        it.each(INVALID_PUBLIC_KEYS)("refuses a public key %s", (_case, publicKey) => {
            const config = asConfig({ ...createMlDsa65TestSigner(), publicKey });

            expect(() => descriptor.validateConfig(config)).toThrow(PUBLIC_KEY_ERROR);
        });

        it.each([
            ["missing", undefined],
            ["not a function", "signature"],
        ])("refuses an onSign callback that is %s", (_case, onSign) => {
            const config = asConfig({ type: "ml-dsa-65", publicKey: randomMlDsa65PublicKey(), onSign });

            expect(() => descriptor.validateConfig(config)).toThrow(
                new InvalidSignerError("ML-DSA-65 signer requires an onSign callback")
            );
        });
    });

    describe("validateRegistration", () => {
        it("accepts a public key without an onSign callback, as the key that signs can be held elsewhere", () => {
            const config = asConfig({ type: "ml-dsa-65", publicKey: randomMlDsa65PublicKey() });

            expect(() => descriptor.validateRegistration?.(config)).not.toThrow();
        });

        it.each(INVALID_PUBLIC_KEYS)("refuses a public key %s", (_case, publicKey) => {
            const config = asConfig({ ...createMlDsa65TestSigner(), publicKey });

            expect(() => descriptor.validateRegistration?.(config)).toThrow(PUBLIC_KEY_ERROR);
        });
    });

    describe("assertChainSupported", () => {
        it("accepts Stellar", () => {
            expect(() => descriptor.assertChainSupported?.("stellar")).not.toThrow();
        });

        it.each(OTHER_CHAINS)("refuses %s", (chain) => {
            expect(() => descriptor.assertChainSupported?.(chain)).toThrow(STELLAR_ONLY_ERROR);
        });
    });

    describe("buildInternalConfig", () => {
        it("adds the locator of the public key to the config", () => {
            const config = createMlDsa65TestSigner();

            expect(descriptor.buildInternalConfig(config, CONTEXT)).toEqual({
                type: "ml-dsa-65",
                publicKey: config.publicKey,
                onSign: config.onSign,
                locator: mlDsa65LocatorOf(config.publicKey),
            });
        });

        it("refuses a public key of the wrong length", () => {
            const config = asConfig({ ...createMlDsa65TestSigner(), publicKey: base64OfBytes(1951) });

            expect(() => descriptor.buildInternalConfig(config, CONTEXT)).toThrow(PUBLIC_KEY_ERROR);
        });
    });

    describe("canAutoAssemble", () => {
        it("is true for a config with its onSign callback", () => {
            expect(descriptor.canAutoAssemble(createMlDsa65TestSigner(), CONTEXT)).toBe(true);
        });

        it("is false for an entry the API listed, which has no callback", () => {
            const entry = asConfig(createMlDsa65ApiEntry(randomMlDsa65PublicKey()));

            expect(descriptor.canAutoAssemble(entry, CONTEXT)).toBe(false);
        });
    });

    describe("addSignerPayload", () => {
        it("sends the type and the public key, and never the onSign callback", () => {
            const config = createMlDsa65TestSigner();

            expect(descriptor.addSignerPayload(config, CONTEXT)).toStrictEqual({
                type: "ml-dsa-65",
                publicKey: config.publicKey,
            });
        });
    });

    describe("matchesRecovery", () => {
        it("matches the recovery method the API listed for the same public key", () => {
            const config = createMlDsa65TestSigner();
            const recovery = asRecovery(createMlDsa65ApiEntry(config.publicKey));

            expect(descriptor.matchesRecovery(config, recovery, CONTEXT)).toBe(true);
        });

        it("does not match an ML-DSA-65 recovery method with another public key", () => {
            const config = createMlDsa65TestSigner();
            const recovery = asRecovery(createMlDsa65ApiEntry(randomMlDsa65PublicKey()));

            expect(descriptor.matchesRecovery(config, recovery, CONTEXT)).toBe(false);
        });

        describe("when the recovery method is listed by its locator only", () => {
            it("matches the locator of the config's public key", () => {
                const config = createMlDsa65TestSigner();
                const recovery = asRecovery({ type: "ml-dsa-65", locator: mlDsa65LocatorOf(config.publicKey) });

                expect(descriptor.matchesRecovery(config, recovery, CONTEXT)).toBe(true);
            });

            it("does not match the locator of another public key", () => {
                const config = createMlDsa65TestSigner();
                const recovery = asRecovery({
                    type: "ml-dsa-65",
                    locator: mlDsa65LocatorOf(randomMlDsa65PublicKey()),
                });

                expect(descriptor.matchesRecovery(config, recovery, CONTEXT)).toBe(false);
            });
        });
    });

    it("replaces a matched recovery method with the caller's config, which holds the onSign callback", () => {
        expect(descriptor.adoptsRecoveryConfigOnMatch).toBe(true);
    });

    it("explains that signing needs useSigner with the onSign callback", () => {
        expect(descriptor.signerUnavailableReason()).toContain(
            "ML-DSA-65 signers require calling wallet.useSigner() with the onSign callback"
        );
    });
});

describe("assertSignerSupportedOnChain", () => {
    it("accepts ml-dsa-65 on Stellar", () => {
        expect(() => assertSignerSupportedOnChain("ml-dsa-65", "stellar")).not.toThrow();
    });

    it.each(OTHER_CHAINS)("refuses ml-dsa-65 on %s", (chain) => {
        expect(() => assertSignerSupportedOnChain("ml-dsa-65", chain)).toThrow(STELLAR_ONLY_ERROR);
    });

    it.each(["email", "phone", "passkey", "device", "api-key", "server", "external-wallet"] as const)(
        "accepts %s on a chain other than Stellar",
        (type) => {
            expect(() => assertSignerSupportedOnChain(type, "base-sepolia")).not.toThrow();
        }
    );
});

describe("validateSignerRegistration", () => {
    it("accepts an ML-DSA-65 signer on Stellar", () => {
        expect(() => validateSignerRegistration(createMlDsa65TestSigner(), "stellar")).not.toThrow();
    });

    it.each(OTHER_CHAINS)("refuses an ML-DSA-65 signer on %s", (chain) => {
        expect(() => validateSignerRegistration(createMlDsa65TestSigner(), chain)).toThrow(STELLAR_ONLY_ERROR);
    });

    it.each(INVALID_PUBLIC_KEYS)("refuses an ML-DSA-65 signer on Stellar with a public key %s", (_case, publicKey) => {
        const config = { ...createMlDsa65TestSigner(), publicKey };

        expect(() => validateSignerRegistration(config, "stellar")).toThrow(PUBLIC_KEY_ERROR);
    });

    it("names the chain first when both the chain and the public key are wrong", () => {
        const config = { ...createMlDsa65TestSigner(), publicKey: base64OfBytes(1951) };

        expect(() => validateSignerRegistration(config, "solana")).toThrow(STELLAR_ONLY_ERROR);
    });

    it("leaves a quorum to the check of its members", () => {
        expect(() => validateSignerRegistration(createQuorumApiEntry(), "base-sepolia")).not.toThrow();
    });

    it("accepts a signer type with no registration rule of its own", () => {
        const config = { type: "external-wallet", address: "0x1234567890123456789012345678901234567890" };

        expect(() => validateSignerRegistration(config, "base-sepolia")).not.toThrow();
    });

    it("refuses a signer type the SDK does not know", () => {
        expect(() => validateSignerRegistration({ type: "ml-dsa-87" }, "stellar")).toThrow(UnknownSignerTypeError);
    });
});
