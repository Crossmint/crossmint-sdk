import { type DeviceKeyAlgorithm, joinP256Signature } from "./device-keys";

/**
 * Abstract storage interface for managing device signer key pairs.
 * Implementations handle key generation, persistence, retrieval, signing, and deletion.
 *
 * Every storage can create P-256 keys. A storage can also create ML-DSA-65 keys when the device supports them.
 * Public keys, messages, and signatures are base64 strings. The length of a public key tells you its algorithm:
 * 65 bytes for P-256 and 1952 bytes for ML-DSA-65.
 */

export type BiometricPolicy = "always" | "session" | "none";

/**
 * When a device signer key asks the user for a fingerprint, face or screen lock before it signs.
 * - `"none"` (default): the key signs with no prompt.
 * - `"always"`: every signature needs a verification.
 * - `"session"`: one verification lets the key sign for `biometricExpirationTime` seconds.
 *
 * The policy is fixed when the key is created. Keys that already exist keep their policy.
 */
export type DeviceSignerBiometricOptions =
    | { biometricPolicy?: Exclude<BiometricPolicy, "session">; biometricExpirationTime?: never }
    | { biometricPolicy: "session"; biometricExpirationTime: number };

export abstract class DeviceSignerKeyStorage {
    constructor(protected readonly apiKey: string) {}

    /**
     * Generate a new key pair and persist it.
     * @param params - Key generation parameters.
     * @param params.address - Optional wallet address to associate the key with. If omitted, the key
     *                         should be stored under a temporary identifier until {@link mapAddressToKey} is called.
     * @param params.algorithms - The algorithms that you accept, most preferred first. The storage creates a key with
     *                            the first algorithm in the list that the device supports. If omitted, the storage
     *                            creates a P-256 key. A storage that creates only P-256 keys rejects a list that does
     *                            not contain `"p256"`.
     * @returns The public key, base64-encoded: 65 bytes for P-256 (`0x04`, then x, then y) or 1952 bytes for ML-DSA-65.
     */
    abstract generateKey(params: {
        address?: string;
        algorithms?: DeviceKeyAlgorithm[];
        biometricPolicy?: Exclude<BiometricPolicy, "session">;
    }): Promise<string>;
    abstract generateKey(params: {
        address?: string;
        algorithms?: DeviceKeyAlgorithm[];
        biometricPolicy: "session";
        biometricExpirationTime: number;
    }): Promise<string>;
    abstract generateKey(params: {
        address?: string;
        algorithms?: DeviceKeyAlgorithm[];
        biometricPolicy?: BiometricPolicy;
        biometricExpirationTime?: number;
    }): Promise<string>;

    /**
     * Associate an already-generated key pair with a wallet address.
     * Used when the wallet address is not yet known at the time of key generation.
     * @param address - The wallet address to map the key to.
     * @param publicKeyBase64 - The base64-encoded public key returned by {@link generateKey}.
     */
    abstract mapAddressToKey(address: string, publicKeyBase64: string): Promise<void>;

    /**
     * Retrieve the public key for a given wallet address.
     * @param address - The wallet address whose public key to look up.
     * @returns The base64-encoded public key (P-256 or ML-DSA-65), or `null` if no key is found for the address.
     */
    abstract getKey(address: string): Promise<string | null>;

    /**
     * Get the public key of each key on this device that can sign: keys mapped to a wallet address and keys that
     * are not mapped yet.
     * The default implementation returns an empty list.
     * @returns The base64-encoded public keys.
     */
    async publicKeys(): Promise<string[]> {
        return [];
    }

    /**
     * Check if a key with the given public key exists on this device.
     * @param publicKeyBase64 - The base64-encoded public key to look for, P-256 or ML-DSA-65.
     * @returns `true` if the key exists on the device, `false` otherwise.
     */
    abstract hasKey(publicKeyBase64: string): Promise<boolean>;

