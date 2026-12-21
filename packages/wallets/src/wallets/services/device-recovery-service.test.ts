import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Chain } from "../../chains/chains";
import { walletsLogger } from "../../logger";
import { assembleSigner } from "../../signers";
import {
    AuthRejectedError,
    OtpValidationError,
    SignerAuthenticationError,
    type SignerAdapter,
} from "../../signers/types";
import { createDeviceSigner } from "@/utils/device-signers";
import {
    DeviceSignerNotSupportedError,
    RecoveryMethodRequiredError,
    SignerLimitExceededError,
} from "../../utils/errors";
import type { ApiClient } from "../../api";
import type { RecoverySignerConfigForChain } from "../../signers/types";
import type { ServerSignerResolver } from "../../signers/server/resolver";
import type { Signer as WalletSigner } from "../types";
import { DeviceRecoveryService, type DeviceRecoveryServiceParams } from "./device-recovery-service";
import { SignerManager } from "./signer-manager";
import { createQuorumApiEntry } from "../__tests__/test-helpers";

vi.mock("../../signers", async (importOriginal) => {
    const actual = await importOriginal<typeof import("../../signers")>();
    return { ...actual, assembleSigner: vi.fn() };
});
vi.mock("@/utils/device-signers", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/utils/device-signers")>();
    return { ...actual, createDeviceSigner: vi.fn() };
});

const mockedAssembleSigner = vi.mocked(assembleSigner);
const mockedCreateDeviceSigner = vi.mocked(createDeviceSigner);

const WALLET_ADDRESS = "0x1234567890123456789012345678901234567890";
const NULL_STATE = { response: null, signer: null, pendingOperation: null, approvingQuorum: null, lookupFailed: false };

function makeSigner(type: string, locatorValue: string, status?: string): SignerAdapter {
    return { type, status, locator: () => locatorValue } as unknown as SignerAdapter;
}

function pendingState(operationType: "signature" | "transaction", id: string) {
    return {
        response: {},
        signer: { status: "awaiting-approval" },
        pendingOperation: { type: operationType, id },
        approvingQuorum: null,
        lookupFailed: false,
    };
}

function makeSignerManager(overrides: Record<string, unknown> = {}) {
    let active = overrides.activeSigner as SignerAdapter | undefined;
    const recovery = overrides.recovery ?? { type: "api-key" };
    return {
        get activeSigner() {
            return active;
        },
        setActiveSigner: vi.fn((signer: SignerAdapter | undefined) => {
            active = signer;
        }),
        recovery,
        defaultRecovery: recovery,
        requireDefaultRecovery: overrides.requireDefaultRecovery ?? vi.fn(() => recovery),
        resolveAuthorizingRecovery: vi.fn(() => ({ recovery, approver: undefined })),
        approvesAsQuorum: vi.fn(() => false),
        descriptorContext: vi.fn(() => ({ walletAddress: WALLET_ADDRESS })),
        isApprovedSignerStatus: (status: unknown) => status === "success" || status === "active",
        getSignerState: overrides.getSignerState ?? vi.fn().mockResolvedValue(NULL_STATE),
        assemble: overrides.assemble ?? vi.fn().mockResolvedValue(makeSigner("device", "device:assembled", "success")),
    };
}

function makeStorage(overrides: Record<string, unknown> = {}) {
    return {
        getKey: vi.fn().mockResolvedValue(null),
        hasKey: vi.fn().mockResolvedValue(false),
        mapAddressToKey: vi.fn().mockResolvedValue(undefined),
        deleteKey: vi.fn().mockResolvedValue(undefined),
        getDeviceName: vi.fn().mockReturnValue("This Device"),
        saveSignerLocator: vi.fn().mockResolvedValue(undefined),
        getSavedSignerLocator: vi.fn().mockResolvedValue(null),
        ...overrides,
    };
}

type SetupOverrides = {
    storage?: ReturnType<typeof makeStorage> | null;
    signerManager?: Record<string, unknown>;
    manager?: SignerManager<Chain>;
    hasRecoveryResolution?: boolean;
    signers?: ReturnType<typeof vi.fn>;
    addSigner?: ReturnType<typeof vi.fn>;
    removeSigner?: ReturnType<typeof vi.fn>;
    approveSignature?: ReturnType<typeof vi.fn>;
    approveTransaction?: ReturnType<typeof vi.fn>;
    deviceSignerActivity?: ReturnType<typeof vi.fn>;
    approvingMembersRequired?: boolean;
};

