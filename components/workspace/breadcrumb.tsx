import type { ReactNode } from "react";
import styles from "./breadcrumb.module.css";

export function WorkspaceBreadcrumb({ children }: { children: ReactNode }) {
  return (
    <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
      <ol>{children}</ol>
    </nav>
  );
}
