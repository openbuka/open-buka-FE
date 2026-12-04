"use client";

import Image from "next/image";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";
import {
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Store,
} from "lucide-react";
import { WorkspaceButton } from "@/components/workspace/records";
import { adminSignOut } from "@/app/admin/auth-actions";
import styles from "./admin-shell.module.css";

const pages = [
  {
    key: "dashboard",
    label: "Dashboard",
    title: "Admin dashboard",
    icon: LayoutDashboard,
  },
  {
    key: "applications",
    label: "Applications",
    title: "Vendor applications",
    icon: ClipboardList,
  },
  { key: "vendors", label: "Vendors", title: "Vendor directory", icon: Store },
  { key: "activity", label: "Activity", title: "Activity log", icon: History },
];

export function AdminShell({
  email,
  children,
}: {
  email: string;
  children: ReactNode;
}) {
  const segment = useSelectedLayoutSegment();
  const page = pages.find(({ key }) => segment === key) ?? pages[0];
  return (
    <div className={styles.shell}>
      <aside className={styles.rail}>
        <Link
          href="/admin/dashboard"
          aria-label="OpenBuka admin dashboard"
          className={styles.logo}
        >
          <Image
            src="/logo-inverse.svg"
            width={140}
            height={36}
            alt="OpenBuka"
          />
        </Link>
        <nav aria-label="Admin navigation" className={styles.nav}>
          {pages.map(({ key, label, icon: Icon }) => (
            <Link
              key={key}
              href={"/admin/" + key}
              aria-current={segment === key ? "page" : undefined}
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className={styles.surface}>
        <header className={styles.header}>
          <div className={styles.identity}>
            <span className={styles.icon}>
              <ShieldCheck size={25} aria-hidden="true" />
            </span>
            <div>
              <span className={styles.context}>Administration</span>
              <h1 id="admin-title">{page.title}</h1>
            </div>
          </div>
          <div className={styles.account}>
            <span className={styles.email} title={email}>
              {email}
            </span>
            <form action={adminSignOut}>
              <WorkspaceButton type="submit">
                <LogOut size={15} aria-hidden="true" /> Sign out
              </WorkspaceButton>
            </form>
          </div>
        </header>
        <main
          id="main-content"
          aria-labelledby="admin-title"
          tabIndex={-1}
          className={styles.canvas}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
