import {
    type Crossmint,
    APIKeyEnvironmentPrefix,
    APIKeyUsageOrigin,
    ApiClientError,
    CrossmintApiClient,
} from "@crossmint/common-sdk-base";

import { SDK_NAME, SDK_VERSION } from "../utils/constants";
import { InvalidApiKeyError } from "../utils/errors";
import { walletsLogger } from "../logger/init";

import type {
    CreateWalletParams,
    CreateWalletResponse,
    GetWalletResponse,
    CreateTransactionParams,
    CreateTransactionResponse,
    ApproveTransactionParams,
    ApproveTransactionResponse,
    CancelTransactionResponse,
    GetTransactionResponse,
    CreateSignatureParams,
    CreateSignatureResponse,
    ApproveSignatureParams,
    ApproveSignatureResponse,
    GetSignatureResponse,
    GetSignaturesResponse,
    GetTransactionsResponse,
    GetBalanceResponse,
    RegisterSignerParams,
    RegisterSignerResponse,
    RemoveSignerParams,
    RemoveSignerResponse,
    RegisterRecoveryMethodParams,
    RegisterRecoveryMethodResponse,
    RemoveRecoveryMethodParams,
    RemoveRecoveryMethodResponse,
    GetSignerResponse,
    WalletLocator,
    SendParams,
    SendResponse,
    GetTransfersResponse,
    FundWalletResponse,
    FundWalletParams,
} from "./types";
import type { Chain } from "../chains/chains";

// The wallets API's 422 when a request already has every approval it needs (crossbit-main `approval-processor.ts`).
const APPROVALS_ALREADY_COMPLETE_MESSAGE = "Already has the required number of approvals";

class ApiClient extends CrossmintApiClient {
    private apiPrefix = "api/2025-06-09/wallets";
    private unstableApiPrefix = "api/unstable/wallets";

    constructor(crossmint: Crossmint) {
        super(crossmint, {
            internalConfig: {
                sdkMetadata: { name: SDK_NAME, version: SDK_VERSION },
            },
        });
    }

    async createWallet(params: CreateWalletParams): Promise<CreateWalletResponse> {
        const path = this.isServerSide ? `${this.apiPrefix}` : `${this.apiPrefix}/me`;
        walletsLogger.info("wallets.api.createWallet", {
            chainType: params.chainType,
            walletType: params.type,
        });

        const response = await this.post(path, {
            body: JSON.stringify(params),
            headers: this.headers,
        });
        const result = await response.json();
        if ("error" in result) {
            walletsLogger.error("wallets.api.createWallet.error", {
                error: result.error,
                chainType: params.chainType,
            });
        } else if ("address" in result) {
            walletsLogger.info("wallets.api.createWallet.success", {
                address: result.address,
                chainType: params.chainType,
            });
        }
        return result;
    }

    async getWallet(locator: WalletLocator): Promise<GetWalletResponse> {
        walletsLogger.info("wallets.api.getWallet", { locator });
        const response = await this.get(`${this.apiPrefix}/${locator}`, {
            headers: this.headers,
        });
        const result = await response.json();
        if ("error" in result) {
            walletsLogger.warn("wallets.api.getWallet.error", {
                locator,
                error: result.error,
            });
        } else if ("address" in result) {
            walletsLogger.info("wallets.api.getWallet.success", {
                address: result.address,
                locator,
            });
        }
        return result;
    }

    async createTransaction(
        walletLocator: WalletLocator,
        params: CreateTransactionParams
    ): Promise<CreateTransactionResponse> {
        const response = await this.post(`${this.apiPrefix}/${walletLocator}/transactions`, {
            body: JSON.stringify(params),
            headers: this.headers,
        });
        return response.json();
    }

    async approveTransaction(
        walletLocator: WalletLocator,
        transactionId: string,
        params: ApproveTransactionParams
    ): Promise<ApproveTransactionResponse> {
        const response = await this.post(`${this.apiPrefix}/${walletLocator}/transactions/${transactionId}/approvals`, {
            body: JSON.stringify(params),
            headers: this.headers,
        });
        const body = await response.json();
        // Another approver completed the transaction first: return its current state instead of the error.
        if (response.status === 422 && body?.message === APPROVALS_ALREADY_COMPLETE_MESSAGE) {
            return this.getTransaction(walletLocator, transactionId);
        }
        return body;
    }

