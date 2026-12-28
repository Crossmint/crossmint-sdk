import { APIKeyEnvironmentPrefix } from "@crossmint/common-sdk-base";
import { bytesToHex } from "@noble/hashes/utils";
import { Account } from "viem/tempo";

import { secureWipe } from "../utils/secure-wipe";
import { deriveKeyBytes } from "../utils/server-key-derivation";

// Permanent once released: a different label gives every existing account a different address.
// It must never equal a wallet signer label ("evm" or a chain name), or one key would sign for both.
const TEMPO_ACCOUNT_LABEL = "tempo-account-v1";
// Checked here because deriveKeyBytes's error for a non-hex secret quotes the characters around the bad one.
const SECRET_FORMAT = /^(xmsk1_)?[0-9a-fA-F]{64}$/;
const ENVIRONMENTS: readonly string[] = Object.values(APIKeyEnvironmentPrefix);

export type CreateTempoAccountParams = {
    /** Server signer secret, 64 hex characters, with or without the `xmsk1_` prefix. */
    secret: string;
    projectId: string;
    environment: APIKeyEnvironmentPrefix;
};

/**
 * A Tempo root account for a server-side agent, derived from a secret in the server signer format.
 *
 * It is a plain secp256k1 key, separate from every wallet signer the same secret could derive.
 * It cannot be rotated or recovered: whoever holds the secret controls it, so keep only a small balance in it
 * and use a secret that is not a signer on any wallet.
 */
export function createTempoAccount({ secret, projectId, environment }: CreateTempoAccountParams) {
    // Unlike createServerSigner, this returns an account that can sign, so it never runs in a browser.
    if (typeof window !== "undefined") {
        throw new Error("Tempo accounts can only be created from server-side code.");
    }
    if (!SECRET_FORMAT.test(secret)) {
        throw new Error("Invalid secret: expected 64 hex characters, with or without the xmsk1_ prefix.");
    }
    // Any other value derives a valid but different address, which the caller would not notice.
    if (projectId === "" || !ENVIRONMENTS.includes(environment)) {
        throw new Error(`Invalid projectId or environment: environment must be one of ${ENVIRONMENTS.join(", ")}.`);
    }

    const keyBytes = deriveKeyBytes(secret, projectId, environment, TEMPO_ACCOUNT_LABEL);
    try {
        return Account.fromSecp256k1(`0x${bytesToHex(keyBytes)}`);
    } finally {
        secureWipe(keyBytes);
    }
}
