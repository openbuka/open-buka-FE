"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertDialog } from "radix-ui";
import { Trash2 } from "lucide-react";
import { deleteUserAction } from "@/app/admin/user-actions";
import { WorkspaceButton } from "@/components/workspace/records";
import type { AdminUser } from "@/lib/admin-users";
import dialog from "@/components/vendor/vendor-dialog.module.css";

type DeleteProps = Pick<AdminUser, "id" | "kind" | "version"> & {
  label: string;
};

export function DeleteUserButton({ id, kind, version, label }: DeleteProps) {
  const router = useRouter();
  const [confirmedVersion, setConfirmedVersion] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const busy = useRef(false);

  function remove() {
    if (confirmedVersion === null || busy.current) return;
    const data = new FormData();
    data.set("id", id);
    data.set("kind", kind);
    data.set("version", String(confirmedVersion));
    busy.current = true;
    setError("");
    startTransition(async () => {
      try {
        const result = await deleteUserAction(data);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        router.replace("/admin/users");
      } catch {
        setError(
          "Couldn’t confirm deletion. Check the user directory before trying again.",
        );
      } finally {
        busy.current = false;
      }
    });
  }

  return (
    <AlertDialog.Root
      open={confirmedVersion !== null}
      onOpenChange={(open) => {
        if (busy.current) return;
        setError("");
        setConfirmedVersion(open ? version : null);
      }}
    >
      <AlertDialog.Trigger asChild>
        <WorkspaceButton variant="danger">
          <Trash2 size={15} aria-hidden="true" /> Delete user
        </WorkspaceButton>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={dialog.overlay} />
        <AlertDialog.Content
          className={`ob-workspace ${dialog.dialog}`}
          aria-busy={pending}
        >
          <AlertDialog.Title className={dialog.title}>
            Delete user?
          </AlertDialog.Title>
          <AlertDialog.Description className={dialog.description}>
            {kind === "vendor"
              ? `Deleting ${label} permanently removes their account and every outlet they own, including menus, orders, application history, kitchen inventory and supplier records.`
              : `Deleting ${label} permanently removes their account and signs them out.`}
          </AlertDialog.Description>
          {error && (
            <p role="alert" className={dialog.error}>
              {error}
            </p>
          )}
          <div className={dialog.actions}>
            <AlertDialog.Cancel asChild>
              <WorkspaceButton disabled={pending}>Cancel</WorkspaceButton>
            </AlertDialog.Cancel>
            <WorkspaceButton
              variant="danger"
              disabled={pending}
              onClick={remove}
            >
              {pending ? "Deleting…" : "Delete user"}
            </WorkspaceButton>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
