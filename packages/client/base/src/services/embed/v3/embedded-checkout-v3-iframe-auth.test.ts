import { describe, expect, test } from "vitest";

import type { CrossmintEmbeddedCheckoutV3Props } from "@/types/embed/v3/CrossmintEmbeddedCheckoutV3Props";
import {
    type EmbeddedCheckoutV3UrlOptions,
    crossmintEmbeddedCheckoutV3Service,
} from "./crossmintEmbeddedCheckoutV3Service";

const API_CLIENT = {
    buildUrl: (path: string) => `https://staging.crossmint.com${path}`,
    crossmint: { apiKey: "ck_staging_key" },
    internalConfig: { sdkMetadata: { name: "test-sdk", version: "1.0.0" } },
} as never;

function iframeUrl(credentials: { jwt?: string; clientSecret?: string }, options?: EmbeddedCheckoutV3UrlOptions) {
    const props = {
        orderId: "order-1",
        ...credentials,
        payment: { crypto: { enabled: false }, fiat: { enabled: true } },
    } as CrossmintEmbeddedCheckoutV3Props;
    return new URL(crossmintEmbeddedCheckoutV3Service({ apiClient: API_CLIENT }).iframe.getUrl(props, options));
}

describe("crossmintEmbeddedCheckoutV3Service.iframe.getUrl", () => {
    test.each([
        {
            name: "without the option, the credentials stay in the URL",
            credentials: { jwt: "jwt-1", clientSecret: "secret-1" },
            options: undefined,
            expected: { jwt: "jwt-1", clientSecret: "secret-1", auth: null },
        },
        {
            name: "with auth message, the URL has the flag and no credential",
            credentials: { jwt: "jwt-1", clientSecret: "secret-1" },
            options: { auth: "message" },
            expected: { jwt: null, clientSecret: null, auth: "message" },
        },
        {
            name: "with auth message and only a client secret, the URL has the flag",
            credentials: { clientSecret: "secret-1" },
            options: { auth: "message" },
            expected: { jwt: null, clientSecret: null, auth: "message" },
        },
        {
            name: "with auth message and no credential, the URL has no flag",
            credentials: {},
            options: { auth: "message" },
            expected: { jwt: null, clientSecret: null, auth: null },
        },
        {
            name: "with auth message and empty credentials, the URL has no flag",
            credentials: { jwt: "", clientSecret: "" },
            options: { auth: "message" },
            expected: { jwt: null, clientSecret: null, auth: null },
        },
    ] as const)("$name", ({ credentials, options, expected }) => {
        const url = iframeUrl(credentials, options);

        expect({
            jwt: url.searchParams.get("jwt"),
            clientSecret: url.searchParams.get("clientSecret"),
            auth: url.searchParams.get("auth"),
        }).toEqual(expected);
        expect(url.searchParams.get("orderId")).toBe("order-1");
    });

    test.each([
        { authRevision: undefined, expected: null },
        { authRevision: 0, expected: null },
        { authRevision: 2, expected: "2" },
    ])("authRevision $authRevision gives the parameter $expected", ({ authRevision, expected }) => {
        const url = iframeUrl({ jwt: "jwt-1" }, { auth: "message", authRevision });

        expect(url.searchParams.get("authRevision")).toBe(expected);
        expect(url.searchParams.get("apiKey")).toBe("ck_staging_key");
    });
});
