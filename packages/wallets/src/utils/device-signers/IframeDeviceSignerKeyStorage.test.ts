// @vitest-environment jsdom
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IframeDeviceSignerKeyStorage } from "./IframeDeviceSignerKeyStorage";

const createCredential = vi.hoisted(() => vi.fn());
vi.mock("ox", async (importOriginal) => {
    const ox = await importOriginal<typeof import("ox")>();
    return { ...ox, WebAuthnP256: { ...ox.WebAuthnP256, createCredential } };
});

if (process.env.PREVIEW_CK_KEY == null) {
    throw new Error("PREVIEW_CK_KEY must be set to run this test suite.");
}
const API_KEY = process.env.PREVIEW_CK_KEY;
const IFRAME_ORIGIN = "https://development.devicekey.store";

function setChromeUserAgent(): void {
    vi.stubGlobal("navigator", {
        userAgent:
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    });
}

let activeStorage: IframeDeviceSignerKeyStorage | undefined;
let iframeCreationCount = 0;
let pendingIframeResolvers: Array<(iframe: HTMLIFrameElement) => void> = [];

function createStorage(): IframeDeviceSignerKeyStorage {
    activeStorage = new IframeDeviceSignerKeyStorage(API_KEY);
    return activeStorage;
}

function nextIframe(): Promise<HTMLIFrameElement> {
    return new Promise((resolve) => {
        pendingIframeResolvers.push(resolve);
    });
}

function installIframeTracking(): void {
    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tagName: string) => {
        const element = originalCreateElement(tagName);
        if (tagName === "iframe") {
            iframeCreationCount++;
            element.addEventListener("load", () => pendingIframeResolvers.shift()?.(element as HTMLIFrameElement), {
                once: true,
            });
            queueMicrotask(() => element.dispatchEvent(new Event("load")));
        }
        return element;
    });
}

function respondToNextRpc(
    iframe: HTMLIFrameElement,
    respond: (message: { type: string; id: string; payload: Record<string, unknown> }) => unknown
) {
    const postMessage = vi.fn((message: { type: string; id: string; payload: Record<string, unknown> }) => {
        const result = respond(message);
        queueMicrotask(() => {
            window.dispatchEvent(
                new MessageEvent("message", {
                    data: { type: "response", id: message.id, result },
                    origin: IFRAME_ORIGIN,
                })
            );
        });
    });
    Object.defineProperty(iframe, "contentWindow", {
        value: { postMessage },
        configurable: true,
    });
    return postMessage;
}

function failNextRpcWithIdbFatal(iframe: HTMLIFrameElement) {
    const postMessage = vi.fn((message: { type: string; id: string }) => {
        queueMicrotask(() => {
            window.dispatchEvent(
                new MessageEvent("message", {
                    data: { type: "error", id: message.id, error: "IDB fatal", code: "indexeddb-fatal" },
                    origin: IFRAME_ORIGIN,
                })
            );
        });
    });
    Object.defineProperty(iframe, "contentWindow", {
        value: { postMessage },
        configurable: true,
    });
    return postMessage;
}

