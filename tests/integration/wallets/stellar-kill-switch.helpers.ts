// Everything the Stellar kill switch PoC test cannot know until the API agent reports.
// The lead fills in the values marked TO FILL; until then the paused cases fail on purpose.

/** The suite runs only when asked: it needs a local API (`CROSSMINT_BASE_URL`) built from the PoC branch. */
export const KILL_SWITCH_POC_ENABLED = process.env.STELLAR_KILL_SWITCH_POC === "1";

/** Wallet version ids in the API: version 3 has no release, so the ids mark PoC builds. */
export const WALLET_VERSION_LEGACY = "v3.0.0-poc";
export const WALLET_VERSION_KILL_SWITCH = "v4.0.0-poc";

/** How the API refuses an operation of a paused wallet. TO FILL: status and code from the API agent. */
export const PAUSED_WALLET_ERROR = {
    status: 423,
    code: "TO_FILL_WALLET_PAUSED",
} as const;

export type PauseScope =
    | { scope: "global" }
    | { scope: "project"; projectId: string }
    | { scope: "wallet"; address: string };

/** Sets the registry's pause flag for `target`. TO FILL: the API agent's pause script or internal endpoint. */
export async function pause(target: PauseScope): Promise<void> {
    throw new Error(`pause(${target.scope}) is not wired yet: fill it in from the API agent's pause function`);
}

/** Clears the registry's pause flag for `target`. TO FILL: the API agent's unpause script or internal endpoint. */
export async function unpause(target: PauseScope): Promise<void> {
    throw new Error(`unpause(${target.scope}) is not wired yet: fill it in from the API agent's pause function`);
}
