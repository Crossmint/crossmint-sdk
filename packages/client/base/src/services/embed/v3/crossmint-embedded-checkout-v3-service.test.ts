import type { CrossmintApiClient } from "@crossmint/common-sdk-base";
import { describe, expect, test } from "vitest";
import { crossmintEmbeddedCheckoutV3Service } from "./crossmintEmbeddedCheckoutV3Service";

const API_CLIENT = {
    buildUrl: (path: string) => `https://staging.crossmint.com${path}`,
    crossmint: { apiKey: "ck_staging_key" },
    internalConfig: { sdkMetadata: { name: "test-sdk", version: "1.0.0" } },
} as unknown as CrossmintApiClient;

describe("crossmintEmbeddedCheckoutV3Service", () => {
    describe("iframe.getUrl", () => {
        test("tells the iframe to post only to this page's origin", () => {
            const url = new URL(
                crossmintEmbeddedCheckoutV3Service({ apiClient: API_CLIENT }).iframe.getUrl({ orderId: "order-1" })
            );

            expect(url.pathname).toBe("/sdk/2024-03-05/embedded-checkout");
            expect(url.searchParams.get("targetOrigin")).toBe(window.origin);
        });
    });
});