describe("IframeDeviceSignerKeyStorage — recovers from a fatal IndexedDB error", () => {
    beforeEach(() => {
        setChromeUserAgent();
        iframeCreationCount = 0;
        pendingIframeResolvers = [];
        installIframeTracking();
    });

    afterEach(() => {
        activeStorage?.destroy();
        activeStorage = undefined;
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        document.body.innerHTML = "";
    });

    it("reloads the iframe once and retries after a fatal IDB error, resolving with the retried value", async () => {
        const storage = createStorage();

        const firstIframePromise = nextIframe();
        const getKeyPromise = storage.getKey("0xaddress");
        const firstIframe = await firstIframePromise;
        const firstPostMessage = failNextRpcWithIdbFatal(firstIframe);

        const secondIframe = await nextIframe();
        const secondPostMessage = respondToNextRpc(secondIframe, () => ({ publicKeyBase64: "recovered-key" }));

        await expect(getKeyPromise).resolves.toBe("recovered-key");

        expect(iframeCreationCount).toBe(2);
        expect(firstPostMessage).toHaveBeenCalledTimes(1);
        expect(firstPostMessage).toHaveBeenCalledWith(
            expect.objectContaining({ type: "getKey", payload: { address: "0xaddress" } }),
            IFRAME_ORIGIN
        );
        expect(secondPostMessage).toHaveBeenCalledTimes(1);
        expect(secondPostMessage).toHaveBeenCalledWith(
            expect.objectContaining({ type: "getKey", payload: { address: "0xaddress" } }),
            IFRAME_ORIGIN
        );
    });

    it("throws a named error when the fatal IDB error persists after the iframe reload", async () => {
        const storage = createStorage();

        const firstIframePromise = nextIframe();
        const getKeyPromise = storage.getKey("0xaddress");
        const firstIframe = await firstIframePromise;
        failNextRpcWithIdbFatal(firstIframe);

        const secondIframe = await nextIframe();
        const secondPostMessage = failNextRpcWithIdbFatal(secondIframe);

        await expect(getKeyPromise).rejects.toThrow(
            'Device signer IDB fatal error on "getKey" persisted after iframe reload'
        );

        expect(iframeCreationCount).toBe(2);
        expect(secondPostMessage).toHaveBeenCalledTimes(1);
    });

    it("keeps the original iframe when the RPC succeeds on the first attempt", async () => {
        const storage = createStorage();

        const iframePromise = nextIframe();
        const getKeyPromise = storage.getKey("0xaddress");

        const iframe = await iframePromise;
        const postMessage = respondToNextRpc(iframe, () => ({ publicKeyBase64: "first-try-key" }));

        await expect(getKeyPromise).resolves.toBe("first-try-key");

        expect(iframeCreationCount).toBe(1);
        expect(postMessage).toHaveBeenCalledTimes(1);
        expect(postMessage).toHaveBeenCalledWith(
            expect.objectContaining({ type: "getKey", payload: { address: "0xaddress" } }),
            IFRAME_ORIGIN
        );
    });
});

