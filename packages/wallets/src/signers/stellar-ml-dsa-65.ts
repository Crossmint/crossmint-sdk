import { InvalidSignerError } from "@/utils/errors";
import type { MlDsa65InternalSignerConfig, MlDsa65SignerLocator, SignerAdapter } from "./types";

export class StellarMlDsa65Signer implements SignerAdapter<"ml-dsa-65"> {
    type = "ml-dsa-65" as const;
    private readonly _locator: MlDsa65SignerLocator;
    // Absent when the config came from the API, which stores the public key only.
    private readonly onSign?: (payload: string) => Promise<string>;

    constructor(config: MlDsa65InternalSignerConfig) {
        this._locator = config.locator;
        this.onSign = config.onSign;
    }

    locator() {
        return this._locator;
    }

    async signMessage() {
        return await Promise.reject(new Error("signMessage method not implemented for stellar ML-DSA-65 signer"));
    }

    async signTransaction(payload: string) {
        if (typeof this.onSign !== "function") {
            throw new InvalidSignerError(
                "ML-DSA-65 signer has no onSign callback. Pass the signer config with its onSign callback to wallet.useSigner() or wallet.useRecoveryMethod()."
            );
        }
        return { signature: await this.onSign(payload) };
    }
}