function setup(overrides: SetupOverrides = {}) {
    const storage = overrides.storage === null ? undefined : overrides.storage ?? makeStorage();
    const options = storage == null ? undefined : ({ deviceSignerKeyStorage: storage } as Record<string, unknown>);
    const signerManager = overrides.manager ?? makeSignerManager(overrides.signerManager);
    const serverSignerResolver = {
        hasRecoveryResolutionFor: (_address: string) => overrides.hasRecoveryResolution ?? false,
    };
    const signers = overrides.signers ?? vi.fn().mockResolvedValue([]);
    const addSigner = overrides.addSigner ?? vi.fn().mockResolvedValue(undefined);
    const removeSigner = overrides.removeSigner ?? vi.fn().mockResolvedValue(undefined);
    const approveSignature = overrides.approveSignature ?? vi.fn().mockResolvedValue(undefined);
    const approveTransaction = overrides.approveTransaction ?? vi.fn().mockResolvedValue(undefined);
    const deviceSignerActivity = overrides.deviceSignerActivity ?? vi.fn().mockResolvedValue(new Map());
    const service = new DeviceRecoveryService({
        chain: "base-sepolia",
        walletAddress: WALLET_ADDRESS,
        options,
        signerManager,
        serverSignerResolver,
        signers,
        addSigner,
        removeSigner,
        approveSignature,
        approveTransaction,
        deviceSignerActivity,
        requireApprovingMembers: vi.fn(),
        approvingMembersRequired: overrides.approvingMembersRequired ?? false,
    } as unknown as DeviceRecoveryServiceParams<Chain>);
    return {
        service,
        storage,
        options,
        signerManager,
        signers,
        addSigner,
        removeSigner,
        approveSignature,
        approveTransaction,
    };
}

beforeEach(() => {
    vi.clearAllMocks();
    mockedCreateDeviceSigner.mockResolvedValue({
        type: "device",
        locator: "device:newkey",
        publicKey: { x: "0x01", y: "0x02" },
        name: "Test Device",
    } as never);
    mockedAssembleSigner.mockReturnValue(makeSigner("device", "device:recovery"));
});

