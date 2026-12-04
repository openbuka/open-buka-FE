"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import {
  saveStockItemAction,
  recordStockMovementAction,
} from "@/app/vendor/supply-actions";
import {
  WorkspaceInput,
  WorkspaceSelect,
  WorkspaceTextarea,
} from "@/components/workspace/fields";
import { WorkspaceButton } from "@/components/workspace/records";
import type {
  StockItem,
  StockMovement,
  SupplyPartner,
} from "@/lib/vendor-supplies";
import styles from "./menu-dialogs.module.css";

export const categoryLabels: Record<StockItem["kind"], string> = {
  resale: "Resale food & snacks",
  ingredient: "Ingredient",
  supply: "Kitchen supply",
};

export const movementLabels: Record<StockMovement["kind"], string> = {
  opening: "Opening balance",
  received: "Received",
  used: "Kitchen usage",
  waste: "Waste",
  sold: "Sold",
};

export type InventoryDialogState =
  { mode: "add" } | { mode: "edit" | "movement"; item: StockItem };

export type ReceivingPartner = Pick<SupplyPartner, "id" | "name" | "kind">;

function ItemFields({
  item,
  hasMovements,
}: {
  item?: StockItem;
  hasMovements: boolean;
}) {
  return (
    <>
      <WorkspaceInput
        label="Item name"
        name="name"
        maxLength={120}
        defaultValue={item?.name}
        required
        autoComplete="off"
      />
      <div className={styles.pair}>
        <WorkspaceSelect
          label="Category"
          name="kind"
          defaultValue={item?.kind ?? "ingredient"}
          disabled={hasMovements}
          required
        >
          {Object.entries(categoryLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </WorkspaceSelect>
        <WorkspaceInput
          label="Unit"
          name="unit"
          maxLength={32}
          defaultValue={item?.unit}
          placeholder="e.g. kg, litres, pieces"
          readOnly={hasMovements}
          required
        />
      </div>
      {hasMovements && item && (
        <>
          <input type="hidden" name="kind" value={item.kind} />
          <p className={styles.hint}>
            The category and unit are fixed once a stock movement has been
            recorded.
          </p>
        </>
      )}
      <div className={styles.pair}>
        {!item && (
          <WorkspaceInput
            label="Opening stock"
            name="openingQuantity"
            type="number"
            min="0"
            max="1000000"
            step="0.001"
            inputMode="decimal"
            defaultValue={0}
            hint="Enter the quantity already on hand."
          />
        )}
        <WorkspaceInput
          label="Reorder level"
          name="reorderLevel"
          type="number"
          min="0"
          max="1000000"
          step="0.001"
          inputMode="decimal"
          defaultValue={item?.reorderLevel ?? 0}
          required
          hint="A positive balance at or below this quantity shows as low stock."
        />
      </div>
    </>
  );
}

export function InventoryDialog({
  dialog,
  partners,
  hasMovements,
  workspaceId,
  outletName,
  onClose,
  onSaved,
}: {
  dialog: InventoryDialogState;
  partners: ReceivingPartner[];
  hasMovements: boolean;
  workspaceId: string;
  outletName: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [kind, setKind] = useState<StockMovement["kind"]>("received");
  const locked = useRef(false);
  const requestId = useRef("");
  const errorMessage = useRef<HTMLParagraphElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const moving = dialog.mode === "movement";
  const item = dialog.mode !== "add" ? dialog.item : undefined;
  const title = moving
    ? "Record movement"
    : item
      ? "Edit stock item"
      : "Add stock item";
  const noSupplier = moving && kind === "received" && !partners.length;

  useEffect(() => {
    if (error && !pending) errorMessage.current?.focus();
  }, [error, pending]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current || noSupplier) return;
    const data = new FormData(event.currentTarget);
    data.set("workspaceId", workspaceId);
    if (moving && item) {
      requestId.current ||= crypto.randomUUID();
      data.set("requestId", requestId.current);
      data.set("itemId", item.id);
    } else if (item) {
      data.set("id", item.id);
      data.set("version", String(item.version));
    }
    locked.current = true;
    setError("");
    startTransition(async () => {
      try {
        const result = moving
          ? await recordStockMovementAction(data)
          : await saveStockItemAction(data);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        const name = String(data.get("name") ?? item?.name ?? "").trim();
        onSaved(
          moving
            ? `Movement recorded for ${name}.`
            : item
              ? `Changes to ${name} saved.`
              : `${name} added to the stock register.`,
        );
      } catch {
        setError(
          "Couldn’t confirm the change. Check the stock register before trying again.",
        );
      } finally {
        locked.current = false;
      }
    });
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !locked.current) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={`ob-workspace ${styles.dialog}`}
          data-editor="true"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            form.current?.querySelector<HTMLElement>("input, select")?.focus();
          }}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <header className={styles.header}>
            <div>
              <Dialog.Title className={styles.title}>{title}</Dialog.Title>
              <Dialog.Description className={styles.description}>
                {item ? `${item.name} · ${outletName}` : outletName}
              </Dialog.Description>
            </div>
            <WorkspaceButton
              variant="quiet"
              className={styles.close}
              onClick={onClose}
              disabled={pending}
              aria-label="Close dialog"
            >
              <X size={18} aria-hidden="true" />
            </WorkspaceButton>
          </header>
          <form
            ref={form}
            className={styles.form}
            onSubmit={submit}
            aria-busy={pending}
            onChange={() => {
              setError("");
              requestId.current = "";
            }}
          >
            <div className={styles.body}>
              <fieldset disabled={pending} className={styles.controls}>
                <div className={styles.fields}>
                  {moving && item ? (
                    <>
                      <dl className={styles.summary}>
                        <div>
                          <dt>On hand</dt>
                          <dd>
                            {item.onHand} {item.unit}
                          </dd>
                        </div>
                        <div>
                          <dt>Reorder level</dt>
                          <dd>
                            {item.reorderLevel} {item.unit}
                          </dd>
                        </div>
                      </dl>
                      <WorkspaceSelect
                        label="Movement type"
                        name="kind"
                        value={kind}
                        onChange={(event) =>
                          setKind(event.target.value as StockMovement["kind"])
                        }
                        required
                      >
                        {Object.entries(movementLabels)
                          .filter(
                            ([value]) =>
                              value !== "opening" &&
                              (value !== "sold" || item.kind === "resale"),
                          )
                          .map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                      </WorkspaceSelect>
                      {kind === "received" && (
                        <WorkspaceSelect
                          label="Supplier"
                          name="partnerId"
                          required
                          defaultValue=""
                          hint={
                            noSupplier
                              ? "A manager can add a food vendor or supplier on the Suppliers page before you receive a delivery."
                              : undefined
                          }
                        >
                          <option value="" disabled>
                            Select a food vendor or supplier
                          </option>
                          {(["resale", "supplier"] as const).map((type) => {
                            const choices = partners.filter(
                              (partner) => partner.kind === type,
                            );
                            return (
                              choices.length > 0 && (
                                <optgroup
                                  key={type}
                                  label={
                                    type === "resale"
                                      ? "Food vendors"
                                      : "Suppliers"
                                  }
                                >
                                  {choices.map((partner) => (
                                    <option value={partner.id} key={partner.id}>
                                      {partner.name}
                                    </option>
                                  ))}
                                </optgroup>
                              )
                            );
                          })}
                        </WorkspaceSelect>
                      )}
                      <WorkspaceInput
                        label={`Quantity (${item.unit})`}
                        name="quantity"
                        type="number"
                        min="0.001"
                        step="0.001"
                        max="1000000"
                        inputMode="decimal"
                        required
                      />
                      <WorkspaceTextarea
                        label="Note"
                        name="note"
                        maxLength={800}
                        rows={2}
                        placeholder="e.g. delivery reference or reason for waste"
                      />
                    </>
                  ) : (
                    <ItemFields item={item} hasMovements={hasMovements} />
                  )}
                </div>
              </fieldset>
              {error && (
                <p
                  className={styles.error}
                  ref={errorMessage}
                  role="alert"
                  tabIndex={-1}
                >
                  {error}
                </p>
              )}
            </div>
            <footer className={styles.footer}>
              <WorkspaceButton onClick={onClose} disabled={pending}>
                Cancel
              </WorkspaceButton>
              <WorkspaceButton
                type="submit"
                variant="primary"
                disabled={pending || noSupplier}
              >
                {pending
                  ? "Saving…"
                  : dialog.mode === "edit"
                    ? "Save changes"
                    : title}
              </WorkspaceButton>
            </footer>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
