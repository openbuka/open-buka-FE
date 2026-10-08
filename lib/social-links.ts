function profileUrl(value: string | undefined, domains: string[]) {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" &&
      domains.includes(url.hostname.replace(/^www\./, "")) &&
      url.pathname !== "/" &&
      !url.username &&
      !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export const socialLinks = [
  {
    id: "instagram",
    label: "Instagram",
    href: profileUrl(process.env.NEXT_PUBLIC_INSTAGRAM_URL, ["instagram.com"]),
  },
  {
    id: "tiktok",
    label: "TikTok",
    href: profileUrl(process.env.NEXT_PUBLIC_TIKTOK_URL, ["tiktok.com"]),
  },
  {
    id: "facebook",
    label: "Facebook",
    href: profileUrl(process.env.NEXT_PUBLIC_FACEBOOK_URL, ["facebook.com"]),
  },
  {
    id: "x",
    label: "X",
    href: profileUrl(process.env.NEXT_PUBLIC_X_URL, ["x.com", "twitter.com"]),
  },
] as const;