    /**
     * Sign a message using the P-256 private key associated with the given wallet address.
     * An ML-DSA-65 key cannot sign with this method, because its signature has no `r` and `s`. Use {@link signature}.
     * @param address - The wallet address whose private key to sign with.
     * @param message - The message string to sign.
     * @returns The ECDSA signature split into its `r` and `s` components, each as a hex string.
     */
    abstract signMessage(address: string, message: string): Promise<{ r: string; s: string }>;

    /**
     * Sign a base64-encoded message using the key associated with the given wallet address, and get the raw signature.
     * A P-256 key signs the SHA-256 hash of the message and gives 64 bytes: r, then s.
     * An ML-DSA-65 key signs the message bytes as they are, with an empty context, and gives 3309 bytes.
     * The default implementation joins the `r` and `s` that {@link signMessage} returns. Each must be `0x` and 64 hex
     * digits.
     * @param address - The wallet address whose private key to sign with.
     * @param message - The message to sign, base64-encoded.
     * @returns The raw signature, base64-encoded.
     */
    async signature(address: string, message: string): Promise<string> {
        const { r, s } = await this.signMessage(address, message);
        return joinP256Signature(r, s);
    }

    /**
     * Delete the key pair associated with the given wallet address.
     * @param address - The wallet address whose key pair to remove.
     */
    abstract deleteKey(address: string): Promise<void>;

    /**
     * Throw an error when `algorithms` does not contain `"p256"`. Call this first in {@link generateKey} when the
     * storage creates only P-256 keys.
     * @param algorithms - The algorithms that the caller accepts. If omitted, the caller accepts P-256.
     */
    protected requireP256(algorithms: DeviceKeyAlgorithm[] | undefined): void {
        if (algorithms != null && !algorithms.includes("p256")) {
            throw new Error(
                `This device signer key storage creates only P-256 keys, but the request accepts only [${algorithms.join(", ")}]`
            );
        }
    }

    /**
     * Start any slow setup (e.g. loading an iframe) so later calls don't wait for it. Called when a wallet
     * starts loading, before its first request. Never throws; the default does nothing.
     */
    preload(): void {}

    /**
     * Get a human-readable name for this device (e.g. "MacBook Pro", "iPhone 15").
     * Used to label device signers in the API for identification purposes.
     * @returns A descriptive name for the current device.
     */
    abstract getDeviceName(): string;

    /**
     * Save the locator of the device signer that this device registered for a wallet.
     * The SDK uses this locator to remove the old signer after the device loses its key.
     * Keep the locator in storage that is separate from the key.
     * The default implementation does not save the locator.
     * @param address - The wallet address.
     * @param signerLocator - The device signer locator, in the format `device:<publicKeyBase64>`.
     */
    async saveSignerLocator(_address: string, _signerLocator: string): Promise<void> {}

    /**
     * Get the device signer locator that {@link saveSignerLocator} saved for a wallet.
     * The default implementation always returns `null`.
     * @param address - The wallet address.
     * @returns The saved locator, or `null` if the storage has no locator for the wallet.
     */
    async getSavedSignerLocator(_address: string): Promise<string | null> {
        return null;
    }

    /**
     * Save the locators of the quorum members that approve a device recovery for a wallet, or `null` to clear them.
     * On Solana a recovery quorum's request names the members that approve it; the SDK reads them back to remove the
     * old device signer on a later visit. Only member locators are saved, never keys.
     * The default implementation does not save them.
     * @param address - The wallet address.
     * @param memberLocators - The member locators, or `null` to clear them.
     */
    async saveApprovingMembers(_address: string, _memberLocators: string[] | null): Promise<void> {}

    /**
     * Get the member locators that {@link saveApprovingMembers} saved for a wallet.
     * The default implementation always returns `null`.
     * @param address - The wallet address.
     * @returns The saved member locators, or `null` if the storage has none for the wallet.
     */
    async getSavedApprovingMembers(_address: string): Promise<string[] | null> {
        return null;
    }
}
