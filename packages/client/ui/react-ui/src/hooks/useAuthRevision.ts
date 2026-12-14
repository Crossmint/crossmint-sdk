import { useState } from "react";

/**
 * Counts credential changes, starting at 0. Message auth keeps the credentials out of the iframe URL, so a new value
 * would not reload the iframe on its own; the count goes in the URL instead, and a reload keeps one buyer's checkout
 * from carrying on with another buyer's session. An empty string counts as no credential.
 */
export function useAuthRevision({ jwt, clientSecret }: { jwt?: string; clientSecret?: string }): number {
    const key = JSON.stringify([jwt || null, clientSecret || null]);
    // Stores information from the previous render, as the React docs for useState describe: React re-renders at once
    // with the new state, and a discarded render (Strict Mode, concurrent rendering) counts nothing.
    const [revision, setRevision] = useState({ key, count: 0 });
    if (revision.key !== key) {
        const next = { key, count: revision.count + 1 };
        setRevision(next);
        return next.count;
    }
    return revision.count;
}
