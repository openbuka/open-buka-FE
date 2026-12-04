"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { AlertDialog, Dialog } from "radix-ui";
import { X } from "lucide-react";
import {
  saveMenuItemAction,
  updateMenuServiceAction,
} from "@/app/vendor/menu-actions";
import {
  WorkspaceInput,
  WorkspaceSelect,
  WorkspaceTextarea,
} from "@/components/workspace/fields";
import { WorkspaceButton } from "@/components/workspace/records";
import { ListingPhotoInput } from "./listing-photo-input";
import {
  menuAvailability,
  type MenuActionResult,
  type VendorMenuItem,
} from "@/lib/vendor-menu";
import styles from "./menu-dialogs.module.css";

export type MenuDialogMode = "add" | "edit" | "service" | "archive" | "restore";
type Failure = Extract<MenuActionResult, { ok: false }>;
type ServiceOperation = "pause" | "resume" | "restock" | "set-stock";

const serviceLabels: Record<ServiceOperation, string> = {
  pause: "Pause orders",
  resume: "Resume orders",
  restock: "Add portions",
  "set-stock": "Set portion count",
};

function DishFields({
  item,
  categories,
  errors,
}: {
  item?: VendorMenuItem;
  categories: string[];
  errors?: Failure["fieldErrors"];
}) {
  const categoryListId = useId();
  return (
    <>
      <fieldset className={styles.group}>
        <legend>Dish details</legend>
        <div className={styles.fields}>
          <WorkspaceInput
            label="Dish name"
            name="name"
            defaultValue={item?.name}
            maxLength={100}
            required
            error={errors?.name}
          />
          <ListingPhotoInput
            name="photo"
            label="Dish photo"
            initialPhoto={item?.photo}
            error={errors?.photo}
          />
          <div className={styles.pair}>
            <WorkspaceInput
              label="Category"
              name="category"
              list={categories.length ? categoryListId : undefined}
              defaultValue={item?.category}
              required
              maxLength={60}
              error={errors?.category}
            />
            <datalist id={categoryListId}>
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
            <WorkspaceInput
              label="Price (₦)"
              name="price"
              type="number"
              inputMode="numeric"
              min={1}
              max={10000000}
              step={1}
              defaultValue={item?.price}
              required
              error={errors?.price}
            />
          </div>
          <WorkspaceTextarea
            label="Menu description"
            name="description"
            rows={2}
            maxLength={500}
            defaultValue={item?.description}
            error={errors?.description}
          />
        </div>
      </fieldset>
      <fieldset className={styles.group}>
        <legend>Availability &amp; portions</legend>
        <div className={styles.pair}>
          <WorkspaceSelect
            label="Availability"
            name="status"
            defaultValue={item?.status ?? "available"}
            error={errors?.status}
          >
            <option value="available">Available</option>
            <option value="paused">Paused</option>
          </WorkspaceSelect>
          <WorkspaceInput
            label="Portions remaining"
            name="portions"
            defaultValue={item?.portions ?? ""}
            type="number"
            min={0}
            step={1}
            max={99999}
            inputMode="numeric"
            hint="Leave blank to sell without a portion limit."
            error={errors?.portions}
          />
        </div>
      </fieldset>
      <fieldset className={styles.group}>
        <legend>Kitchen preparation</legend>
        <div className={styles.fields}>
          <div className={styles.pair}>
            <WorkspaceInput
              label="Kitchen station"
              name="station"
              maxLength={60}
              defaultValue={item?.station}
              error={errors?.station}
            />
            <WorkspaceInput
              label="Prep time (minutes)"
              name="prepMinutes"
              type="number"
              min={1}
              max={1440}
              step={1}
              inputMode="numeric"
              defaultValue={item?.prepMinutes ?? ""}
              error={errors?.prepMinutes}
            />
          </div>
          <WorkspaceTextarea
            label="Ingredients"
            name="ingredients"
            rows={2}
            maxLength={1500}
            defaultValue={item?.ingredients}
            error={errors?.ingredients}
          />
          <WorkspaceInput
            label="Allergens"
            name="allergens"
            maxLength={500}
            defaultValue={item?.allergens}
            error={errors?.allergens}
          />
          <WorkspaceTextarea
            label="Prep instructions"
            name="prepNotes"
            rows={3}
            maxLength={2000}
            defaultValue={item?.prepNotes}
            error={errors?.prepNotes}
          />
        </div>
      </fieldset>
    </>
  );
}

