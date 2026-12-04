import Image from "next/image";
import type { CSSProperties } from "react";
import type { VendorSettings } from "@/lib/vendor-settings";
import styles from "./profile-avatar.module.css";

export function VendorProfileAvatar({
  settings,
  className,
  size = 76,
  preview,
}: {
  settings: Pick<VendorSettings, "photo" | "useDefaultAvatar" | "profile">;
  className?: string;
  size?: number;
  preview?: string;
}) {
  const { photo, useDefaultAvatar, profile } = settings;
  const src =
    preview ||
    photo ||
    (useDefaultAvatar ? "/images/vendor-shell/avatar-portrait.svg" : "");
  const initials = [profile.firstName, profile.lastName]
    .map((part) => Array.from(part.trim())[0] ?? "")
    .join("")
    .toUpperCase();

  return (
    <span
      className={[styles.avatar, className].filter(Boolean).join(" ")}
      style={{ "--avatar-size": size + "px" } as CSSProperties}
      aria-hidden="true"
    >
      {src ? (
        <Image src={src} width={size} height={size} alt="" unoptimized />
      ) : (
        initials || "V"
      )}
    </span>
  );
}
