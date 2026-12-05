"use client";

import { LogOut } from "lucide-react";
import { useFormStatus } from "react-dom";
import { WorkspaceButton } from "@/components/workspace/records";
import styles from "./sign-out-button.module.css";

export function WorkspaceSignOutButton() {
  const { pending } = useFormStatus();
  return (
    <WorkspaceButton
      type="submit"
      variant="primary"
      className={styles.button}
      disabled={pending}
      aria-busy={pending}
    >
      <LogOut size={16} aria-hidden="true" />
      {pending ? "Signing out…" : "Sign out"}
    </WorkspaceButton>
  );
}
