import { describe, it, expect } from "vitest";
import { InvalidSignerError } from "./errors";
import { getSignerLocator, isSameSignerLocator, parseSignerLocator } from "./signer-locator";
import type { Chain } from "../chains/chains";
import type { SignerConfigForChain } from "../signers/types";
import {
    createMlDsa65ApiEntry,
    createMlDsa65TestSigner,
    createQuorumApiEntry,
    mlDsa65LocatorOf,
} from "../wallets/__tests__/test-helpers";

describe("getSignerLocator", () => {
    describe("email signer — Gmail dot normalization", () => {
        it("strips dots from gmail.com local part", () => {
            const signer = { type: "email", email: "first.last@gmail.com" } as SignerConfigForChain<Chain>;
            expect(getSignerLocator(signer)).toBe("email:firstlast@gmail.com");
        });

        it("strips multiple dots from gmail.com local part", () => {
            const signer = { type: "email", email: "f.i.r.s.t@gmail.com" } as SignerConfigForChain<Chain>;
            expect(getSignerLocator(signer)).toBe("email:first@gmail.com");
        });

        it("normalizes googlemail.com to gmail.com", () => {
            const signer = { type: "email", email: "user@googlemail.com" } as SignerConfigForChain<Chain>;
            expect(getSignerLocator(signer)).toBe("email:user@gmail.com");
        });

        it("strips dots and normalizes googlemail.com domain", () => {
            const signer = { type: "email", email: "first.last@googlemail.com" } as SignerConfigForChain<Chain>;
            expect(getSignerLocator(signer)).toBe("email:firstlast@gmail.com");
        });

        it("lowercases Gmail addresses", () => {
            const signer = { type: "email", email: "First.Last@Gmail.com" } as SignerConfigForChain<Chain>;
            expect(getSignerLocator(signer)).toBe("email:firstlast@gmail.com");
        });

        it("does not strip dots from non-Gmail domains", () => {
            const signer = { type: "email", email: "first.last@company.com" } as SignerConfigForChain<Chain>;
            expect(getSignerLocator(signer)).toBe("email:first.last@company.com");
        });

        it("lowercases non-Gmail addresses", () => {
            const signer = { type: "email", email: "First.Last@Company.Com" } as SignerConfigForChain<Chain>;
            expect(getSignerLocator(signer)).toBe("email:first.last@company.com");
        });

        it("preserves already-normalized Gmail addresses", () => {
            const signer = { type: "email", email: "noniepreggie@gmail.com" } as SignerConfigForChain<Chain>;
            expect(getSignerLocator(signer)).toBe("email:noniepreggie@gmail.com");
        });
    });

    it("returns external-wallet locator", () => {
        const signer = { type: "external-wallet", address: "0xABC" } as any;
        expect(getSignerLocator(signer)).toBe("external-wallet:0xABC");
    });

    it("returns phone locator", () => {
        const signer = { type: "phone", phone: "+1234567890" } as SignerConfigForChain<Chain>;
        expect(getSignerLocator(signer)).toBe("phone:+1234567890");
    });

    it("returns passkey locator", () => {
        const signer = { type: "passkey", id: "cred-123" } as SignerConfigForChain<Chain>;
        expect(getSignerLocator(signer)).toBe("passkey:cred-123");
    });

    it("returns api-key locator", () => {
        const signer = { type: "api-key" } as SignerConfigForChain<Chain>;
        expect(getSignerLocator(signer)).toBe("api-key");
    });

    it("returns device locator with existing locator", () => {
        const signer = { type: "device", locator: "device:0xPUBKEY" } as SignerConfigForChain<Chain>;
        expect(getSignerLocator(signer)).toBe("device:0xPUBKEY");
    });

    it("returns a quorum's own locator", () => {
        const quorum = createQuorumApiEntry();
        expect(getSignerLocator(quorum)).toBe(quorum.locator);
    });

    describe("ml-dsa-65 signer", () => {
        it("returns ml-dsa-65: and the hex sha256 of the public key", () => {
            const signer = createMlDsa65TestSigner();

            expect(getSignerLocator<"stellar">(signer)).toBe(mlDsa65LocatorOf(signer.publicKey));
        });

        it("returns the locator the API lists the same public key under", () => {
            const signer = createMlDsa65TestSigner();

            expect(getSignerLocator<"stellar">(signer)).toBe(createMlDsa65ApiEntry(signer.publicKey).locator);
        });

        it("refuses a public key the API would reject instead of naming a signer that cannot exist", () => {
            const signer = createMlDsa65TestSigner(Buffer.alloc(1951, 0xfb).toString("base64"));

            expect(() => getSignerLocator<"stellar">(signer)).toThrow(
                new InvalidSignerError(
                    "ML-DSA-65 signer requires its public key as base64 of 1952 bytes (standard alphabet, padded)"
                )
            );
        });
    });
});

describe("parseSignerLocator", () => {
    it("parses type:value format", () => {
        expect(parseSignerLocator("email:user@example.com")).toEqual({
            type: "email",
            value: "user@example.com",
        });
    });

    it("returns empty value for type-only locator", () => {
        expect(parseSignerLocator("api-key" as any)).toEqual({
            type: "api-key",
            value: "",
        });
    });
});

const EVM_CHECKSUMMED = "external-wallet:0xAbCdEf0123456789aBcDeF0123456789AbCdEf01";
const SOLANA_ADDRESS = "external-wallet:9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

describe("isSameSignerLocator", () => {
    it.each([
        { kind: "EVM external-wallet", locator: EVM_CHECKSUMMED },
        { kind: "server", locator: "server:0xAbCdEf0123456789aBcDeF0123456789AbCdEf01" },
        { kind: "bare EVM address", locator: "0xAbCdEf0123456789aBcDeF0123456789AbCdEf01" },
    ])("matches $kind locators whose address differs only in case, as the API does", ({ locator }) => {
        expect(isSameSignerLocator(locator, locator.toLowerCase())).toBe(true);
    });

    it.each([
        { kind: "Solana external-wallet", locator: SOLANA_ADDRESS },
        { kind: "email", locator: "email:Member@example.com" },
        { kind: "external-wallet whose value is not an EVM address", locator: "external-wallet:0xNotAnAddress" },
    ])("compares $kind locators exactly", ({ locator }) => {
        expect(isSameSignerLocator(locator, locator)).toBe(true);
        expect(isSameSignerLocator(locator, locator.toLowerCase())).toBe(false);
    });
});
