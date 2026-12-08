import type { MlDsa65InternalSignerConfig, MlDsa65SignerLocator, SignerAdapter } from "./types";

export class StellarMlDsa65Signer implements SignerAdapter<"ml-dsa-65"> {
    type = "ml-dsa-65" as const;
    private readonly _locator: MlDsa65SignerLocator;
    private readonly onSign: (payload: string) => Promise<string>;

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
        return { signature: await this.onSign(payload) };
    }
}
