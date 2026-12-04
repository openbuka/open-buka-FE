import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "@/components/vendor/auth.module.css";

export function SignInLayout({
  workspace,
  context,
  headline,
  description,
  footer,
  children,
}: {
  workspace: string;
  context: string;
  headline: readonly string[];
  description: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.layout}>
      <aside className={styles.brandPanel} aria-label={workspace}>
        <Link className={styles.brand} href="/" aria-label="OpenBuka home">
          <Image
            src="/logo-inverse.svg"
            width={172}
            height={44}
            alt=""
            loading="eager"
          />
        </Link>
        <span className={styles.context}>{context}</span>
        <div className={styles.story}>
          <span>{workspace}</span>
          <p className={styles.headline}>
            {headline.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </p>
          <p className={styles.intro}>{description}</p>
        </div>
        {footer}
      </aside>
      {children}
    </div>
  );
}
