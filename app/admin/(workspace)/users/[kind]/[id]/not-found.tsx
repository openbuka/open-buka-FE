import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { WorkspaceCard } from "@/components/workspace/records";
import styles from "@/components/admin/user-details.module.css";

export default function MissingUser() {
  return (
    <WorkspaceCard className={styles.panel}>
      <h2>User not found</h2>
      <Link className={styles.back} href="/admin/users">
        <ArrowLeft size={16} aria-hidden="true" /> User management
      </Link>
    </WorkspaceCard>
  );
}
