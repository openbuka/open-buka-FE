import { BadgeCheck } from "lucide-react";
import type { VendorSettings } from "@/lib/vendor-settings";
import styles from "./verified-account-badge.module.css";

export function VerifiedAccountBadge({
  verification,
}: Pick<VendorSettings, "verification">) {
  if (verification?.status !== "verified") return null;

  return (
    <span
      className={styles.badge}
      role="img"
      aria-label="Verified account"
      title="Verified account"
    >
      <BadgeCheck size={17} aria-hidden="true" />
    </span>
  );
}
