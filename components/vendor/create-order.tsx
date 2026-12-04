"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { createVendorOrderAction } from "@/app/vendor/actions";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  WorkspaceInput,
  WorkspaceSelect,
  WorkspaceTextarea,
} from "@/components/workspace/fields";
import { WorkspaceButton } from "@/components/workspace/records";
import { naira } from "@/data/catalog";
import type { VendorRole } from "@/lib/vendor-auth-types";
import { menuAvailability, type OrderMenuItem } from "@/lib/vendor-menu";
import { canCreateVendorOrder } from "@/lib/vendor-orders";
import styles from "./create-order.module.css";

type DraftItem = {
  id: number;
  menuItemId: string;
  name: string;
  quantity: string;
  unitPrice: string;
};
const blankItem = (id: number): DraftItem => ({
  id,
  menuItemId: "",
  name: "",
  quantity: "1",
  unitPrice: "",
});

export function CreateOrder({
  workspaceId,
  menuItems,
  role,
  onCreated,
}: {
  workspaceId: string;
  menuItems: readonly OrderMenuItem[];
  role: VendorRole;
  onCreated: (ref: string) => void;
}) {
  const [requestId, setRequestId] = useState<string | null>(null);
  const [items, setItems] = useState<DraftItem[]>([blankItem(0)]);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const nextItem = useRef(1);
  const itemToFocus = useRef<number | null>(null);
  const savedOrderRef = useRef<string | null>(null);
  const customer = useRef<HTMLInputElement>(null);
  const addItemButton = useRef<HTMLButtonElement>(null);
  const total = items.reduce(
    (sum, item) => sum + Number(item.quantity) * Number(item.unitPrice),
    0,
  );

  if (!canCreateVendorOrder(role)) return null;
  const availableDishes = menuItems.filter(
    (dish) => menuAvailability(dish) === "Available",
  );

  function addDish(id: string) {
    const dish = availableDishes.find((entry) => entry.id === id);
    if (!dish) return;
    const existing = items.find((line) => line.menuItemId === id);
    if (existing) {
      if (
        existing.name !== dish.name ||
        Number(existing.unitPrice) !== dish.price
      ) {
        setItems((current) =>
          current.map((line) =>
            line.id === existing.id
              ? { ...line, name: dish.name, unitPrice: String(dish.price) }
              : line,
          ),
        );
        setError("");
        return;
      }
      const quantity = Number(existing.quantity) + 1;
      if (dish.portions !== null && quantity > dish.portions) {
        setError(
          `Only ${dish.portions} portions of ${dish.name} are available.`,
        );
        return;
      }
      updateItem(existing.id, "quantity", String(quantity));
    } else {
      const blank = items.find(
        (line) => !line.name.trim() && !line.menuItemId && !line.unitPrice,
      );
      const row = {
        ...blankItem(blank?.id ?? nextItem.current++),
        menuItemId: dish.id,
        name: dish.name,
        unitPrice: String(dish.price),
      };
      setItems(
        blank
          ? items.map((line) => (line.id === blank.id ? row : line))
          : [...items, row],
      );
    }
    setError("");
  }

  function changeOpen(open: boolean) {
    if (pending) return;
    if (open) {
      setItems([blankItem(0)]);
      setError("");
      nextItem.current = 1;
      setRequestId(crypto.randomUUID());
    } else {
      setRequestId(null);
    }
  }

  function updateItem(
    id: number,
    field: "name" | "quantity" | "unitPrice",
    value: string,
  ) {
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!requestId || pending) return;
    const data = new FormData(event.currentTarget);
    data.set("requestId", requestId);
    data.set("workspaceId", workspaceId);
    setError("");
    startTransition(async () => {
      try {
        const result = await createVendorOrderAction(data);
        if ("ref" in result) {
          savedOrderRef.current = result.ref;
          setRequestId(null);
        } else {
          setError(result.error);
        }
      } catch {
        setError(
          "Couldn’t confirm the order. Retry to check and finish saving it.",
        );
      }
    });
  }

  return (
    <Sheet open={requestId !== null} onOpenChange={changeOpen}>
      <SheetTrigger asChild>
        <WorkspaceButton variant="primary" className={styles.create}>
          <Plus size={16} strokeWidth={2.25} aria-hidden="true" /> Create new
          order
        </WorkspaceButton>
      </SheetTrigger>
      <SheetContent
        aria-describedby={undefined}
        className={`dialog ${styles.dialog}`}
        showCloseButton={false}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          customer.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          if (savedOrderRef.current) {
            event.preventDefault();
            onCreated(savedOrderRef.current);
            savedOrderRef.current = null;
          }
        }}
      >
        <header className={styles.heading}>
          <SheetTitle>Create new order</SheetTitle>
          <SheetClose asChild>
            <WorkspaceButton
              variant="quiet"
              className={styles.iconButton}
              aria-label="Close dialog"
              disabled={pending}
            >
              <X size={19} aria-hidden="true" />
            </WorkspaceButton>
          </SheetClose>
        </header>
        <form onSubmit={submit}>
          <fieldset className={styles.fields} disabled={pending}>
            <div className={styles.pair}>
              <WorkspaceInput
                ref={customer}
                label="Customer name"
                name="customer"
                required
                maxLength={100}
                autoComplete="off"
              />
              <WorkspaceSelect
                label="Order type"
                name="channel"
                defaultValue="Pickup"
              >
                <option>Pickup</option>
                <option>Delivery</option>
                <option>Dine-in</option>
              </WorkspaceSelect>
            </div>
            <fieldset className={styles.items}>
              <legend>Order items</legend>
              {availableDishes.length > 0 && (
                <WorkspaceSelect
                  label="Add from menu"
                  value=""
                  onChange={(event) => addDish(event.target.value)}
                >
                  <option value="" disabled>
                    Choose a dish
                  </option>
                  {availableDishes.map((dish) => (
                    <option key={dish.id} value={dish.id}>
                      {dish.name} · {naira(dish.price)}
                    </option>
                  ))}
                </WorkspaceSelect>
              )}
              {items.map((item, index) => (
                <div className={styles.line} key={item.id}>
                  <WorkspaceInput
                    label="Item name"
                    name="itemName"
                    ref={(input) => {
                      if (input && itemToFocus.current === item.id) {
                        itemToFocus.current = null;
                        input.focus();
                      }
                    }}
                    required
                    maxLength={100}
                    readOnly={Boolean(item.menuItemId)}
                    value={item.name}
                    onChange={(event) =>
                      updateItem(item.id, "name", event.target.value)
                    }
                  />
                  <WorkspaceInput
                    label="Quantity"
                    name="quantity"
                    type="number"
                    inputMode="numeric"
                    required
                    min={1}
                    step={1}
                    max={
                      menuItems.find((dish) => dish.id === item.menuItemId)
                        ?.portions ?? undefined
                    }
                    value={item.quantity}
                    onChange={(event) =>
                      updateItem(item.id, "quantity", event.target.value)
                    }
                  />
                  <WorkspaceInput
                    label="Unit price (₦)"
                    name="unitPrice"
                    type="number"
                    inputMode="numeric"
                    required
                    min={1}
                    step={1}
                    value={item.unitPrice}
                    readOnly={Boolean(item.menuItemId)}
                    onChange={(event) =>
                      updateItem(item.id, "unitPrice", event.target.value)
                    }
                  />
                  <input
                    type="hidden"
                    name="menuItemId"
                    value={item.menuItemId}
                  />
                  {(items.length > 1 || item.menuItemId) && (
                    <WorkspaceButton
                      type="button"
                      variant="quiet"
                      className={styles.iconButton}
                      aria-label={`Remove item ${index + 1}`}
                      onClick={() => {
                        setItems((current) =>
                          current.length === 1
                            ? [blankItem(item.id)]
                            : current.filter((line) => line.id !== item.id),
                        );
                        setError("");
                        addItemButton.current?.focus();
                      }}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </WorkspaceButton>
                  )}
                </div>
              ))}
              <WorkspaceButton
                type="button"
                ref={addItemButton}
                variant="quiet"
                className={styles.add}
                onClick={() => {
                  const id = nextItem.current++;
                  itemToFocus.current = id;
                  setItems((current) => [...current, blankItem(id)]);
                }}
              >
                <Plus size={15} aria-hidden="true" /> Add item
              </WorkspaceButton>
            </fieldset>
            <WorkspaceSelect
              label="Payment"
              name="payment"
              defaultValue="Unpaid"
            >
              <option>Unpaid</option>
              {["Cash", "Card", "Transfer"].map((method) => (
                <option key={method} value={method}>
                  {method} · paid
                </option>
              ))}
            </WorkspaceSelect>
            <WorkspaceTextarea
              label="Order note"
              name="note"
              rows={2}
              maxLength={500}
            />
            <div className={styles.total}>
              <span>Grand total</span>
              <strong>
                {Number.isSafeInteger(total) ? naira(total) : "—"}
              </strong>
            </div>
          </fieldset>
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
          <footer className={styles.actions}>
            <SheetClose asChild>
              <WorkspaceButton type="button" disabled={pending}>
                Cancel
              </WorkspaceButton>
            </SheetClose>
            <WorkspaceButton type="submit" variant="primary" disabled={pending}>
              {pending ? "Creating…" : "Create order"}
            </WorkspaceButton>
          </footer>
        </form>
      </SheetContent>
    </Sheet>
  );
}
