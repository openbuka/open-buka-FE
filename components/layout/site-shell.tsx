"use client";

import type { ReactNode } from "react";
import { useSelectedLayoutSegment } from "next/navigation";

export function SiteShell({
  header,
  footer,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const segment = useSelectedLayoutSegment();
  const workspace =
    segment === "workspace" || segment === "vendor" || segment === "admin";
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      {workspace ? (
        children
      ) : (
        <>
          {header}
          <main id="main-content">{children}</main>
          {footer}
        </>
      )}
    </>
  );
}
