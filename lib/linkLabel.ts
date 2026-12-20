/** "https://www.example.com/x" → "example.com"; tolerates a missing scheme; never throws. */
export function linkLabel(link: string): string {
  try {
    const url = new URL(/^[a-z]+:\/\//i.test(link) ? link : `https://${link}`);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return link;
  }
}

/** Href that works even when the owner left out the scheme. */
export function linkHref(link: string): string {
  return /^[a-z]+:\/\//i.test(link) || link.startsWith("mailto:") ? link : `https://${link}`;
}
