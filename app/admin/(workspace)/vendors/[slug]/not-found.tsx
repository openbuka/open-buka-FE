import Link from "next/link";
import { ArrowLeft, Store } from "lucide-react";
import { WorkspaceCard } from "@/components/workspace/records";
import styles from "@/components/admin/vendor-details.module.css";

export default function VendorNotFound() {
  return (
    <WorkspaceCard className={styles.missing}>
      <Store aria-hidden="true" size={26} />
      <h2>Vendor not found</h2>
      <Link className={styles.back} href="/admin/vendors">
        <ArrowLeft aria-hidden="true" size={15} /> Vendor directory
      </Link>
    </WorkspaceCard>
  );
}
