import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/components/workspace/workspace.css";
import "@/components/workspace/fields.css";
import "@/components/workspace/records.css";

export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="ob-workspace">{children}</div>;
}
