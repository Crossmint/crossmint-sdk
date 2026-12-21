import { decodeBase64, encodeHex } from "@crossmint/client-signers-cryptography";
import type { DeviceInternalSignerConfig, DeviceSignResult, DeviceSignerLocator } from "./types";
import type { SignerAdapter } from "./types";
import type { DeviceSignerKeyStorage } from "../utils/device-signers/DeviceSignerKeyStorage";
import { parseDeviceLocator } from "../utils/device-signers/device-keys";
export class DeviceSigner implements SignerAdapter<"device"> {
    private readonly config: DeviceInternalSignerConfig;
    private readonly deviceSignerKeyStorage: DeviceSignerKeyStorage;

    constructor(config: DeviceInternalSignerConfig, deviceSignerKeyStorage: DeviceSignerKeyStorage) {
        this.config = config;
        this.deviceSignerKeyStorage = deviceSignerKeyStorage;
    }

    public type = "device" as const;

    public locator(): DeviceSignerLocator {
        return this.config.locator || ("device:" as DeviceSignerLocator);
    }

    public async signMessage(message: string): Promise<DeviceSignResult> {
        if (parseDeviceLocator(this.locator())?.kind === "publicKeyHash") {
            const signature = await this.deviceSignerKeyStorage.signature(this.config.address, message);
            return { signature: `0x${encodeHex(decodeBase64(signature))}` };
        }
        const signature = await this.deviceSignerKeyStorage.signMessage(this.config.address, message);
        return { signature };
    }

    public async signTransaction(transaction: string): Promise<DeviceSignResult> {
        return await this.signMessage(transaction);
    }
}
