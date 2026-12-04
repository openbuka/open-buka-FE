"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { AlertDialog, Dialog } from "radix-ui";
import { X } from "lucide-react";
import {
  savePartnerAction,
  setPartnerArchivedAction,
} from "@/app/vendor/supply-actions";
import {
  WorkspaceInput,
  WorkspacePhone,
  WorkspaceSelect,
  WorkspaceTextarea,
} from "@/components/workspace/fields";
import { WorkspaceButton } from "@/components/workspace/records";
import { phoneDraftFromValue, phoneSubmissionValue } from "@/lib/phone-number";
import type { SupplyPartner } from "@/lib/vendor-supplies";
import styles from "./menu-dialogs.module.css";

export type SupplierDialogSelection =
  | { mode: "add" }
  | { mode: "edit" | "archive" | "restore"; supplier: SupplyPartner };

const labels = {
  add: "Add supplier",
  edit: "Edit supplier",
  archive: "Archive supplier",
  restore: "Restore supplier",
};

export function SupplierDialog({
  selection,
  workspaceId,
  outletName,
  initialKind,
  onClose,
  onSaved,
}: {
  selection: SupplierDialogSelection;
  initialKind: SupplyPartner["kind"];
  workspaceId: string;
  outletName: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const { mode } = selection;
  const supplier = mode === "add" ? undefined : selection.supplier;
  const editDetails = mode === "add" || mode === "edit";
  const Modal = editDetails ? Dialog : AlertDialog;
  const [phone, setPhone] = useState(() =>
    phoneDraftFromValue(supplier?.phone ?? ""),
  );
  const [phoneError, setPhoneError] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const nameInput = useRef<HTMLInputElement>(null);
  const phoneInput = useRef<HTMLInputElement>(null);
  const errorMessage = useRef<HTMLParagraphElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const submitting = useRef(false);

  useEffect(() => {
    if (error && !pending) errorMessage.current?.focus();
  }, [error, pending]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (editDetails && phone.number.trim() && !phoneSubmissionValue(phone)) {
      setPhoneError("Enter a valid phone number for the selected country.");
      phoneInput.current?.focus();
      return;
    }
    const data = new FormData(event.currentTarget);
    data.set("workspaceId", workspaceId);
    if (supplier) {
      data.set("id", supplier.id);
      data.set("version", String(supplier.version));
    }
    if (!editDetails) data.set("archived", String(mode === "archive"));
    submitting.current = true;
    setError("");
    startTransition(async () => {
      try {
        const result = editDetails
          ? await savePartnerAction(data)
          : await setPartnerArchivedAction(data);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        const name = editDetails
          ? String(data.get("name")).trim()
          : supplier?.name;
        const verb = {
          add: "added",
          edit: "updated",
          archive: "archived",
          restore: "restored",
        }[mode];
        onSaved(`${name} was ${verb}.`);
      } catch {
        setError(
          "Couldn’t confirm the change. Check the directory before trying again.",
        );
      } finally {
        submitting.current = false;
      }
    });
  }

  return (
    <Modal.Root
      open
      onOpenChange={(open) => {
        if (!open && !submitting.current) onClose();
      }}
    >
      <Modal.Portal>
        <Modal.Overlay className={styles.overlay} />
        <Modal.Content
          className={`ob-workspace ${styles.dialog}`}
          data-editor={editDetails}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (editDetails ? nameInput.current : cancel.current)?.focus();
          }}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <header className={styles.header}>
            <div>
              <Modal.Title className={styles.title}>{labels[mode]}</Modal.Title>
              <Modal.Description className={styles.description}>
                {editDetails
                  ? outletName + " supplier directory"
                  : supplier?.name}
              </Modal.Description>
            </div>
            <WorkspaceButton
              variant="quiet"
              className={styles.close}
              disabled={pending}
              aria-label="Close dialog"
              onClick={onClose}
            >
              <X aria-hidden="true" size={18} />
            </WorkspaceButton>
          </header>
          <form className={styles.form} onSubmit={submit} aria-busy={pending}>
            <div className={styles.body}>
              {editDetails ? (
                <fieldset
                  disabled={pending}
                  className={`${styles.controls} ${styles.fields}`}
                >
                  <WorkspaceInput
                    label="Business name"
                    name="name"
                    ref={nameInput}
                    required
                    maxLength={120}
                    defaultValue={supplier?.name}
                    autoComplete="off"
                  />
                  <WorkspaceSelect
                    label="Supplier type"
                    name="kind"
                    required
                    defaultValue={supplier?.kind ?? initialKind}
                    hint="Choose resale food vendor for prepared food or snacks sold by your outlet."
                  >
                    <option value="resale">Resale food vendor</option>
                    <option value="supplier">Kitchen supplier</option>
                  </WorkspaceSelect>
                  <WorkspaceInput
                    label="Contact name"
                    name="contactName"
                    maxLength={120}
                    defaultValue={supplier?.contactName}
                    autoComplete="off"
                  />
                  <WorkspacePhone
                    label="Phone number"
                    ref={phoneInput}
                    name="phone"
                    value={phone}
                    maxLength={40}
                    onValueChange={(value) => {
                      setPhone(value);
                      setPhoneError("");
                    }}
                    error={phoneError}
                    autoComplete="off"
                  />
                  <WorkspaceInput
                    label="Email address"
                    name="email"
                    type="email"
                    autoComplete="off"
                    maxLength={254}
                    defaultValue={supplier?.email}
                  />
                  <WorkspaceTextarea
                    label="Supply notes"
                    name="notes"
                    defaultValue={supplier?.notes}
                    rows={2}
                    maxLength={800}
                    placeholder="Products supplied, delivery days or ordering details"
                  />
                </fieldset>
              ) : (
                <p className={styles.confirmText}>
                  {mode === "archive" ? (
                    <>
                      Archiving removes this supplier from new deliveries at{" "}
                      {outletName}. Its delivery history stays in the directory.
                    </>
                  ) : (
                    <>
                      This supplier will be available for new deliveries at{" "}
                      {outletName}.
                    </>
                  )}
                </p>
              )}
              {error && (
                <p
                  ref={errorMessage}
                  className={styles.error}
                  role="alert"
                  tabIndex={-1}
                >
                  {error}
                </p>
              )}
            </div>
            <footer className={styles.footer}>
              <WorkspaceButton
                ref={cancel}
                disabled={pending}
                onClick={onClose}
              >
                Cancel
              </WorkspaceButton>
              <WorkspaceButton
                type="submit"
                variant={mode === "archive" ? "danger" : "primary"}
                disabled={pending}
              >
                {pending
                  ? "Saving…"
                  : mode === "edit"
                    ? "Save changes"
                    : labels[mode]}
              </WorkspaceButton>
            </footer>
          </form>
        </Modal.Content>
      </Modal.Portal>
    </Modal.Root>
  );
}
