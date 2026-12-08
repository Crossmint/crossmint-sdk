import type { Chain } from "../../chains/chains";
import { UnknownSignerTypeError } from "../../utils/errors";
import type { SignerConfigForChain } from "../types";
import { apiKeySignerDescriptor } from "./api-key";
import { deviceSignerDescriptor } from "./device";
import { emailSignerDescriptor } from "./email";
import { externalWalletSignerDescriptor } from "./external-wallet";
import { mlDsa65SignerDescriptor } from "./ml-dsa-65";
import { passkeySignerDescriptor } from "./passkey";
import { phoneSignerDescriptor } from "./phone";
import { serverSignerDescriptor } from "./server";
import type { SignerDescriptor } from "./types";

export type { SignerDescriptor, SignerDescriptorContext } from "./types";

export function getSignerDescriptor<C extends Chain>(type: SignerDescriptor["type"]): SignerDescriptor<C> {
    switch (type) {
        case "email":
            return emailSignerDescriptor as SignerDescriptor<C>;
        case "phone":
            return phoneSignerDescriptor as SignerDescriptor<C>;
        case "passkey":
            return passkeySignerDescriptor as SignerDescriptor<C>;
        case "device":
            return deviceSignerDescriptor as SignerDescriptor<C>;
        case "api-key":
            return apiKeySignerDescriptor as SignerDescriptor<C>;
        case "server":
            return serverSignerDescriptor as SignerDescriptor<C>;
        case "external-wallet":
            return externalWalletSignerDescriptor as SignerDescriptor<C>;
        case "ml-dsa-65":
            return mlDsa65SignerDescriptor as SignerDescriptor<C>;
        default:
            throw new UnknownSignerTypeError(`Unknown signer type: ${type}`);
    }
}

/** Refuses a signer type the chain cannot hold (`ml-dsa-65` anywhere but Stellar). */
export function assertSignerSupportedOnChain(type: SignerDescriptor["type"], chain: Chain): void {
    getSignerDescriptor(type).assertChainSupported?.(chain);
}

/** What a signer config must pass before any request registers it: its chain, then the fields the API stores. */
export function validateSignerRegistration(config: { type: string }, chain: Chain): void {
    // A quorum has no descriptor: `toQuorumMemberInput` checks each of its members.
    if (config.type === "quorum") {
        return;
    }
    const descriptor = getSignerDescriptor(config.type as SignerDescriptor["type"]);
    descriptor.assertChainSupported?.(chain);
    descriptor.validateRegistration?.(config as SignerConfigForChain<Chain>);
}