describe("DeviceRecoveryService", () => {
    describe("recovery-need state", () => {
        it("needsRecovery is false before anything resolves", () => {
            expect(setup().service.needsRecovery).toBe(false);
        });

        it("resolveAvailability flags recovery when no local key matches any registered device signer", async () => {
            const { service } = setup();
            await service.resolveAvailability({ type: "device" } as never);
            expect(service.needsRecovery).toBe(true);
        });

        it("onSignerSelected clears a pending recovery need", async () => {
            const { service } = setup();
            await service.resolveAvailability({ type: "device" } as never);
            expect(service.needsRecovery).toBe(true);
            service.onSignerSelected();
            expect(service.needsRecovery).toBe(false);
        });

        it("onSignerSelected does not re-trigger recovery on an already-resolved wallet", async () => {
            const { service } = setup();
            await service.recover();
            service.onSignerSelected();
            await service.recover();
            expect(mockedCreateDeviceSigner).toHaveBeenCalledTimes(1);
        });
    });

    describe("resolveAvailability", () => {
        it("throws when device key storage is missing", async () => {
            const { service } = setup({ storage: null });
            await expect(service.resolveAvailability({ type: "device" } as never)).rejects.toThrow(
                /key storage is required for device signers/
            );
        });

        it("uses an existing local key without flagging recovery", async () => {
            const storage = makeStorage({ getKey: vi.fn().mockResolvedValue("existingKey") });
            const { service } = setup({ storage });
            const config = { type: "device" } as { type: "device"; locator?: string };
            await service.resolveAvailability(config as never);
            expect(config.locator).toBe("device:existingKey");
            expect(service.needsRecovery).toBe(false);
        });

        it("maps a registered device signer whose key is present locally", async () => {
            const storage = makeStorage({ hasKey: vi.fn().mockResolvedValue(true) });
            const signers = vi.fn().mockResolvedValue([{ locator: "device:registeredKey" }]);
            const { service } = setup({ storage, signers });
            const config = { type: "device" } as { type: "device"; locator?: string };
            await service.resolveAvailability(config as never);
            expect(storage.mapAddressToKey).toHaveBeenCalledWith(WALLET_ADDRESS, "registeredKey");
            expect(config.locator).toBe("device:registeredKey");
            expect(service.needsRecovery).toBe(false);
        });

        it("clears a stale recovery need once a local key is adopted (WAL-10668)", async () => {
            const storage = makeStorage();
            const { service } = setup({ storage });
            await service.resolveAvailability({ type: "device" } as never);
            expect(service.needsRecovery).toBe(true);

            storage.getKey.mockResolvedValue("adoptedKey");
            await service.resolveAvailability({ type: "device" } as never);
            expect(service.needsRecovery).toBe(false);
        });
    });

    describe("recover() guards", () => {
        it("fast-paths without touching the backend once already resolved", async () => {
            const { service, addSigner } = setup();
            await service.recover();
            await service.recover();
            expect(addSigner).toHaveBeenCalledTimes(1);
            expect(mockedCreateDeviceSigner).toHaveBeenCalledTimes(1);
        });

        it("skips recovery and clears the need when a non-device signer is active", async () => {
            const { service, addSigner } = setup({ signerManager: { activeSigner: makeSigner("api-key", "api-key") } });
            await service.resolveAvailability({ type: "device" } as never);
            await service.recover();
            expect(service.needsRecovery).toBe(false);
            expect(addSigner).not.toHaveBeenCalled();
        });

        it("returns silently when storage is missing and recovery is not needed", async () => {
            const { service, signers } = setup({ storage: null });
            await expect(service.recover()).resolves.toBeUndefined();
            expect(signers).not.toHaveBeenCalled();
        });

        it("throws when recovery is needed but storage has gone missing", async () => {
            const { service, options } = setup();
            await service.resolveAvailability({ type: "device" } as never);
            expect(service.needsRecovery).toBe(true);
            (options as Record<string, unknown>).deviceSignerKeyStorage = undefined;
            await expect(service.recover()).rejects.toThrow(/key storage is required to recover/);
        });
    });

    describe("recover() new-device registration", () => {
        it("falls back to the recovery signer when the provider rejects device signers", async () => {
            const addSigner = vi.fn().mockRejectedValue(new DeviceSignerNotSupportedError("unsupported"));
            const { service, storage, signerManager } = setup({ addSigner });
            await service.recover();
            expect(storage?.deleteKey).toHaveBeenCalledWith(WALLET_ADDRESS);
            expect(signerManager.setActiveSigner).toHaveBeenCalled();
            expect(service.needsRecovery).toBe(false);
            await service.recover();
            expect(addSigner).toHaveBeenCalledTimes(1);
        });

        it("swallows an already-approved error and reassembles the device signer", async () => {
            const addSigner = vi.fn().mockRejectedValue(new Error("Delegated signer is already approved"));
            const { service, storage, signerManager } = setup({ addSigner });
            await expect(service.recover()).resolves.toBeUndefined();
            expect(storage?.deleteKey).not.toHaveBeenCalled();
            expect(signerManager.assemble).toHaveBeenCalled();
            expect(signerManager.setActiveSigner).toHaveBeenCalled();
        });

        it("deletes the key and rethrows on an unrecognized registration error", async () => {
            const addSigner = vi.fn().mockRejectedValue(new Error("boom"));
            const { service, storage } = setup({ addSigner });
            await expect(service.recover()).rejects.toThrow(/boom/);
            expect(storage?.deleteKey).toHaveBeenCalledWith(WALLET_ADDRESS);
        });

        it.each([
            ["AuthRejectedError instance", new AuthRejectedError("auth")],
            ["a plain Error named AuthRejectedError", Object.assign(new Error("auth"), { name: "AuthRejectedError" })],
            ["OtpValidationError instance", new OtpValidationError("otp", "INVALID_OTP" as never)],
            ["a plain Error named OtpValidationError", Object.assign(new Error("otp"), { name: "OtpValidationError" })],
            ["SignerAuthenticationError instance", new SignerAuthenticationError("jwt", "jwt-required")],
            [
                "a plain Error named SignerAuthenticationError",
                Object.assign(new Error("jwt"), { name: "SignerAuthenticationError" }),
            ],
        ])("keeps the local key and rethrows for %s", async (_name, error) => {
            const addSigner = vi.fn().mockRejectedValue(error);
            const { service, storage } = setup({ addSigner });
            await expect(service.recover()).rejects.toBe(error);
            expect(storage?.deleteKey).not.toHaveBeenCalled();
        });

        it("removes this device's saved signer after registering its replacement", async () => {
            const signers = vi.fn().mockResolvedValue([
                { type: "device", locator: "device:oldkey" },
                { type: "device", locator: "device:otherDeviceKey" },
            ]);
            const storage = makeStorage({ getSavedSignerLocator: vi.fn().mockResolvedValue("device:oldkey") });
            const removeSigner = vi.fn().mockResolvedValue(undefined);
            const { service } = setup({ storage, signers, removeSigner });
            await service.recover();
            expect(removeSigner).toHaveBeenCalledTimes(1);
            expect(removeSigner).toHaveBeenCalledWith("device:oldkey");
            expect(storage.saveSignerLocator).toHaveBeenCalledWith(WALLET_ADDRESS, "device:newkey");
        });

        it("keeps recovery successful when removing the saved signer fails", async () => {
            const signers = vi.fn().mockResolvedValue([{ type: "device", locator: "device:oldkey" }]);
            const storage = makeStorage({ getSavedSignerLocator: vi.fn().mockResolvedValue("device:oldkey") });
            const removeSigner = vi.fn().mockRejectedValue(new Error("backend unavailable"));
            const { service } = setup({ storage, signers, removeSigner });
            await expect(service.recover()).resolves.toBeUndefined();
            expect(removeSigner).toHaveBeenCalledWith("device:oldkey");
        });

        describe("when the chain needs approving members and a single signer approved the new device", () => {
            const landedNewDevice = () =>
                setup({
                    approvingMembersRequired: true,
                    storage: makeStorage({
                        getSavedSignerLocator: vi.fn().mockResolvedValue("device:oldkey"),
                        saveApprovingMembers: vi.fn().mockResolvedValue(undefined),
                        getSavedApprovingMembers: vi.fn().mockResolvedValue(["external-wallet:Saved1"]),
                    }),
                    signers: vi.fn().mockResolvedValue([
                        { type: "device", locator: "device:oldkey" },
                        { type: "device", locator: "device:newkey" },
                    ]),
                    removeSigner: vi.fn().mockResolvedValue({ status: "success" }),
                    signerManager: { activeSigner: makeSigner("device", "device:newkey", "success") },
                });

            it("removes the old device without the members it is given, and saves none", async () => {
                const { service, storage, removeSigner } = landedNewDevice();

                await service.recover(["external-wallet:Alice1", "email:bob@example.com"]);

                expect(removeSigner).toHaveBeenCalledWith("device:oldkey");
                expect(storage?.saveApprovingMembers).not.toHaveBeenCalledWith(WALLET_ADDRESS, [
                    "external-wallet:Alice1",
                    "email:bob@example.com",
                ]);
                expect(storage?.saveSignerLocator).toHaveBeenCalledWith(WALLET_ADDRESS, "device:newkey");
            });

            it("does not attach members saved earlier, and clears them once the removal is created", async () => {
                const { service, storage, removeSigner } = landedNewDevice();

                await service.recover();

                expect(removeSigner).toHaveBeenCalledWith("device:oldkey");
                expect(storage?.saveApprovingMembers).toHaveBeenCalledWith(WALLET_ADDRESS, null);
            });
        });

        it("removes the saved signer after a pending replacement is approved", async () => {
            const signers = vi.fn().mockResolvedValue([
                { type: "device", locator: "device:oldkey" },
                { type: "device", locator: "device:newkey" },
            ]);
            const storage = makeStorage({ getSavedSignerLocator: vi.fn().mockResolvedValue("device:oldkey") });
            const removeSigner = vi.fn().mockResolvedValue(undefined);
            const { service } = setup({
                storage,
                signers,
                removeSigner,
                signerManager: {
                    activeSigner: makeSigner("device", "device:newkey", "awaiting-approval"),
                    getSignerState: vi.fn().mockResolvedValue(pendingState("transaction", "tx-1")),
                },
            });
            await service.recover();
            expect(removeSigner).toHaveBeenCalledWith("device:oldkey");
            expect(storage.saveSignerLocator).toHaveBeenCalledWith(WALLET_ADDRESS, "device:newkey");
        });

        it("keeps recovery successful and the saved locator when the wallet cannot be read after approval", async () => {
            const signers = vi.fn().mockRejectedValue(new Error("backend unavailable"));
            const storage = makeStorage({ getSavedSignerLocator: vi.fn().mockResolvedValue("device:oldkey") });
            const removeSigner = vi.fn();
            const { service } = setup({
                storage,
                signers,
                removeSigner,
                signerManager: {
                    activeSigner: makeSigner("device", "device:newkey", "awaiting-approval"),
                    getSignerState: vi.fn().mockResolvedValue(pendingState("transaction", "tx-1")),
                },
            });
            await expect(service.recover()).resolves.toBeUndefined();
            expect(service.needsRecovery).toBe(false);
            expect(removeSigner).not.toHaveBeenCalled();
            expect(storage.saveSignerLocator).not.toHaveBeenCalled();
        });

        it.each([
            ["no locator is saved", null],
            ["the saved locator is no longer on the wallet", "device:alreadyRemovedKey"],
        ])("leaves another device's signer alone when %s", async (_name, savedLocator) => {
            const signers = vi.fn().mockResolvedValue([{ type: "device", locator: "device:otherDeviceKey" }]);
            const storage = makeStorage({ getSavedSignerLocator: vi.fn().mockResolvedValue(savedLocator) });
            const removeSigner = vi.fn();
            const { service } = setup({ storage, signers, removeSigner });
            await service.recover();
            expect(removeSigner).not.toHaveBeenCalled();
        });
    });

    describe("recover() when the wallet is at its signer limit", () => {
        const DEVICE_SIGNERS = [
            { type: "device", locator: "device:recentKey" },
            { type: "device", locator: "device:idleKey" },
            { type: "device", locator: "device:neverUsedKey" },
        ];
        const ACTIVITY = new Map([
            ["device:recentKey", Date.parse("2026-10-20T00:00:00Z")],
            ["device:idleKey", Date.parse("2026-08-01T00:00:00Z")],
            ["device:neverUsedKey", Date.parse("2026-09-01T00:00:00Z")],
        ]);

        function limitThenSuccess() {
            return vi
                .fn()
                .mockRejectedValueOnce(new SignerLimitExceededError("limit"))
                .mockResolvedValueOnce(undefined);
        }

        it("removes the least recently active device signer and registers the new one", async () => {
            const addSigner = limitThenSuccess();
            const removeSigner = vi.fn().mockResolvedValue(undefined);
            const deviceSignerActivity = vi.fn().mockResolvedValue(ACTIVITY);
            const signers = vi.fn().mockResolvedValue(DEVICE_SIGNERS);
            const { service } = setup({ signers, addSigner, removeSigner, deviceSignerActivity });
            await service.recover();
            expect(removeSigner).toHaveBeenCalledTimes(1);
            expect(removeSigner).toHaveBeenCalledWith("device:idleKey");
            expect(addSigner).toHaveBeenCalledTimes(2);
            expect(service.needsRecovery).toBe(false);
        });

        it("removes the saved signer instead of the least recently active one", async () => {
            const addSigner = limitThenSuccess();
            const removeSigner = vi.fn().mockResolvedValue(undefined);
            const deviceSignerActivity = vi.fn().mockResolvedValue(ACTIVITY);
            const signers = vi.fn().mockResolvedValue(DEVICE_SIGNERS);
            const storage = makeStorage({ getSavedSignerLocator: vi.fn().mockResolvedValue("device:recentKey") });
            const { service } = setup({ storage, signers, addSigner, removeSigner, deviceSignerActivity });
            await service.recover();
            expect(removeSigner).toHaveBeenCalledTimes(1);
            expect(removeSigner).toHaveBeenCalledWith("device:recentKey");
        });

        it("keeps the device signer that is being registered", async () => {
            mockedCreateDeviceSigner.mockResolvedValue({
                type: "device",
                locator: "device:idleKey",
                publicKey: { x: "0x01", y: "0x02" },
            } as never);
            const addSigner = limitThenSuccess();
            const removeSigner = vi.fn().mockResolvedValue(undefined);
            const deviceSignerActivity = vi.fn().mockResolvedValue(ACTIVITY);
            const signers = vi.fn().mockResolvedValue(DEVICE_SIGNERS);
            const { service } = setup({ signers, addSigner, removeSigner, deviceSignerActivity });
            await service.recover();
            expect(removeSigner).toHaveBeenCalledWith("device:neverUsedKey");
        });

        it.each([
            ["the wallet has no other device signer", [], vi.fn().mockResolvedValue(new Map())],
            ["the signer activity cannot be fetched", DEVICE_SIGNERS, vi.fn().mockRejectedValue(new Error("down"))],
        ])("throws the limit error when %s", async (_name, existing, deviceSignerActivity) => {
            const addSigner = vi.fn().mockRejectedValue(new SignerLimitExceededError("limit"));
            const removeSigner = vi.fn();
            const signers = vi.fn().mockResolvedValue(existing);
            const { service, storage } = setup({ signers, addSigner, removeSigner, deviceSignerActivity });
            await expect(service.recover()).rejects.toBeInstanceOf(SignerLimitExceededError);
            expect(removeSigner).not.toHaveBeenCalled();
            expect(storage?.deleteKey).not.toHaveBeenCalled();
        });

        it.each([
            ["removing the stale signer fails", vi.fn().mockRejectedValue(new Error("backend unavailable")), "limit"],
            ["the wallet is still at its limit after the removal", vi.fn().mockResolvedValue(undefined), "limit-again"],
        ])("keeps the local key and throws the limit error when %s", async (_name, removeSigner, secondAttempt) => {
            const addSigner = vi
                .fn()
                .mockRejectedValueOnce(new SignerLimitExceededError("limit"))
                .mockRejectedValueOnce(new SignerLimitExceededError(secondAttempt));
            const deviceSignerActivity = vi.fn().mockResolvedValue(ACTIVITY);
            const signers = vi.fn().mockResolvedValue(DEVICE_SIGNERS);
            const { service, storage } = setup({ signers, addSigner, removeSigner, deviceSignerActivity });
            await expect(service.recover()).rejects.toBeInstanceOf(SignerLimitExceededError);
            expect(storage?.deleteKey).not.toHaveBeenCalled();
        });
    });

    describe("recover() resume guards", () => {
        it.each([
            ["server recovery with no resolved secret", { type: "server", address: "0xServer" }, /no secret available/],
            [
                "external-wallet recovery without an onSign callback",
                { type: "external-wallet", address: "0xExt" },
                /no onSign callback available/,
            ],
        ])("throws before swapping the signer for %s", async (_name, recovery, expected) => {
            const activeSigner = makeSigner("device", "device:active");
            const { service, signerManager } = setup({
                signerManager: {
                    activeSigner,
                    recovery,
                    getSignerState: vi.fn().mockResolvedValue(pendingState("signature", "sig-1")),
                },
            });
            await expect(service.recover()).rejects.toThrow(expected);
            expect(signerManager.setActiveSigner).not.toHaveBeenCalled();
        });
    });

    describe("recover() when the device signer cannot be read", () => {
        it("goes on and registers the device signer through a recovery method that signs alone, as before", async () => {
            const pendingDevice = makeSigner("device", "device:localKey");
            const addSigner = vi.fn().mockResolvedValue(undefined);
            const { service } = setup({
                addSigner,
                signerManager: {
                    activeSigner: pendingDevice,
                    getSignerState: vi.fn().mockResolvedValue({ ...NULL_STATE, lookupFailed: true }),
                },
            });

            await expect(service.recover()).resolves.toBeUndefined();
            expect(addSigner).toHaveBeenCalled();
        });
    });

    describe("initDeviceSigner", () => {
        it("is a no-op when no device key storage is configured", async () => {
            const { service, signers } = setup({ storage: null });
            await service.initDeviceSigner();
            expect(service.needsRecovery).toBe(false);
            expect(signers).not.toHaveBeenCalled();
        });

        it("does not retry once the provider is known to reject device signers", async () => {
            const addSigner = vi.fn().mockRejectedValue(new DeviceSignerNotSupportedError("unsupported"));
            const { service, storage } = setup({ addSigner });
            await service.recover();
            storage?.getKey.mockClear();
            await service.initDeviceSigner();
            expect(storage?.getKey).not.toHaveBeenCalled();
        });

        it("flags recovery and logs when availability resolution throws", async () => {
            const storage = makeStorage({ getKey: vi.fn().mockRejectedValue(new Error("storage blocked")) });
            const { service } = setup({ storage });
            await service.initDeviceSigner();
            expect(service.needsRecovery).toBe(true);
            expect(walletsLogger.error).toHaveBeenCalledWith(
                "wallet.initDeviceSigner.error",
                expect.objectContaining({ error: expect.any(Error) })
            );
        });

        it("flags recovery when the assembled device signer is not yet approved", async () => {
            const storage = makeStorage({ getKey: vi.fn().mockResolvedValue("localKey") });
            const signerManager = { assemble: vi.fn().mockResolvedValue(makeSigner("device", "device:localKey")) };
            const { service } = setup({ storage, signerManager });
            await service.initDeviceSigner();
            expect(service.needsRecovery).toBe(true);
            expect(storage.saveSignerLocator).not.toHaveBeenCalled();
        });

        it("assembles and activates an approved device signer without flagging recovery", async () => {
            const storage = makeStorage({ getKey: vi.fn().mockResolvedValue("localKey") });
            const signerManager = {
                assemble: vi.fn().mockResolvedValue(makeSigner("device", "device:localKey", "success")),
            };
            const { service, signerManager: sm } = setup({ storage, signerManager });
            await service.initDeviceSigner();
            expect(sm.setActiveSigner).toHaveBeenCalled();
            expect(service.needsRecovery).toBe(false);
            expect(storage.saveSignerLocator).toHaveBeenCalledWith(WALLET_ADDRESS, "device:localKey");
        });

        it.each([
            { approver: "a recovery method that signs alone", approvingQuorum: null, saves: true },
            {
                approver: "a recovery quorum",
                approvingQuorum: "quorum:0d3b3f6c-2c2a-4f43-9a2e-4b6a3c5d7e8f",
                saves: false,
            },
        ])(
            "with another device's locator saved, saves this one only when $approver approved it",
            async ({ approvingQuorum, saves }) => {
                const storage = makeStorage({
                    getKey: vi.fn().mockResolvedValue("localKey"),
                    getSavedSignerLocator: vi.fn().mockResolvedValue("device:oldKey"),
                });
                const signerManager = {
                    assemble: vi.fn().mockResolvedValue(makeSigner("device", "device:localKey", "success")),
                    getSignerState: vi.fn().mockResolvedValue({ ...NULL_STATE, approvingQuorum }),
                };
                const { service } = setup({ storage, signerManager });

                await service.initDeviceSigner();

                expect(storage.saveSignerLocator.mock.calls.length > 0).toBe(saves);
            }
        );
    });
});

