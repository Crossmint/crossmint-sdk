// React Native's URL polyfill does not implement `origin` on every version.
export function pageOrigin(url: string | null | undefined): string | null {
    const match = url?.match(/^(https?:\/\/[^/?#]+)/i);
    return match ? match[1].toLowerCase() : null;
}