    async getTransaction(walletLocator: WalletLocator, transactionId: string): Promise<GetTransactionResponse> {
        const response = await this.get(`${this.apiPrefix}/${walletLocator}/transactions/${transactionId}`, {
            headers: this.headers,
        });
        return response.json();
    }

    async cancelTransaction(walletLocator: WalletLocator, transactionId: string): Promise<CancelTransactionResponse> {
        const response = await this.patch(`${this.apiPrefix}/${walletLocator}/transactions/${transactionId}`, {
            body: JSON.stringify({ status: "cancelled" }),
            headers: this.headers,
        });
        return response.json();
    }

    async createSignature(
        walletLocator: WalletLocator,
        params: CreateSignatureParams
    ): Promise<CreateSignatureResponse> {
        const response = await this.post(`${this.apiPrefix}/${walletLocator}/signatures`, {
            body: JSON.stringify(params),
            headers: this.headers,
        });
        return response.json();
    }

    async approveSignature(
        walletLocator: WalletLocator,
        signatureId: string,
        params: ApproveSignatureParams
    ): Promise<ApproveSignatureResponse> {
        const response = await this.post(`${this.apiPrefix}/${walletLocator}/signatures/${signatureId}/approvals`, {
            body: JSON.stringify(params),
            headers: this.headers,
        });
        const body = await response.json();
        // Another approver completed the signature first: return its current state instead of the error.
        if (response.status === 422 && body?.message === APPROVALS_ALREADY_COMPLETE_MESSAGE) {
            return this.getSignature(walletLocator, signatureId);
        }
        return body;
    }

    async getSignature(walletLocator: WalletLocator, signatureId: string): Promise<GetSignatureResponse> {
        const response = await this.get(`${this.apiPrefix}/${walletLocator}/signatures/${signatureId}`, {
            headers: this.headers,
        });
        return response.json();
    }

    async getTransactions(
        walletLocator: WalletLocator,
        params?: { page: number; perPage: number }
    ): Promise<GetTransactionsResponse> {
        const query = params != null ? `?page=${params.page}&perPage=${params.perPage}` : "";
        const response = await this.get(`${this.apiPrefix}/${walletLocator}/transactions${query}`, {
            headers: this.headers,
        });
        return response.json();
    }

    async getSignatures(
        walletLocator: WalletLocator,
        params: { page: number; perPage: number }
    ): Promise<GetSignaturesResponse> {
        const response = await this.get(
            `${this.apiPrefix}/${walletLocator}/signatures?page=${params.page}&perPage=${params.perPage}`,
            { headers: this.headers }
        );
        return response.json();
    }

    async getNfts(params: {
        address: string;
        perPage: number;
        page: number;
        chain: string;
    }): Promise<unknown> {
        const queryParams = new URLSearchParams();
        queryParams.append("page", params.page.toString());
        queryParams.append("perPage", params.perPage.toString());
        const identifier = `${params.chain}:${params.address}`;
        const response = await this.get(`${this.apiPrefix}/${identifier}/nfts?${queryParams.toString()}`, {
            headers: this.headers,
        });
        return response.json();
    }

    async getTransfers(
        walletLocator: WalletLocator,
        params: { chain: Chain; tokens?: string; status: "successful" | "failed" }
    ): Promise<GetTransfersResponse> {
        const queryParams = new URLSearchParams();
        queryParams.append("chain", params.chain.toString());
        if (params.tokens != null) {
            queryParams.append("tokens", params.tokens);
        }
        queryParams.append("status", params.status);
        const response = await this.get(
            `${this.unstableApiPrefix}/${walletLocator}/transfers?${queryParams.toString()}`,
            {
                headers: this.headers,
            }
        );
        return response.json();
    }

    async getBalance(
        walletLocator: WalletLocator,
        params: {
            chains: Chain[];
            tokens: string[];
        }
    ): Promise<GetBalanceResponse> {
        const queryParams = new URLSearchParams();
        queryParams.append("tokens", params.tokens.join(","));
        queryParams.append("chains", params.chains.join(","));
        const response = await this.get(`${this.apiPrefix}/${walletLocator}/balances?${queryParams.toString()}`, {
            headers: this.headers,
        });
        return response.json();
    }

    async fundWallet(walletLocator: WalletLocator, params: FundWalletParams): Promise<FundWalletResponse> {
        if (this.environment === APIKeyEnvironmentPrefix.PRODUCTION) {
            throw new Error("Funding wallets is only supported in staging environment");
        }
        const response = await this.post(`api/v1-alpha2/wallets/${walletLocator}/balances`, {
            body: JSON.stringify(params),
            headers: this.headers,
        });
        return response.json();
    }

