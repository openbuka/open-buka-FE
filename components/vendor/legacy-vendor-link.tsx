"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  navItems,
  settingsTabs,
  vendorSettingsPath,
} from "@/lib/vendor-navigation";

export function LegacyVendorLink({ fallbackPath }: { fallbackPath?: string }) {
  const router = useRouter();
  useEffect(() => {
    function followBookmark() {
      const { pathname, hash, search } = window.location;
      if (pathname !== "/vendor/dashboard") return;

      if (hash === "#dashboard" && !fallbackPath) {
        window.history.replaceState(null, "", pathname + search);
        return;
      }
      const tab = settingsTabs.find((key) => hash === "#settings/" + key);
      const page = navItems.find(({ key }) => hash === "#" + key);
      if (tab) {
        router.replace(vendorSettingsPath(tab) + search);
      } else if (page && page.key !== "dashboard") {
        router.replace("/vendor/" + page.key + search);
      } else if (fallbackPath) {
        router.replace(
          fallbackPath + search + (hash === "#dashboard" ? "" : hash),
        );
      }
    }
    followBookmark();
    window.addEventListener("hashchange", followBookmark);
    return () => window.removeEventListener("hashchange", followBookmark);
  }, [fallbackPath, router]);

  return fallbackPath ? (
    <>
      <Link href={fallbackPath}>Open your workspace</Link>
      <noscript>
        <meta httpEquiv="refresh" content={`0;url=${fallbackPath}`} />
      </noscript>
    </>
  ) : null;
}
