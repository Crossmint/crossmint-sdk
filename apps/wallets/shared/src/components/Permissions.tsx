import { useState, useEffect, useCallback } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView } from "react-native";
import { SIGNER_TYPES, type SignerType } from "../types/signer";
import { getSignerLocator, signerLabel, buildSignerConfig } from "../utils/signerUtils";

const inputStyle = {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    backgroundColor: "#fff",
} as const;

const separator = <View style={{ height: 1, backgroundColor: "#E5E7EB", marginVertical: 12 }} />;

interface PermissionsProps {
    wallet: any;
    createDeviceSigner?: (...args: any[]) => any;
    createPasskeySigner?: (...args: any[]) => any;
    buildExternalWalletSignerFn?: (chain: string, privateKey: string) => any;
}

export function Permissions({
    wallet,
    createDeviceSigner,
    createPasskeySigner,
    buildExternalWalletSignerFn,
}: PermissionsProps) {
    const [signers, setSigners] = useState<any[]>([]);
    const [signerType, setSignerType] = useState<SignerType>("device");
    const [fields, setFields] = useState<Record<string, string>>({});
    const [selectedSigner, setSelectedSigner] = useState<any>(null);
    const [selectedLocator, setSelectedLocator] = useState<string>("");
    const [usePrivateKey, setUsePrivateKey] = useState("");
    const [recoveryNeeded, setRecoveryNeeded] = useState<boolean | null>(null);
    const [status, setStatus] = useState("");

    const setField = (key: string, value: string) => setFields((prev) => ({ ...prev, [key]: value }));

    const loadSigners = useCallback(async () => {
        if (wallet == null) return;
        const res = await wallet.signers();
        setSigners(res ?? []);
    }, [wallet]);

    useEffect(() => {
        loadSigners();
    }, [loadSigners]);

    const selectSigner = (s: any) => {
        const locator = getSignerLocator(s);
        setSelectedSigner(s);
        setSelectedLocator(locator);
    };

    const handleUseSigner = async () => {
        if (wallet == null) return;
        setStatus("");
        try {
            if (selectedSigner == null) {
                setStatus("Select a registered signer first");
                return;
            }
            if (selectedLocator.startsWith("external-wallet:") && buildExternalWalletSignerFn && usePrivateKey) {
                const config = buildExternalWalletSignerFn(wallet.chain, usePrivateKey);
                await wallet.useSigner(config as any);
                setStatus(`Active signer: external-wallet (${config.address.slice(0, 10)}...)`);
            } else {
                const { status: _status, ...config } = selectedSigner;
                await wallet.useSigner(config as any);
                setStatus(`Active signer: ${selectedSigner.type} (${selectedLocator})`);
            }
        } catch (e: any) {
            setStatus(`useSigner error: ${e.message ?? e}`);
        }
    };

    const handleAddSigner = async () => {
        if (wallet == null) return;
        setStatus("");
        try {
            let signer: any;
            if (signerType === "device") {
                const descriptor = await createDeviceSigner?.();
                if (descriptor == null) throw new Error("createDeviceSigner not available");
                signer = descriptor;
            } else if (signerType === "passkey") {
                const name = fields.name || "passkey";
                const descriptor = await createPasskeySigner?.(name);
                if (descriptor == null) throw new Error("createPasskeySigner not available");
                signer = descriptor;
            } else if (signerType === "external-wallet" && buildExternalWalletSignerFn && fields.privateKey) {
                signer = buildExternalWalletSignerFn(wallet.chain, fields.privateKey);
            } else {
                signer = buildSignerConfig(signerType, fields);
            }
            await wallet.addSigner(signer as any);
            setStatus(signerType === "external-wallet" ? "Signer added to wallet." : `Added ${signerType} signer`);
            await loadSigners();
        } catch (e: any) {
            setStatus(`addSigner error: ${e.message ?? e}`);
        }
    };

    const checkRecovery = () => {
        if (wallet == null) return;
        setRecoveryNeeded(wallet.needsRecovery());
    };

    const handleRecover = async () => {
        if (wallet == null) return;
        setStatus("");
        try {
            await wallet.recover();
            setStatus("Recovery complete");
            setRecoveryNeeded(false);
        } catch (e: any) {
            setStatus(`Recovery error: ${e.message ?? e}`);
        }
    };

    const isExternalWalletSelected = selectedLocator.startsWith("external-wallet:");

    return (
        <View style={{ backgroundColor: "#F7F8FA", borderRadius: 12, padding: 16 }}>
            {/* ── Registered Signers ── */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontSize: 12, color: "#6B7280", textTransform: "uppercase", fontWeight: "600" }}>
                    Registered Signers
                </Text>
                <TouchableOpacity onPress={loadSigners}>
                    <Text style={{ color: "#13b601", fontWeight: "500" }}>Refresh</Text>
                </TouchableOpacity>
            </View>
            <ScrollView testID="signers-list" style={{ maxHeight: 160, marginTop: 8 }}>
                {/* Recovery method */}
                {wallet &&
                    (() => {
                        const recovery = (wallet as any).recovery;
                        if (recovery == null) return null;
                        const locator = getSignerLocator(recovery);
                        const isSelected = locator === selectedLocator;
                        return (
                            <TouchableOpacity
                                onPress={() => selectSigner(recovery)}
                                style={{
                                    padding: 8,
                                    marginBottom: 4,
                                    borderRadius: 6,
                                    backgroundColor: isSelected ? "#e8fae6" : "#FFF7ED",
                                    borderWidth: 1,
                                    borderColor: isSelected ? "#13b601" : "#F59E0B",
                                }}
                            >
                                <Text style={{ fontSize: 12, fontWeight: "600" }}>
                                    {signerLabel(recovery)} (recovery)
                                </Text>
                                <Text style={{ fontSize: 10, color: "#6B7280", marginTop: 1 }}>{locator}</Text>
                            </TouchableOpacity>
                        );
                    })()}
                {/* Operational signers */}
                {signers.length === 0 && <Text style={{ fontSize: 12, color: "#6B7280" }}>No signers loaded</Text>}
                {signers.map((s, i) => {
                    const locator = getSignerLocator(s);
                    const isSelected = locator === selectedLocator;
                    return (
                        <TouchableOpacity
                            key={i}
                            onPress={() => selectSigner(s)}
                            style={{
                                padding: 8,
                                marginBottom: 4,
                                borderRadius: 6,
                                backgroundColor: isSelected ? "#e8fae6" : "#fff",
                                borderWidth: 1,
                                borderColor: isSelected ? "#13b601" : "#E5E7EB",
                            }}
                        >
                            <Text style={{ fontSize: 12, fontWeight: "600" }}>{signerLabel(s)}</Text>
                            {s.type === "device" && s.publicKey != null && (
                                <Text testID="signer-key-type-label" style={{ fontSize: 10, marginTop: 1 }}>
                                    Key type: {typeof s.publicKey === "string" ? "ML-DSA-87" : "P-256"}
                                </Text>
                            )}
                            <Text style={{ fontSize: 10, color: "#6B7280", marginTop: 1 }}>{locator}</Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {separator}

            {/* ── Use Signer ── */}
            <Text style={{ fontSize: 12, color: "#6B7280", textTransform: "uppercase", fontWeight: "600" }}>
                Use Signer
            </Text>
            <Text style={{ fontSize: 10, color: "#6B7280", marginTop: 2 }}>
                Tap a registered signer above to select it.
            </Text>
            <Text style={{ ...inputStyle, color: selectedLocator ? "#1A1A1A" : "#9CA3AF" }}>
                {selectedLocator || "No signer selected"}
            </Text>
            {isExternalWalletSelected && buildExternalWalletSignerFn && (
                <TextInput
                    style={inputStyle}
                    secureTextEntry
                    placeholder="Private key (0x...) for this external wallet"
                    value={usePrivateKey}
                    onChangeText={setUsePrivateKey}
                    autoCapitalize="none"
                />
            )}
            <TouchableOpacity
                style={{ backgroundColor: "#13b601", padding: 12, borderRadius: 8, alignItems: "center", marginTop: 8 }}
                onPress={handleUseSigner}
            >
                <Text style={{ color: "#fff", fontWeight: "600" }}>Use Signer</Text>
            </TouchableOpacity>

            {separator}

            {/* ── Add Signer ── */}
            <Text style={{ fontSize: 12, color: "#6B7280", textTransform: "uppercase", fontWeight: "600" }}>
                Add New Signer
            </Text>
            <Text style={{ fontSize: 10, color: "#6B7280", marginTop: 2 }}>
                Create and register a new signer on this wallet.
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {SIGNER_TYPES.map((t) => (
                    <TouchableOpacity
                        key={t}
                        onPress={() => {
                            setSignerType(t);
                            setFields({});
                        }}
                        style={{
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 6,
                            backgroundColor: signerType === t ? "#13b601" : "#fff",
                            borderWidth: 1,
                            borderColor: signerType === t ? "#13b601" : "#E5E7EB",
                        }}
                    >
                        <Text style={{ fontSize: 12, color: signerType === t ? "#fff" : "#1A1A1A", fontWeight: "500" }}>
                            {t}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {signerType === "passkey" && (
                <TextInput
                    style={inputStyle}
                    placeholder="name (e.g. 'My Yubikey')"
                    value={fields.name ?? ""}
                    onChangeText={(v) => setField("name", v)}
                    autoCapitalize="none"
                />
            )}
            {signerType === "external-wallet" &&
                (buildExternalWalletSignerFn ? (
                    <TextInput
                        style={inputStyle}
                        secureTextEntry
                        placeholder="Private key (0x... for EVM, secret for Stellar, [bytes] for Solana)"
                        value={fields.privateKey ?? ""}
                        onChangeText={(v) => setField("privateKey", v)}
                        autoCapitalize="none"
                    />
                ) : (
                    <TextInput
                        style={inputStyle}
                        placeholder="address (e.g. 0x1234...)"
                        value={fields.address ?? ""}
                        onChangeText={(v) => setField("address", v)}
                        autoCapitalize="none"
                    />
                ))}
            <TouchableOpacity
                testID="signers-add-button"
                style={{
                    backgroundColor: "#fff",
                    padding: 12,
                    borderRadius: 8,
                    alignItems: "center",
                    marginTop: 8,
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                }}
                onPress={handleAddSigner}
            >
                <Text style={{ fontWeight: "600" }}>Add Signer</Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 10, color: "#6B7280", marginTop: 4 }}>
                Triggers recovery (OTP) if needed. Recovery methods: 1 per wallet.
            </Text>

            {separator}

            {/* ── Recovery ── */}
            <Text style={{ fontSize: 12, color: "#6B7280", textTransform: "uppercase", fontWeight: "600" }}>
                Recovery
            </Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                <TouchableOpacity
                    style={{
                        flex: 1,
                        backgroundColor: "#fff",
                        padding: 10,
                        borderRadius: 8,
                        alignItems: "center",
                        borderWidth: 1,
                        borderColor: "#E5E7EB",
                    }}
                    onPress={checkRecovery}
                >
                    <Text style={{ fontWeight: "500" }}>Check</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={{ flex: 1, backgroundColor: "#13b601", padding: 10, borderRadius: 8, alignItems: "center" }}
                    onPress={handleRecover}
                >
                    <Text style={{ color: "#fff", fontWeight: "600" }}>Recover</Text>
                </TouchableOpacity>
            </View>
            {recoveryNeeded !== null && (
                <Text style={{ fontSize: 12, color: "#6B7280", marginTop: 8 }}>
                    Needs recovery: {recoveryNeeded ? "Yes" : "No"}
                </Text>
            )}

            {status !== "" && (
                <Text
                    style={{
                        fontSize: 11,
                        fontFamily: "monospace",
                        backgroundColor: "#fff",
                        padding: 8,
                        borderRadius: 6,
                        marginTop: 8,
                    }}
                >
                    {status}
                </Text>
            )}
        </View>
    );
}
