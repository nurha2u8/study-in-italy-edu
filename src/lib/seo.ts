export const PRODUCTION_ORIGIN = "https://it.alii.uk";

/**
 * Build an absolute, query-independent canonical URL on the production host.
 */
export function buildCanonicalUrl(pathname?: string | null): string {
  if (!pathname || pathname === "/") {
    return `${PRODUCTION_ORIGIN}/`;
  }
  const withoutQueryOrHash = pathname.split(/[?#]/)[0] || "/";
  if (withoutQueryOrHash === "/") {
    return `${PRODUCTION_ORIGIN}/`;
  }
  const prefixed = withoutQueryOrHash.startsWith("/")
    ? withoutQueryOrHash
    : `/${withoutQueryOrHash}`;
  const trimmed = prefixed.replace(/\/+$/, "");
  return `${PRODUCTION_ORIGIN}${trimmed || "/"}`;
}
