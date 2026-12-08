import { randomBytes } from "node:crypto";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { afterEach, describe, expect, it } from "vitest";
import {
    CrossmintWallets,
    StellarWallet,
    createCrossmint,
    createMlDsa65Signer,
    type MlDsa65SignerConfig,
    type ServerSignerConfig,
} from "@crossmint/wallets-sdk";
import { PREVIEW_API_KEY } from "../shared/client";
import {
    KILL_SWITCH_POC_ENABLED,
    PAUSED_WALLET_ERROR,
    type PauseScope,
    pause,
    unpause,
} from "./stellar-kill-switch.helpers";

const BASE_URL = process.env.CROSSMINT_BASE_URL ?? "http://localhost:3000";
const FLOW_TIMEOUT = 600_000;
const FUNDING_AMOUNT = 1;
const TRANSFER_AMOUNT = "0.01";
const TOKEN = "usdxm";

type LegacyWallet = {
    wallet: StellarWallet;
    legacyAdmin: ServerSignerConfig;
    legacyDelegated: ServerSignerConfig;
};

type MlDsa65Signers = { admin: MlDsa65SignerConfig; delegated: MlDsa65SignerConfig };

function wallets(): CrossmintWallets {
    if (PREVIEW_API_KEY == null) {
        throw new Error(
            "TESTS_PREVIEW_CROSSMINT_SERVER_API_KEY must be set to a server key of the local API's project"
        );
    }
    return CrossmintWallets.from(createCrossmint({ apiKey: PREVIEW_API_KEY, overrideBaseUrl: BASE_URL }));
}

function serverSigner(): ServerSignerConfig {
    return { type: "server", secret: `xmsk1_${randomBytes(32).toString("hex")}` };
}

// A wallet as the API creates it today (2.0.0), with a legacy admin and a legacy delegated signer, both Ed25519.
async function createLegacyWallet(): Promise<LegacyWallet> {
    const legacyAdmin = serverSigner();
    const legacyDelegated = serverSigner();
    const created = await wallets().createWallet({
        chain: "stellar",
        recoveryMethods: [legacyAdmin],
        signers: [legacyDelegated],
    });
    const wallet = StellarWallet.from(created);
    await wallet.useSigner(legacyDelegated);
    return { wallet, legacyAdmin, legacyDelegated };
}

async function createRecipientAddress(): Promise<string> {
    const recipient = await wallets().createWallet({ chain: "stellar", recoveryMethods: [serverSigner()] });
    return recipient.address;
}

// The rotation the kill switch asks for: ML-DSA-65 signers in, the legacy Ed25519 signers out.
async function rotateToMlDsa65({ wallet, legacyAdmin, legacyDelegated }: LegacyWallet): Promise<MlDsa65Signers> {
    const delegated = createMlDsa65Signer(ml_dsa65.keygen());
    const admin = createMlDsa65Signer(ml_dsa65.keygen());

    await wallet.addSigner(delegated);
    await wallet.addRecoveryMethod(admin);

    await wallet.useRecoveryMethod(admin);
    await wallet.removeSigner(legacyDelegated);
    await wallet.removeRecoveryMethod(legacyAdmin);

    await wallet.useSigner(delegated);
    return { admin, delegated };
}

function locators(entries: Array<{ locator?: string }>): string[] {
    return entries.map((entry) => entry.locator ?? "");
}

describe.runIf(KILL_SWITCH_POC_ENABLED)("Stellar kill switch (local API)", () => {
    describe("when the wallet is not paused", () => {
        it(
            "upgrades a legacy wallet, transfers, and rotates it to ML-DSA-65 signers that transfer",
            async () => {
                const legacy = await createLegacyWallet();
                const { wallet } = legacy;
                const recipient = await createRecipientAddress();
                await wallet.stagingFund(FUNDING_AMOUNT);

                const upgrade = await wallet.upgrade();
                expect(upgrade.hash).toBeDefined();

                const legacyTransfer = await wallet.send(recipient, TOKEN, TRANSFER_AMOUNT);
                expect(legacyTransfer.hash).toBeDefined();

                await rotateToMlDsa65(legacy);

                const signers = await wallet.signers();
                expect(signers.map((signer) => signer.type)).toEqual(["ml-dsa-65"]);
                expect(locators(signers)[0]).toMatch(/^ml-dsa-65:[0-9a-f]{64}$/);
                expect(wallet.recoveryMethods.map((method) => method.type)).toEqual(["ml-dsa-65"]);

                const mlDsa65Transfer = await wallet.send(recipient, TOKEN, TRANSFER_AMOUNT);
                expect(mlDsa65Transfer.hash).toBeDefined();
            },
            FLOW_TIMEOUT
        );
    });

    describe("when the wallet is paused", () => {
        let paused: PauseScope | null = null;

        afterEach(async () => {
            if (paused != null) {
                await unpause(paused);
                paused = null;
            }
        });

        async function createPausedUpgradedWallet(): Promise<LegacyWallet & { recipient: string }> {
            const legacy = await createLegacyWallet();
            const recipient = await createRecipientAddress();
            await legacy.wallet.stagingFund(FUNDING_AMOUNT);
            await legacy.wallet.upgrade();
            paused = { scope: "wallet", address: legacy.wallet.address };
            await pause(paused);
            return { ...legacy, recipient };
        }

        it(
            "refuses a transfer",
            async () => {
                const { wallet, recipient } = await createPausedUpgradedWallet();

                await expect(wallet.send(recipient, TOKEN, TRANSFER_AMOUNT)).rejects.toMatchObject({
                    apiErrorCode: PAUSED_WALLET_ERROR.code,
                });
            },
            FLOW_TIMEOUT
        );

        it(
            "still rotates the wallet to ML-DSA-65 signers",
            async () => {
                const legacy = await createPausedUpgradedWallet();

                await rotateToMlDsa65(legacy);

                const signers = await legacy.wallet.signers();
                expect(signers.map((signer) => signer.type)).toEqual(["ml-dsa-65"]);
                expect(legacy.wallet.recoveryMethods.map((method) => method.type)).toEqual(["ml-dsa-65"]);
            },
            FLOW_TIMEOUT
        );
    });
});
