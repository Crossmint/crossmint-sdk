import type { CrossmintEmbeddedCheckoutV3Props } from "@/types/embed/v3/CrossmintEmbeddedCheckoutV3Props";
import { embeddedCheckoutV3IncomingEvents, embeddedCheckoutV3OutgoingEvents } from "@/types/embed/v3/events";
import { type IframeAuthUrlOptions, appendIframePropsToQueryParams } from "@/utils/iframeAuthUrl";

import { IFrameWindow } from "@crossmint/client-sdk-window";
import type { CrossmintApiClient } from "@crossmint/common-sdk-base";

export type CrossmintEmbeddedCheckoutV3ServiceProps = {
    apiClient: CrossmintApiClient;
};

export type EmbeddedCheckoutV3UrlOptions = IframeAuthUrlOptions & {
    /**
     * Counts credential changes. In message mode the credentials are not in the URL, so this parameter is what changes
     * the URL, and reloads the checkout, when they change. `0` adds nothing.
     */
    authRevision?: number;
};

export function crossmintEmbeddedCheckoutV3Service({ apiClient }: CrossmintEmbeddedCheckoutV3ServiceProps) {
    function getIFrameUrl(props: CrossmintEmbeddedCheckoutV3Props, options: EmbeddedCheckoutV3UrlOptions = {}) {
        const sdkMetadata = apiClient["internalConfig"].sdkMetadata;
        const urlWithPath = apiClient.buildUrl("/sdk/2024-03-05/embedded-checkout");
        const queryParams = new URLSearchParams();

        appendIframePropsToQueryParams(queryParams, props, options);
        if (options.authRevision) {
            queryParams.set("authRevision", String(options.authRevision));
        }

        queryParams.append("apiKey", apiClient.crossmint.apiKey);
        queryParams.append("sdkMetadata", JSON.stringify(sdkMetadata));

        return `${urlWithPath}?${queryParams.toString()}`;
    }

    function createIframeClient(iframe: HTMLIFrameElement) {
        return IFrameWindow.initExistingIFrame(iframe, {
            incomingEvents: embeddedCheckoutV3IncomingEvents,
            outgoingEvents: embeddedCheckoutV3OutgoingEvents,
        });
    }

    return {
        iframe: {
            getUrl: getIFrameUrl,
            createClient: createIframeClient,
        },
    };
}
