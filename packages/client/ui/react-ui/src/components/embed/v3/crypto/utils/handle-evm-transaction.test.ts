import type { EmbeddedCheckoutV3IFrameEmitter } from "@crossmint/client-sdk-base";
import type { BlockchainIncludingTestnet } from "@crossmint/common-sdk-base";
import type { Wallet } from "@dynamic-labs/sdk-react-core";
import { describe, expect, test } from "vitest";
import { mockDeep } from "vitest-mock-extended";
import { handleEvmTransaction } from "./handleEvmTransaction";

describe("handleEvmTransaction", () => {
    // Removed from the SDK while the checkout iframe may still offer them as payment chains.
    describe.each(["scroll", "story", "space"])("when paying on %s, a chain with no chain ID", (chain) => {
        test("reports the payment as failed without switching the wallet's network", async () => {
            const primaryWallet = mockDeep<Wallet>();
            const iframeClient = mockDeep<EmbeddedCheckoutV3IFrameEmitter>();

            await handleEvmTransaction({
                primaryWallet,
                chain: chain as BlockchainIncludingTestnet,
                serializedTransaction: "0x",
                iframeClient,
            });

            expect(primaryWallet.connector.switchNetwork).not.toHaveBeenCalled();
            expect(iframeClient.send).toHaveBeenCalledWith("crypto:send-transaction:failed", {
                error: `Chain ${chain} is not supported`,
            });
        });
    });
});
