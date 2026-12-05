"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { Pencil, UserPlus, X } from "lucide-react";
import { createUserAction, editUserAction } from "@/app/admin/user-actions";
import {
  WorkspaceInput,
  WorkspacePassword,
  WorkspaceSelect,
} from "@/components/workspace/fields";
import { WorkspaceButton } from "@/components/workspace/records";
import type { AdminUser } from "@/lib/admin-users";
import { userKindLabel } from "./user-labels";
import dialog from "@/components/vendor/menu-dialogs.module.css";
import styles from "./user-details.module.css";

type EditableUser = Pick<
  AdminUser,
  "id" | "kind" | "name" | "email" | "version"
>;

export function UserEditor({ user }: { user?: EditableUser }) {
  const router = useRouter();
  const [draft, setDraft] = useState<EditableUser | "new" | null>(null);
  const [kind, setKind] = useState<AdminUser["kind"]>("foodie");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const busy = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const existing = draft && draft !== "new" ? draft : null;
  const title = user ? "Edit user" : "Add user";

  function toggle(open: boolean) {
    if (busy.current) return;
    if (open) {
      setKind(user?.kind ?? "foodie");
      setSaved(false);
      setError("");
    }
    // Keep the record version that the administrator started editing.
    setDraft(open ? (user ?? "new") : null);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || busy.current) return;
    const data = new FormData(event.currentTarget);
    data.set("kind", kind);
    if (existing) {
      data.set("id", existing.id);
      data.set("version", String(existing.version));
    }
    busy.current = true;
    setError("");
    startTransition(async () => {
      try {
        if (existing) {
          const result = await editUserAction(data);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          setSaved(true);
        } else {
          const result = await createUserAction(data);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          router.push(
            "/admin/users/" + result.kind + "/" + encodeURIComponent(result.id),
          );
        }
        setDraft(null);
      } catch {
        setError(
          "Couldn’t confirm the change. Check the user directory before trying again.",
        );
      } finally {
        busy.current = false;
      }
    });
  }

  return (
    <>
      <Dialog.Root open={draft !== null} onOpenChange={toggle}>
        <Dialog.Trigger asChild>
          <WorkspaceButton variant={user ? "secondary" : "primary"}>
            {user ? (
              <Pencil size={15} aria-hidden="true" />
            ) : (
              <UserPlus size={16} aria-hidden="true" />
            )}
            {title}
          </WorkspaceButton>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className={dialog.overlay} />
          <Dialog.Content
            className={`ob-workspace ${dialog.dialog}`}
            data-editor="true"
            onOpenAutoFocus={(event) => {
              const field =
                form.current?.querySelector<HTMLElement>("select, input");
              if (field) {
                event.preventDefault();
                field.focus();
              }
            }}
          >
            <header className={dialog.header}>
              <div>
                <Dialog.Title className={dialog.title}>{title}</Dialog.Title>
                <Dialog.Description className={dialog.description}>
                  {existing
                    ? userKindLabel[existing.kind] + " account"
                    : "Choose an account type and enter the user’s details."}
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <WorkspaceButton
                  variant="quiet"
                  className={dialog.close}
                  aria-label="Close dialog"
                  disabled={pending}
                >
                  <X size={18} aria-hidden="true" />
                </WorkspaceButton>
              </Dialog.Close>
            </header>
            <form
              ref={form}
              className={dialog.form}
              onSubmit={save}
              aria-busy={pending}
              onChange={() => setError("")}
            >
              <div className={dialog.body}>
                <fieldset disabled={pending} className={dialog.controls}>
                  <div className={dialog.fields}>
                    {!existing && (
                      <WorkspaceSelect
                        label="Account type"
                        value={kind}
                        onChange={(event) =>
                          setKind(event.target.value as AdminUser["kind"])
                        }
                        required
                      >
                        {Object.entries(userKindLabel).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </WorkspaceSelect>
                    )}
                    <WorkspaceInput
                      label="Display name"
                      name="name"
                      autoComplete="off"
                      maxLength={80}
                      defaultValue={existing?.name}
                    />
                    <WorkspaceInput
                      label="Email address"
                      name="email"
                      type="email"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      maxLength={254}
                      defaultValue={existing?.email}
                      required={
                        !existing ||
                        kind !== "vendor" ||
                        Boolean(existing.email)
                      }
                      hint={
                        !existing && kind !== "admin"
                          ? "The user can request a sign-in code at this address."
                          : undefined
                      }
                    />
                    {!existing && kind === "vendor" && (
                      <WorkspaceInput
                        label="Business name"
                        name="businessName"
                        autoComplete="off"
                        minLength={2}
                        maxLength={80}
                        required
                      />
                    )}
                    {!existing && kind === "admin" && (
                      <WorkspacePassword
                        label="Password"
                        name="password"
                        autoComplete="new-password"
                        minLength={6}
                        maxLength={128}
                        hint="Use 6 to 128 characters."
                        required
                      />
                    )}
                  </div>
                </fieldset>
                {error && (
                  <p className={dialog.error} role="alert">
                    {error}
                  </p>
                )}
              </div>
              <footer className={dialog.footer}>
                <Dialog.Close asChild>
                  <WorkspaceButton disabled={pending}>Cancel</WorkspaceButton>
                </Dialog.Close>
                <WorkspaceButton
                  variant="primary"
                  type="submit"
                  disabled={pending}
                >
                  {pending ? "Saving…" : existing ? "Save changes" : "Add user"}
                </WorkspaceButton>
              </footer>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {saved && (
        <p role="status" className={styles.feedback}>
          Changes saved.
        </p>
      )}
    </>
  );
}
