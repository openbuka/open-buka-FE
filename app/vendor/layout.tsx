import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/components/workspace/workspace.css";
import "@/components/workspace/fields.css";
import "@/components/workspace/records.css";
import "@/components/workspace/sales.css";

export const metadata: Metadata = {
  title: "Vendor workspace",
  robots: { index: false, follow: false },
};

export default function VendorLayout({ children }: { children: ReactNode }) {
  return <div className="ob-workspace">{children}</div>;
}
