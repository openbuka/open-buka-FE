// Add the published store listings when they are available.
// Only direct, secure store links are exposed by the download buttons.
function storeLink(value: string | undefined, hostname: string) {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && url.hostname === hostname
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export const mobileAppLinks = {
  android: storeLink(
    process.env.NEXT_PUBLIC_ANDROID_APP_URL,
    "play.google.com",
  ),
  ios: storeLink(process.env.NEXT_PUBLIC_IOS_APP_URL, "apps.apple.com"),
};