    async registerSigner(walletLocator: WalletLocator, params: RegisterSignerParams): Promise<RegisterSignerResponse> {
        const response = await this.post(`${this.apiPrefix}/${walletLocator}/signers`, {
            body: JSON.stringify(params),
            headers: this.headers,
        });
        return response.json();
    }

    async removeSigner(
        walletLocator: WalletLocator,
        signer: string,
        params: RemoveSignerParams
    ): Promise<RemoveSignerResponse> {
        const encodedSigner = encodeURIComponent(signer);
        const queryParams = new URLSearchParams();
        if (params.chain) {
            queryParams.append("chain", params.chain);
        }
        if (params.approver != null) {
            queryParams.append("approver", params.approver);
        }
        appendApprovingMembers(queryParams, params.approvingMembers);
        const url = `${this.apiPrefix}/${walletLocator}/signers/${encodedSigner}${queryParams.size > 0 ? `?${queryParams.toString()}` : ""}`;
        const response = await this.delete(url, {
            headers: this.headers,
        });
        return response.json();
    }

    async registerRecoveryMethod(
        walletLocator: WalletLocator,
        params: RegisterRecoveryMethodParams
    ): Promise<RegisterRecoveryMethodResponse> {
        const response = await this.post(`${this.apiPrefix}/${walletLocator}/recovery-methods`, {
            body: JSON.stringify(params),
            headers: this.headers,
        });
        return response.json();
    }

    async removeRecoveryMethod(
        walletLocator: WalletLocator,
        signer: string,
        params: RemoveRecoveryMethodParams
    ): Promise<RemoveRecoveryMethodResponse> {
        const encodedSigner = encodeURIComponent(signer);
        const queryParams = new URLSearchParams();
        if (params.chain != null) {
            queryParams.append("chain", params.chain);
        }
        queryParams.append("approver", params.approver);
        appendApprovingMembers(queryParams, params.approvingMembers);
        const response = await this.delete(
            `${this.apiPrefix}/${walletLocator}/recovery-methods/${encodedSigner}?${queryParams.toString()}`,
            {
                headers: this.headers,
            }
        );
        return response.json();
    }

    async getSigner(walletLocator: WalletLocator, signer: string): Promise<GetSignerResponse> {
        const encodedSigner = encodeURIComponent(signer);
        const response = await this.get(`${this.apiPrefix}/${walletLocator}/signers/${encodedSigner}`, {
            headers: this.headers,
        });
        if (!response.ok) {
            let responseBody: string | null = null;
            try {
                responseBody = await response.text();
            } catch {}
            throw new ApiClientError(
                `API request failed: ${response.status} ${response.statusText}`,
                response.status,
                response.statusText,
                responseBody
            );
        }
        return response.json();
    }

    async send(walletLocator: WalletLocator, tokenLocator: string, params: SendParams): Promise<SendResponse> {
        walletsLogger.info("wallets.api.send", {
            walletLocator,
            tokenLocator,
            recipient: params.recipient,
        });
        const response = await this.post(`${this.apiPrefix}/${walletLocator}/tokens/${tokenLocator}/transfers`, {
            body: JSON.stringify(params),
            headers: this.headers,
        });
        const result = await response.json();
        if ("error" in result) {
            walletsLogger.error("wallets.api.send.error", {
                walletLocator,
                tokenLocator,
                error: result.error,
            });
        } else if ("id" in result) {
            walletsLogger.info("wallets.api.send.success", {
                walletLocator,
                transactionId: result.id,
            });
        }
        return result;
    }

    public get isServerSide() {
        return this.parsedAPIKey.usageOrigin === APIKeyUsageOrigin.SERVER;
    }

    public get environment() {
        if (!this.parsedAPIKey.isValid) {
            throw new InvalidApiKeyError("Invalid API key");
        }
        return this.parsedAPIKey.environment;
    }

    public get projectId() {
        if (!this.parsedAPIKey.isValid) {
            throw new InvalidApiKeyError("Invalid API key");
        }
        return this.parsedAPIKey.projectId;
    }

    private get headers() {
        const headers: Record<string, string> = {
            "Content-Type": "application/json",
        };
        return headers;
    }
}

export { ApiClient };

function appendApprovingMembers(queryParams: URLSearchParams, approvingMembers: string[] | undefined): void {
    for (const member of approvingMembers ?? []) {
        queryParams.append("approvingMembers", member);
    }
}
