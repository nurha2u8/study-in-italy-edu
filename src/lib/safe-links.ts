/** Never render executable or protocol-relative model-generated links. */
export function safeChatLink(value: string): { href: string; internal: boolean } | null {
  const href = value.trim();
  const forbidden = [...href].some((character) => {
    const code = character.charCodeAt(0);
    return code <= 32 || code === 127 || character === "\\";
  });
  if (!href || forbidden) return null;
  if (href.startsWith("/") && !href.startsWith("//")) return { href, internal: true };
  try {
    const url = new URL(href);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    return { href: url.href, internal: false };
  } catch {
    return null;
  }
}
