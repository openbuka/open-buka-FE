"use client";

import Image from "next/image";
import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import type { ReactNode } from "react";
import {
  ClipboardList,
  History,
  LayoutDashboard,
  Store,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { WorkspaceAccountMenu } from "@/components/workspace/account-menu";
import { WorkspaceBreadcrumb } from "@/components/workspace/breadcrumb";
import { adminSignOut } from "@/app/admin/auth-actions";
import styles from "./admin-shell.module.css";

type AdminPage = {
  key: string;
  label: string;
  title: string;
  detailTitle?: string;
  icon: LucideIcon;
};

const pages: AdminPage[] = [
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
  {
    key: "vendors",
    label: "Vendors",
    title: "Vendor directory",
    detailTitle: "Vendor details",
    icon: Store,
  },
  {
    key: "users",
    label: "Users",
    title: "User management",
    detailTitle: "User details",
    icon: UsersRound,
  },
  { key: "activity", label: "Activity", title: "Activity log", icon: History },
];
const settingsPage: AdminPage = {
  key: "settings",
  label: "Account settings",
  title: "Account settings",
  icon: UserRound,
};

export function AdminShell({
  email,
  name,
  children,
}: {
  email: string;
  name: string;
  children: ReactNode;
}) {
  const [segment, record] = useSelectedLayoutSegments();
  const isSettings = segment === settingsPage.key;
  const page = isSettings
    ? settingsPage
    : (pages.find(({ key }) => segment === key) ?? pages[0]);
  const PageIcon = page.icon;
  const detailTitle = record ? page.detailTitle : undefined;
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
              aria-current={
                segment === key ? (record ? "location" : "page") : undefined
              }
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
              <PageIcon size={25} aria-hidden="true" />
            </span>
            <div className={styles.pageIdentity}>
              <h1 id="admin-title">{detailTitle ?? page.title}</h1>
              <WorkspaceBreadcrumb>
                {page.key !== "dashboard" && (
                  <li>
                    <Link href="/admin/dashboard">Dashboard</Link>
                  </li>
                )}
                {detailTitle && (
                  <li>
                    <Link href={"/admin/" + page.key}>{page.label}</Link>
                  </li>
                )}
                <li aria-current="page">{detailTitle ?? page.label}</li>
              </WorkspaceBreadcrumb>
            </div>
          </div>
          <WorkspaceAccountMenu
            name={name}
            email={email}
            role="Administrator"
            avatar={
              <span className={styles.avatar}>
                <UserRound size={20} aria-hidden="true" />
              </span>
            }
            settingsHref="/admin/settings"
            isSettings={isSettings}
            signOutAction={adminSignOut}
          />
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
