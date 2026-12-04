import { describe, expect, test } from "vitest";

import type { CrossmintEmbeddedCheckoutV3Props } from "@/types/embed/v3/CrossmintEmbeddedCheckoutV3Props";
import { crossmintEmbeddedCheckoutV3Service } from "./crossmintEmbeddedCheckoutV3Service";

const API_CLIENT = {
    buildUrl: (path: string) => `https://staging.crossmint.com${path}`,
    crossmint: { apiKey: "ck_staging_key" },
    internalConfig: { sdkMetadata: { name: "test-sdk", version: "1.0.0" } },
} as never;

describe("crossmintEmbeddedCheckoutV3Service.iframe.getUrl", () => {
    test("leaves the jwt and clientSecret out of the URL and asks for them over auth:set", () => {
        const props = {
            orderId: "order-1",
            clientSecret: "secret-1",
            jwt: "jwt-1",
            payment: { crypto: { enabled: false }, fiat: { enabled: true } },
        } as CrossmintEmbeddedCheckoutV3Props;

        const url = new URL(crossmintEmbeddedCheckoutV3Service({ apiClient: API_CLIENT }).iframe.getUrl(props));

        expect(url.searchParams.get("jwt")).toBeNull();
        expect(url.searchParams.get("clientSecret")).toBeNull();
        expect(url.searchParams.get("auth")).toBe("message");
        expect(url.searchParams.get("orderId")).toBe("order-1");
    });
});
