export function businessShareUrl(slug: string, origin: string) {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  let base = origin;
  if (site) {
    try {
      const url = new URL(site);
      if (["https:", "http:"].includes(url.protocol)) base = url.origin;
    } catch {
      // A missing or invalid deployment URL falls back to the current site.
    }
  }
  return new URL(`/business/${encodeURIComponent(slug)}`, base).href;
}

export function socialShareLinks(name: string, url: string) {
  const text = `Discover ${name} on OpenBuka`;
  const query = (values: Record<string, string>) => new URLSearchParams(values);
  return [
    {
      id: "whatsapp",
      label: "WhatsApp",
      href: `https://wa.me/?${query({ text: `${text}\n${url}` })}`,
    },
    {
      id: "facebook",
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?${query({ u: url })}`,
    },
    {
      id: "x",
      label: "X",
      href: `https://x.com/intent/tweet?${query({ text, url })}`,
    },
    {
      id: "telegram",
      label: "Telegram",
      href: `https://t.me/share/url?${query({ url, text })}`,
    },
  ] as const;
}
