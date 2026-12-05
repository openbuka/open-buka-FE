"use client";

import { useState, useTransition } from "react";
import { AlertDialog } from "radix-ui";
import { Ban, UserCheck } from "lucide-react";
import { changeUserAccessAction } from "@/app/admin/user-actions";
import { WorkspaceButton } from "@/components/workspace/records";
import dialog from "@/components/vendor/vendor-dialog.module.css";
import type { AdminUser } from "@/lib/admin-users";
import styles from "./user-details.module.css";

type AccessProps = Pick<AdminUser, "id" | "kind" | "version" | "status"> & {
  label: string;
};

export function UserAccessControl({
  id,
  kind,
  version,
  status,
  label,
}: AccessProps) {
  const [confirmation, setConfirmation] = useState<{
    version: number;
    suspend: boolean;
  } | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const active = status === "active";
  const suspend = confirmation?.suspend ?? active;
  const action = suspend ? "Suspend access" : "Reactivate access";
  const Icon = active ? Ban : UserCheck;

  function confirm() {
    if (!confirmation || pending) return;
    const data = new FormData();
    data.set("kind", kind);
    data.set("id", id);
    data.set("version", String(confirmation.version));
    data.set("status", suspend ? "suspended" : "active");
    startTransition(async () => {
      try {
        const result = await changeUserAccessAction(data);
        if (result.ok)
          setMessage(suspend ? "Account suspended." : "Account reactivated.");
        else setError(result.error);
      } catch {
        setError(
          "Couldn’t confirm the update. Reload the page to check account access.",
        );
      } finally {
        setConfirmation(null);
      }
    });
  }

  return (
    <div className={styles.control}>
      <AlertDialog.Root
        open={confirmation !== null}
        onOpenChange={(open) => {
          if (pending) return;
          if (open) {
            setError("");
            setMessage("");
          }
          setConfirmation(open ? { version, suspend: active } : null);
        }}
      >
        <AlertDialog.Trigger asChild>
          <WorkspaceButton variant={active ? "danger" : "primary"}>
            <Icon size={15} aria-hidden="true" />
            {active ? "Suspend access" : "Reactivate access"}
          </WorkspaceButton>
        </AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className={dialog.overlay} />
          <AlertDialog.Content
            className={`ob-workspace ${dialog.dialog}`}
            aria-busy={pending}
          >
            <AlertDialog.Title className={dialog.title}>
              {action}?
            </AlertDialog.Title>
            <AlertDialog.Description className={dialog.description}>
              {suspend
                ? `${label} will be signed out and sign-in will be blocked until an administrator restores access.`
                : `${label} will be able to sign in again.`}
            </AlertDialog.Description>
            <div className={dialog.actions}>
              <AlertDialog.Cancel asChild>
                <WorkspaceButton disabled={pending}>Cancel</WorkspaceButton>
              </AlertDialog.Cancel>
              <WorkspaceButton
                variant={suspend ? "danger" : "primary"}
                disabled={pending}
                onClick={confirm}
              >
                {pending ? "Updating…" : action}
              </WorkspaceButton>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className={styles.success} role="status">
          {message}
        </p>
      )}
    </div>
  );
}
