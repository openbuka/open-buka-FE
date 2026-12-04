"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { AlertDialog, Dialog } from "radix-ui";
import {
  removeTeamMemberAction,
  saveTeamMemberAction,
} from "@/app/vendor/team-actions";
import { WorkspaceInput, WorkspaceSelect } from "@/components/workspace/fields";
import { WorkspaceButton } from "@/components/workspace/records";
import {
  VENDOR_ROLES,
  type TeamActionResult,
  type VendorTeamMember,
} from "@/lib/vendor-auth-types";
import styles from "./vendor-dialog.module.css";

type MemberDialogProps = {
  workspaceId: string;
  outletName: string;
  member?: VendorTeamMember;
  mode: "add" | "edit" | "remove";
  onClose: () => void;
  onSaved: (message: string) => void;
};

const submitLabels = {
  add: "Add member",
  edit: "Save changes",
  remove: "Remove member",
};

export function TeamMemberDialog({
  workspaceId,
  outletName,
  member,
  mode,
  onClose,
  onSaved,
}: MemberDialogProps) {
  const form = useRef<HTMLFormElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const [failure, setFailure] =
    useState<Extract<TeamActionResult, { ok: false }>>();
  const [pending, startTransition] = useTransition();
  const removing = mode === "remove";
  const Modal = removing ? AlertDialog : Dialog;

  useEffect(() => {
    if (failure?.fieldErrors && !pending) {
      form.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
    }
  }, [failure, pending]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    data.set("workspaceId", workspaceId);
    if (mode !== "add") {
      if (!member) {
        setFailure({
          ok: false,
          error: "Reopen the team member and try again.",
        });
        return;
      }
      data.set("memberId", member.id);
      data.set("version", String(member.version));
    }
    setFailure(undefined);
    startTransition(async () => {
      let result: TeamActionResult;
      try {
        result = removing
          ? await removeTeamMemberAction(data)
          : await saveTeamMemberAction(data);
      } catch {
        setFailure({
          ok: false,
          error:
            "Couldn’t confirm the change. Check the team list before trying again.",
        });
        return;
      }
      if (!result.ok) {
        setFailure(result);
        return;
      }
      const name = String(data.get("name") ?? "").trim();
      const messages = {
        add: `${name} was added to the team.`,
        edit: `Changes to ${name} were saved.`,
        remove: `${member?.name} was removed from the team.`,
      };
      onSaved(messages[mode]);
    });
  }

  return (
    <Modal.Root
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <Modal.Portal>
        <Modal.Overlay className={styles.overlay} />
        <Modal.Content
          className={`ob-workspace ${styles.dialog}`}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (removing ? cancel.current : nameInput.current)?.focus();
          }}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <Modal.Title className={styles.title}>
            {removing
              ? `Remove ${member?.name ?? "team member"}?`
              : mode === "add"
                ? "Add team member"
                : "Edit team member"}
          </Modal.Title>
          <Modal.Description className={styles.description}>
            {removing
              ? `Their membership at ${outletName} will be removed.`
              : `${outletName} team`}
          </Modal.Description>
          <form ref={form} onSubmit={submit} aria-busy={pending}>
            {!removing && (
              <fieldset className={styles.fields} disabled={pending}>
                <WorkspaceInput
                  ref={nameInput}
                  label="Full name"
                  name="name"
                  defaultValue={member?.name}
                  autoComplete="off"
                  required
                  maxLength={100}
                  error={failure?.fieldErrors?.name}
                />
                <WorkspaceInput
                  label="Email address"
                  name="email"
                  type="email"
                  defaultValue={member?.email}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  maxLength={254}
                  error={failure?.fieldErrors?.email}
                />
                <WorkspaceSelect
                  label="Workspace role"
                  name="role"
                  defaultValue={member?.role ?? ""}
                  required
                  error={failure?.fieldErrors?.role}
                >
                  <option value="" disabled>
                    Select a role
                  </option>
                  {Object.entries(VENDOR_ROLES).map(([role, label]) => (
                    <option key={role} value={role}>
                      {label}
                    </option>
                  ))}
                </WorkspaceSelect>
              </fieldset>
            )}
            {failure && !failure.fieldErrors && (
              <p className={styles.error} role="alert">
                {failure.error}
              </p>
            )}
            <div className={styles.actions}>
              <WorkspaceButton
                ref={cancel}
                onClick={onClose}
                disabled={pending}
              >
                Cancel
              </WorkspaceButton>
              <WorkspaceButton
                type="submit"
                variant={removing ? "danger" : "primary"}
                disabled={pending}
              >
                {pending
                  ? removing
                    ? "Removing…"
                    : "Saving…"
                  : submitLabels[mode]}
              </WorkspaceButton>
            </div>
          </form>
        </Modal.Content>
      </Modal.Portal>
    </Modal.Root>
  );
}
