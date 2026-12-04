"use client";

import { useActionState, useState } from "react";
import { Trash2 } from "lucide-react";
import { AlertDialog } from "radix-ui";
import { deleteVendorAccountAction } from "@/app/vendor/actions";
import { WorkspaceInput } from "@/components/workspace/fields";
import { WorkspaceButton, WorkspaceCard } from "@/components/workspace/records";
import dialog from "./vendor-dialog.module.css";
import styles from "./settings.module.css";

type AccountContext = { workspaceId: string; businessName: string };

function DeleteAccountDialog({ workspaceId, businessName }: AccountContext) {
  const [name, setName] = useState("");
  const [error, submit, pending] = useActionState(
    async (_previous: string, data: FormData) => {
      const result = await deleteVendorAccountAction(data);
      return result.ok ? "" : result.error;
    },
    "",
  );

  return (
    <AlertDialog.Content
      className={`ob-workspace ${dialog.dialog}`}
      onEscapeKeyDown={(event) => {
        if (pending) event.preventDefault();
      }}
    >
      <AlertDialog.Title className={dialog.title}>
        Delete your vendor account?
      </AlertDialog.Title>
      <AlertDialog.Description className={dialog.description}>
        This permanently removes your profile and the workspace data saved to
        this preview account across all its outlets. You’ll be signed out
        immediately.
      </AlertDialog.Description>
      <form action={submit} aria-busy={pending}>
        <input type="hidden" name="workspaceId" value={workspaceId} />
        <div className={dialog.fields}>
          <WorkspaceInput
            label="Business name"
            name="confirmation"
            hint={`Enter ${businessName} exactly as shown to confirm.`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            readOnly={pending}
          />
        </div>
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
            type="submit"
            variant="danger"
            disabled={pending || name !== businessName}
          >
            {pending ? "Deleting…" : "Delete account"}
          </WorkspaceButton>
        </div>
      </form>
    </AlertDialog.Content>
  );
}

export function AccountDeletion({ workspaceId, businessName }: AccountContext) {
  return (
    <WorkspaceCard className={`${styles.workspace} ${styles.deletion}`}>
      <h2>Account deletion</h2>
      <p>Remove your vendor account and its saved workspace data.</p>
      <AlertDialog.Root>
        <AlertDialog.Trigger asChild>
          <WorkspaceButton variant="danger">
            <Trash2 size={15} aria-hidden="true" /> Delete account
          </WorkspaceButton>
        </AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className={dialog.overlay} />
          <DeleteAccountDialog
            workspaceId={workspaceId}
            businessName={businessName}
          />
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </WorkspaceCard>
  );
}