describe("DeviceRecoveryService with quorum recovery methods", () => {
    const EXTERNAL_WALLET_RECOVERY = { type: "external-wallet", address: "0xExt", onSign: vi.fn() };

    function makeRealSignerManager(
        recoverySigners: Array<RecoverySignerConfigForChain<Chain>>,
        storage: ReturnType<typeof makeStorage>,
        overrides: { getSigner?: ReturnType<typeof vi.fn>; signer?: SignerAdapter } = {}
    ) {
        return new SignerManager<Chain>({
            apiClient: { crossmint: {}, getSigner: overrides.getSigner ?? vi.fn() } as unknown as ApiClient,
            options: { deviceSignerKeyStorage: storage } as never,
            chain: "base-sepolia",
            walletAddress: WALLET_ADDRESS,
            walletLocator: () => WALLET_ADDRESS,
            serverSignerResolver: { hasRecoveryResolutionFor: () => false } as unknown as ServerSignerResolver,
            recoverySigners,
            initialSigners: [],
            signers: async () => [],
            signer: overrides.signer,
        });
    }

    describe("when every recovery method is a quorum", () => {
        it("throws RecoveryMethodRequiredError and creates no device key while no member is selected", async () => {
            const storage = makeStorage();
            const manager = makeRealSignerManager([createQuorumApiEntry()], storage);
            const { service } = setup({ storage, manager });

            await expect(service.recover()).rejects.toBeInstanceOf(RecoveryMethodRequiredError);
            expect(mockedCreateDeviceSigner).not.toHaveBeenCalled();
        });

        it("does not approve a pending device registration and keeps the active signer", async () => {
            const storage = makeStorage();
            const pendingDevice = makeSigner("device", "device:pendingKey");
            const manager = makeRealSignerManager([createQuorumApiEntry()], storage, {
                signer: pendingDevice,
                getSigner: vi.fn().mockResolvedValue({
                    type: "device",
                    locator: "device:pendingKey",
                    publicKey: { x: "0x01", y: "0x02" },
                    chains: { "base-sepolia": { id: "sig-1", status: "awaiting-approval" } },
                }),
            });
            const approveSignature = vi.fn().mockResolvedValue(undefined);
            const { service } = setup({ storage, manager, approveSignature });

            await expect(service.recover()).rejects.toBeInstanceOf(RecoveryMethodRequiredError);
            expect(manager.activeSigner).toBe(pendingDevice);
            expect(approveSignature).not.toHaveBeenCalled();
        });

        it("keeps a device signer that is already approved", async () => {
            const deviceLocator = "device:approvedKey";
            const storage = makeStorage({ hasKey: vi.fn().mockResolvedValue(true) });
            const approvedDevice = { type: "device", locator: deviceLocator, publicKey: { x: "0x01", y: "0x02" } };
            const manager = makeRealSignerManager([createQuorumApiEntry()], storage, {
                getSigner: vi.fn().mockResolvedValue({ ...approvedDevice, chains: {} }),
            });
            const signers = vi.fn().mockResolvedValue([{ ...approvedDevice, status: "success" } as WalletSigner]);
            const { service } = setup({ storage, manager, signers });

            await expect(service.recover()).resolves.toBeUndefined();
            expect(mockedCreateDeviceSigner).not.toHaveBeenCalled();
            expect(manager.activeSigner).toBeDefined();
        });
    });

    describe("when a quorum comes before an external-wallet recovery method", () => {
        it("throws RecoveryMethodRequiredError and creates no device key while neither is selected", async () => {
            const storage = makeStorage();
            const manager = makeRealSignerManager(
                [createQuorumApiEntry(), asRecovery(EXTERNAL_WALLET_RECOVERY)],
                storage
            );
            const addSigner = vi.fn();
            const { service } = setup({ storage, manager, addSigner });

            await expect(service.recover()).rejects.toBeInstanceOf(RecoveryMethodRequiredError);
            expect(mockedCreateDeviceSigner).not.toHaveBeenCalled();
            expect(addSigner).not.toHaveBeenCalled();
        });

        it("keeps the device key when the app switches to Erin's wallet while the quorum's registration is in flight", async () => {
            const storage = makeStorage();
            const quorum = createQuorumApiEntry();
            const [alice] = quorum.members;
            // The API created the registration, waiting on the quorum's members; only its response was lost.
            const getSigner = vi.fn().mockResolvedValue({
                type: "device",
                locator: "device:newkey",
                publicKey: { x: "0x01", y: "0x02" },
                chains: { "base-sepolia": { id: "txn-add", status: "awaiting-approval" } },
            });
            const manager = makeRealSignerManager([quorum, asRecovery(EXTERNAL_WALLET_RECOVERY)], storage, {
                getSigner,
            });
            manager.selectRecoveryMember(asRecovery({ type: "email", email: alice.email }), alice.locator);
            const addSigner = vi.fn(async () => {
                manager.selectRecovery(1);
                throw new Error("network timeout");
            });
            const { service } = setup({ storage, manager, addSigner });

            await expect(service.recover()).rejects.toThrow("network timeout");

            expect(storage.deleteKey).not.toHaveBeenCalled();
        });

        it("falls back to the selected external wallet when the provider rejects device signers", async () => {
            const storage = makeStorage();
            const manager = makeRealSignerManager(
                [createQuorumApiEntry(), asRecovery(EXTERNAL_WALLET_RECOVERY)],
                storage
            );
            manager.selectRecovery(1);
            const addSigner = vi.fn().mockRejectedValue(new DeviceSignerNotSupportedError("unsupported"));
            const { service } = setup({ storage, manager, addSigner });

            await service.recover();

            expect(mockedAssembleSigner).toHaveBeenLastCalledWith(
                "base-sepolia",
                expect.objectContaining({ type: "external-wallet" }),
                storage
            );
            expect(manager.activeSigner).toBeDefined();
        });

        it("approves a pending device registration with the external wallet", async () => {
            const storage = makeStorage();
            const pendingDevice = makeSigner("device", "device:pendingKey");
            const manager = makeRealSignerManager(
                [createQuorumApiEntry(), asRecovery(EXTERNAL_WALLET_RECOVERY)],
                storage,
                {
                    signer: pendingDevice,
                    getSigner: vi.fn().mockResolvedValue({
                        type: "device",
                        locator: "device:pendingKey",
                        publicKey: { x: "0x01", y: "0x02" },
                        chains: { "base-sepolia": { id: "sig-1", status: "awaiting-approval" } },
                    }),
                }
            );
            const approveSignature = vi.fn().mockResolvedValue(undefined);
            const { service } = setup({ storage, manager, approveSignature });

            await service.recover();

            // The external wallet signs the approval as an argument; the shared active signer is never swapped to it.
            const recoverySigner = mockedAssembleSigner.mock.results.at(-1)?.value;
            expect(approveSignature).toHaveBeenCalledWith("sig-1", recoverySigner);
            expect(mockedAssembleSigner).toHaveBeenCalledWith(
                "base-sepolia",
                expect.objectContaining({ type: "external-wallet" }),
                storage
            );
        });

        it("leaves the pending device signer active while the external wallet approves its registration", async () => {
            const storage = makeStorage();
            const pendingDevice = makeSigner("device", "device:pendingKey");
            const manager = makeRealSignerManager(
                [createQuorumApiEntry(), asRecovery(EXTERNAL_WALLET_RECOVERY)],
                storage,
                {
                    signer: pendingDevice,
                    getSigner: vi.fn().mockResolvedValue({
                        type: "device",
                        locator: "device:pendingKey",
                        publicKey: { x: "0x01", y: "0x02" },
                        chains: { "base-sepolia": { id: "sig-1", status: "awaiting-approval" } },
                    }),
                }
            );
            let activeDuringApproval: SignerAdapter | undefined;
            const approveSignature = vi.fn(async () => {
                activeDuringApproval = manager.activeSigner;
            });
            const { service } = setup({ storage, manager, approveSignature });

            await service.recover();

            // A send running meanwhile reads this signer: it must never be the recovery method.
            expect(activeDuringApproval).toBe(pendingDevice);
        });
    });

    describe("recoverAfterDeviceKeyUnusable", () => {
        it("deletes the local key, clears the active signer, and registers a new device signer", async () => {
            const storage = makeStorage({
                getKey: vi.fn().mockResolvedValue(null),
                getSavedSignerLocator: vi.fn().mockResolvedValue("device:deadPublicKey"),
            });
            const activeDevice = makeSigner("device", "device:deadPublicKey", "success");
            const { service, signerManager, addSigner } = setup({
                storage,
                signerManager: {
                    activeSigner: activeDevice,
                    getSignerState: vi.fn().mockResolvedValue({
                        ...NULL_STATE,
                        signer: { status: "success" },
                    }),
                },
            });

            await service.recoverAfterDeviceKeyUnusable();

            expect(storage.deleteKey).toHaveBeenCalledWith(WALLET_ADDRESS);
            expect(signerManager.setActiveSigner).toHaveBeenCalledWith(undefined);
            expect(mockedCreateDeviceSigner).toHaveBeenCalled();
            expect(addSigner).toHaveBeenCalled();
            expect(service.needsRecovery).toBe(false);
        });

        it("still recovers when deleteKey fails but the key is already absent", async () => {
            const storage = makeStorage({
                deleteKey: vi.fn().mockRejectedValue(new Error("Key not found")),
                getKey: vi.fn().mockResolvedValue(null),
            });
            const { service, addSigner } = setup({ storage });

            await service.recoverAfterDeviceKeyUnusable();

            expect(storage.deleteKey).toHaveBeenCalledWith(WALLET_ADDRESS);
            expect(mockedCreateDeviceSigner).toHaveBeenCalled();
            expect(addSigner).toHaveBeenCalled();
        });

        it("refuses to recover when deleteKey fails and the broken key remains", async () => {
            const storage = makeStorage({
                deleteKey: vi.fn().mockRejectedValue(new Error("Keystore busy")),
                getKey: vi.fn().mockResolvedValue("deadPublicKey"),
            });
            const { service, addSigner } = setup({ storage });

            await expect(service.recoverAfterDeviceKeyUnusable()).rejects.toThrow(
                "Could not delete the permanently unusable device key"
            );
            expect(mockedCreateDeviceSigner).not.toHaveBeenCalled();
            expect(addSigner).not.toHaveBeenCalled();
        });

        it("does not delete again when an approved device signer is already resolved", async () => {
            const storage = makeStorage({
                getKey: vi.fn().mockResolvedValue("freshPublicKey"),
            });
            const activeDevice = makeSigner("device", "device:freshPublicKey", "success");
            const { service, addSigner } = setup({
                storage,
                signerManager: {
                    activeSigner: activeDevice,
                    getSignerState: vi.fn().mockResolvedValue({
                        ...NULL_STATE,
                        signer: { status: "success" },
                    }),
                },
            });
            // Seed resolved state via a successful recover first.
            await service.recover();
            expect(service.needsRecovery).toBe(false);
            storage.deleteKey.mockClear();
            mockedCreateDeviceSigner.mockClear();
            addSigner.mockClear();

            await service.recoverAfterDeviceKeyUnusable();

            expect(storage.deleteKey).not.toHaveBeenCalled();
            expect(mockedCreateDeviceSigner).not.toHaveBeenCalled();
        });
    });
});

function asRecovery(config: Record<string, unknown>): RecoverySignerConfigForChain<Chain> {
    return config as unknown as RecoverySignerConfigForChain<Chain>;
}