function ServiceFields({
  item,
  operation,
  onChange,
  errors,
}: {
  item: VendorMenuItem;
  operation: ServiceOperation;
  onChange: (value: ServiceOperation) => void;
  errors?: Failure["fieldErrors"];
}) {
  const statusChange = item.status === "paused" ? "resume" : "pause";
  return (
    <div className={styles.fields}>
      <dl className={styles.summary}>
        <div>
          <dt>Availability</dt>
          <dd>{menuAvailability(item)}</dd>
        </div>
        <div>
          <dt>Portions remaining</dt>
          <dd>{item.portions ?? "Untracked"}</dd>
        </div>
      </dl>
      <WorkspaceSelect
        label="Service action"
        name="operation"
        value={operation}
        onChange={(event) => onChange(event.target.value as ServiceOperation)}
      >
        <option value={statusChange}>{serviceLabels[statusChange]}</option>
        <option value="restock">{serviceLabels.restock}</option>
        <option value="set-stock">{serviceLabels["set-stock"]}</option>
      </WorkspaceSelect>
      {operation === "restock" && (
        <WorkspaceInput
          label="Portions to add"
          name="quantity"
          key="restock"
          type="number"
          inputMode="numeric"
          min={1}
          max={99999}
          step={1}
          required
          error={errors?.portions}
          hint={
            item.status === "paused"
              ? "The dish will stay paused after restocking."
              : "Adds the prepared batch to the portions available for orders."
          }
        />
      )}
      {operation === "set-stock" && (
        <WorkspaceInput
          label="New portion count"
          name="portions"
          key="set-stock"
          type="number"
          inputMode="numeric"
          min={0}
          max={99999}
          step={1}
          defaultValue={item.portions ?? ""}
          hint="Enter the portions on hand, or leave blank to stop tracking them."
          error={errors?.portions}
        />
      )}
      {operation === "pause" && (
        <p className={styles.hint}>
          The order desk will stop accepting new orders for this dish.
        </p>
      )}
      {operation === "resume" && (
        <p className={styles.hint}>
          {item.portions === 0
            ? "Add portions to place this dish back on sale."
            : "The order desk will be able to sell this dish again."}
        </p>
      )}
    </div>
  );
}

