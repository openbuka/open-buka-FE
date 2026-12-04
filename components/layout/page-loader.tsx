"use client";

import { useEffect, useRef } from "react";
import { animate } from "motion/mini";
import styles from "./page-loader.module.css";

export function PageLoader({
  label = "Loading page…",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  const ring = useRef<SVGPathElement>(null);

  useEffect(() => {
    const path = ring.current;
    if (!path || !path.animate) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rotation: ReturnType<typeof animate> | undefined;
    const syncRotation = () => {
      rotation?.cancel();
      if (preference.matches) return;
      rotation = animate(
        path,
        { transform: ["rotate(0deg)", "rotate(360deg)"] },
        { duration: 1.6, ease: "linear", repeat: Infinity },
      );
    };
    syncRotation();
    preference.addEventListener("change", syncRotation);
    return () => {
      preference.removeEventListener("change", syncRotation);
      rotation?.cancel();
    };
  }, []);

  return (
    <div
      className={styles.loader}
      data-compact={compact || undefined}
      role="status"
      aria-atomic="true"
    >
      <svg
        className={styles.mark}
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        {/* Original open-ring path from public/logo-head.svg. */}
        <path
          ref={ring}
          className={styles.ring}
          d="M5.6376 3.16248C4.34496 4.06876 3.37483 5.36346 2.86805 6.85861C2.36128 8.35375 2.34425 9.9715 2.81943 11.477C3.29461 12.9825 4.23726 14.2973 5.51053 15.2306C6.7838 16.1639 8.32141 16.6671 9.9001 16.6671C11.4788 16.6671 13.0164 16.1639 14.2897 15.2306C15.5629 14.2973 16.5056 12.9825 16.9808 11.477C17.4559 9.9715 17.4389 8.35375 16.9321 6.85861C16.4254 5.36346 15.4552 4.06876 14.1626 3.16248"
          stroke="var(--ink)"
          strokeWidth="3.3"
          strokeLinecap="round"
        />
        <circle cx="9.9" cy="9.9" r="2.8875" fill="var(--brand)" />
      </svg>
      <span className={styles.label}>{label}</span>
    </div>
  );
}