describe("IframeDeviceSignerKeyStorage — a device recovery's approving members", () => {
    const WALLET = "SoLWaLLet111";
    const MEMBERS = ["external-wallet:Alice111", "email:bob@example.com"];

    beforeEach(() => {
        setChromeUserAgent();
        window.localStorage.clear();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("reads back the members saved for the wallet, and none for another wallet", async () => {
        const storage = new IframeDeviceSignerKeyStorage(API_KEY);

        await storage.saveApprovingMembers(WALLET, MEMBERS);

        expect(await new IframeDeviceSignerKeyStorage(API_KEY).getSavedApprovingMembers(WALLET)).toEqual(MEMBERS);
        expect(await storage.getSavedApprovingMembers("OtherWallet")).toBeNull();
    });

    it("clears them when saved as null", async () => {
        const storage = new IframeDeviceSignerKeyStorage(API_KEY);
        await storage.saveApprovingMembers(WALLET, MEMBERS);

        await storage.saveApprovingMembers(WALLET, null);

        expect(await storage.getSavedApprovingMembers(WALLET)).toBeNull();
    });

    it("returns none when the saved value is not JSON", async () => {
        const storage = new IframeDeviceSignerKeyStorage(API_KEY);
        await storage.saveApprovingMembers(WALLET, MEMBERS);
        const key = Object.keys(window.localStorage).find((k) => window.localStorage.getItem(k)?.includes("Alice111"));
        window.localStorage.setItem(key as string, "not-json");

        expect(await storage.getSavedApprovingMembers(WALLET)).toBeNull();
    });
});

describe("IframeDeviceSignerKeyStorage — device key algorithms", () => {
    const ML_DSA_87_KEY = Buffer.alloc(2592, 7).toString("base64");
    const P256_KEY = Buffer.concat([Buffer.from([0x04]), Buffer.alloc(64, 1)]).toString("base64");
    const R = `0x${"11".repeat(32)}`;
    const S = `0x${"22".repeat(32)}`;
    const ML_DSA_87_SIGNATURE = Buffer.alloc(4627, 9).toString("base64");

    beforeEach(() => {
        setChromeUserAgent();
        pendingIframeResolvers = [];
        installIframeTracking();
    });

    afterEach(() => {
        activeStorage?.destroy();
        activeStorage = undefined;
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        document.body.innerHTML = "";
    });

    async function callFrame<T>(call: (storage: IframeDeviceSignerKeyStorage) => Promise<T>, result: unknown) {
        const storage = createStorage();
        const iframePromise = nextIframe();
        const promise = call(storage);
        const postMessage = respondToNextRpc(await iframePromise, () => result);
        return { promise, postMessage };
    }

    describe("when the caller prefers ML-DSA-87 and accepts P-256", () => {
        it("asks the frame for an ML-DSA-87 key and returns it", async () => {
            const { promise, postMessage } = await callFrame(
                (storage) => storage.generateKey({ algorithms: ["mlDsa87", "p256"] }),
                { publicKeyBase64: ML_DSA_87_KEY, algorithm: "ml-dsa-87" }
            );

            await expect(promise).resolves.toBe(ML_DSA_87_KEY);
            expect(postMessage).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: "generateKey",
                    payload: expect.objectContaining({ algorithm: "ml-dsa-87" }),
                }),
                IFRAME_ORIGIN
            );
        });

        it("returns the P-256 key the frame falls back to", async () => {
            const { promise } = await callFrame((storage) => storage.generateKey({ algorithms: ["mlDsa87", "p256"] }), {
                publicKeyBase64: P256_KEY,
                algorithm: "p256",
            });

            await expect(promise).resolves.toBe(P256_KEY);
        });
    });

    describe("when the caller names no algorithm, as on the P-256 retry for a Stellar wallet that refuses ML-DSA-87", () => {
        it("asks the frame for no algorithm and returns its P-256 key", async () => {
            const { promise, postMessage } = await callFrame((storage) => storage.generateKey({}), {
                publicKeyBase64: P256_KEY,
                algorithm: "p256",
            });

            await expect(promise).resolves.toBe(P256_KEY);
            expect(postMessage.mock.calls[0][0].payload.algorithm).toBeUndefined();
        });
    });

    describe("when the caller does not accept P-256", () => {
        it("rejects the P-256 key the frame falls back to", async () => {
            const { promise } = await callFrame((storage) => storage.generateKey({ algorithms: ["mlDsa87"] }), {
                publicKeyBase64: P256_KEY,
                algorithm: "p256",
            });

            await expect(promise).rejects.toThrow("accepts only [mlDsa87]");
        });

        it("rejects the key of an older frame that names no algorithm", async () => {
            const { promise } = await callFrame((storage) => storage.generateKey({ algorithms: ["mlDsa87"] }), {
                publicKeyBase64: P256_KEY,
            });

            await expect(promise).rejects.toThrow("accepts only [mlDsa87]");
        });
    });

    describe("when the frame asks for a passkey named after the device key", () => {
        async function passkeyNameFor(publicKeyBase64: string): Promise<string> {
            createCredential.mockResolvedValue({ id: "credential-id", publicKey: { x: 1n, y: 2n } });
            const storage = createStorage();
            const iframePromise = nextIframe();
            storage.preload();
            const iframe = await iframePromise;
            const postMessage = vi.fn();
            Object.defineProperty(iframe, "contentWindow", { value: { postMessage }, configurable: true });

            window.dispatchEvent(
                new MessageEvent("message", {
                    data: {
                        type: "biometric-request",
                        id: "bio_1",
                        action: "createCredential",
                        payload: { name: publicKeyBase64 },
                    },
                    origin: IFRAME_ORIGIN,
                })
            );

            await vi.waitFor(() =>
                expect(postMessage).toHaveBeenCalledWith(
                    expect.objectContaining({ type: "biometric-response", id: "bio_1" }),
                    IFRAME_ORIGIN
                )
            );
            return createCredential.mock.lastCall?.[0].name;
        }

        it("names an ML-DSA-87 key's passkey after the SHA-256 hash of the key", async () => {
            await expect(passkeyNameFor(ML_DSA_87_KEY)).resolves.toBe(
                createHash("sha256").update(Buffer.from(ML_DSA_87_KEY, "base64")).digest("base64")
            );
        });

        it("names a P-256 key's passkey after the key", async () => {
            await expect(passkeyNameFor(P256_KEY)).resolves.toBe(P256_KEY);
        });
    });

    describe("when signing", () => {
        it("returns an ML-DSA signature as the frame gives it", async () => {
            const { promise } = await callFrame((storage) => storage.signature("0xaddress", "aGVsbG8="), {
                signature: ML_DSA_87_SIGNATURE,
            });

            await expect(promise).resolves.toBe(ML_DSA_87_SIGNATURE);
        });

        it("joins a P-256 signature's r and s", async () => {
            const { promise } = await callFrame((storage) => storage.signature("0xaddress", "aGVsbG8="), {
                r: R,
                s: S,
            });

            await expect(promise).resolves.toBe(
                Buffer.from(`${"11".repeat(32)}${"22".repeat(32)}`, "hex").toString("base64")
            );
        });

        it("rejects an ML-DSA signature from signMessage", async () => {
            const { promise } = await callFrame((storage) => storage.signMessage("0xaddress", "aGVsbG8="), {
                signature: ML_DSA_87_SIGNATURE,
            });

            await expect(promise).rejects.toThrow("must sign with signature()");
        });
    });
});
