"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function ActiveLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active = pathname.startsWith(href);
  return (
    <Link
      href={href}
      className={active ? "active" : ""}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </Link>
  );
}