export function MenuDishDialog({
  mode,
  workspaceId,
  outletName,
  item,
  categories,
  onClose,
  onSaved,
}: {
  mode: MenuDialogMode;
  workspaceId: string;
  outletName: string;
  item?: VendorMenuItem;
  categories: string[];
  onClose: () => void;
  onSaved: (message: string, itemId: string) => void;
}) {
  const [failure, setFailure] = useState<Failure>();
  const [pending, startTransition] = useTransition();
  const [operation, setOperation] = useState<ServiceOperation>(() => {
    if (item?.portions === 0) return "restock";
    if (item?.status === "paused") return "resume";
    return item?.portions == null ? "pause" : "restock";
  });
  const form = useRef<HTMLFormElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const locked = useRef(false);
  const focusError = useRef(false);
  const editor = mode === "add" || mode === "edit";
  const confirmation = mode === "archive" || mode === "restore";
  const Modal = confirmation ? AlertDialog : Dialog;
  const titles: Record<MenuDialogMode, string> = {
    add: "Add dish",
    edit: "Edit dish",
    service: "Update service",
    archive: `Archive ${item?.name}?`,
    restore: `Restore ${item?.name}?`,
  };
  const submitLabels: Record<MenuDialogMode, string> = {
    add: "Add dish",
    edit: "Save changes",
    service: serviceLabels[operation],
    archive: "Archive dish",
    restore: "Restore dish",
  };

  useEffect(() => {
    if (failure && !pending && focusError.current) {
      focusError.current = false;
      const field = form.current?.querySelector<HTMLElement>(
        '[aria-invalid="true"]',
      );
      const alert = form.current?.querySelector<HTMLElement>('[role="alert"]');
      (field ?? alert)?.focus();
    }
  }, [failure, pending]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current) return;
    const data = new FormData(event.currentTarget);
    data.set("workspaceId", workspaceId);
    if (mode !== "add") {
      if (!item) return;
      data.set("itemId", item.id);
      data.set("version", String(item.version));
    }
    if (confirmation) data.set("operation", mode);
    locked.current = true;
    setFailure(undefined);
    startTransition(async () => {
      try {
        const result = editor
          ? await saveMenuItemAction(data)
          : await updateMenuServiceAction(data);
        if (!result.ok) {
          focusError.current = true;
          setFailure(result);
          return;
        }
        const name = item?.name ?? String(data.get("name")).trim();
        const messages: Record<MenuDialogMode, string> = {
          add: `${name} was added to the menu.`,
          edit: `Changes to ${String(data.get("name")).trim()} were saved.`,
          service: `Service settings for ${name} were updated.`,
          archive: `${name} was archived.`,
          restore: `${name} was restored to the menu and is paused.`,
        };
        onSaved(messages[mode], result.itemId);
      } catch {
        focusError.current = true;
        setFailure({
          ok: false,
          error:
            "The update could not be confirmed. Check the menu before retrying.",
        });
      } finally {
        locked.current = false;
      }
    });
  }

  return (
    <Modal.Root
      open
      onOpenChange={(open) => {
        if (!open && !locked.current) onClose();
      }}
    >
      <Modal.Portal>
        <Modal.Overlay className={styles.overlay} />
        <Modal.Content
          className={`ob-workspace ${styles.dialog}`}
          data-editor={editor}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const first =
              form.current?.querySelector<HTMLElement>("input, select");
            (confirmation ? cancel.current : first)?.focus();
          }}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <header className={styles.header}>
            <div>
              <Modal.Title className={styles.title}>{titles[mode]}</Modal.Title>
              {confirmation ? (
                <p className={styles.description}>{outletName} menu</p>
              ) : (
                <Modal.Description className={styles.description}>
                  {item ? `${item.name} · ${outletName}` : `${outletName} menu`}
                </Modal.Description>
              )}
            </div>
            {!confirmation && (
              <WorkspaceButton
                variant="quiet"
                className={styles.close}
                onClick={onClose}
                disabled={pending}
                aria-label="Close dialog"
              >
                <X size={18} aria-hidden="true" />
              </WorkspaceButton>
            )}
          </header>
          <form
            className={styles.form}
            ref={form}
            onSubmit={submit}
            onChange={(event) => {
              if (!failure?.fieldErrors || !(event.target instanceof Element))
                return;
              const name =
                event.target.getAttribute("data-field") ??
                event.target.getAttribute("name");
              const field = name === "quantity" ? "portions" : name;
              if (!field || !Object.hasOwn(failure.fieldErrors, field)) return;
              const fieldErrors = { ...failure.fieldErrors };
              delete fieldErrors[field as keyof VendorMenuItem];
              setFailure(
                Object.keys(fieldErrors).length
                  ? { ...failure, fieldErrors }
                  : undefined,
              );
            }}
            aria-busy={pending}
          >
            <div className={styles.body}>
              <fieldset className={styles.controls} disabled={pending}>
                {editor && (
                  <DishFields
                    item={item}
                    categories={categories}
                    errors={failure?.fieldErrors}
                  />
                )}
                {mode === "service" && item && (
                  <ServiceFields
                    item={item}
                    operation={operation}
                    onChange={(next) => {
                      setOperation(next);
                      setFailure(undefined);
                    }}
                    errors={failure?.fieldErrors}
                  />
                )}
                {mode === "archive" && (
                  <Modal.Description className={styles.confirmText}>
                    This dish will move to the archive and come off the order
                    desk. You can restore it later.
                  </Modal.Description>
                )}
                {mode === "restore" && (
                  <Modal.Description className={styles.confirmText}>
                    This dish will return to the menu paused. Review its price
                    and portions before resuming orders.
                  </Modal.Description>
                )}
              </fieldset>
              {failure && !failure.fieldErrors && (
                <p role="alert" tabIndex={-1} className={styles.error}>
                  {failure.error}
                </p>
              )}
            </div>
            <footer className={styles.footer}>
              <WorkspaceButton
                ref={cancel}
                onClick={onClose}
                disabled={pending}
              >
                Cancel
              </WorkspaceButton>
              <WorkspaceButton
                type="submit"
                variant={mode === "archive" ? "danger" : "primary"}
                disabled={
                  pending ||
                  (mode === "service" &&
                    operation === "resume" &&
                    item?.portions === 0)
                }
              >
                {pending ? "Saving…" : submitLabels[mode]}
              </WorkspaceButton>
            </footer>
          </form>
        </Modal.Content>
      </Modal.Portal>
    </Modal.Root>
  );
}
