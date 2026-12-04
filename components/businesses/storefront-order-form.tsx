"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Plus, ShoppingBag, X } from "lucide-react";
import { placePickupOrderAction } from "@/app/business/pickup-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { naira } from "@/data/catalog";
import type { PublicStorefront } from "@/lib/vendor-storefront";
import styles from "./storefront-order-form.module.css";

type Line = { key: number; dishId: string; quantity: string };

export function StorefrontOrderForm({
  storefront,
  initialDishId,
}: {
  storefront: PublicStorefront;
  initialDishId?: string;
}) {
  const id = useId();
  const router = useRouter();
  const available = storefront.menu.filter((dish) => dish.available);
  const initial = available.find((dish) => dish.id === initialDishId)?.id ?? "";
  const [lines, setLines] = useState<Line[]>([
    { key: 0, dishId: initial, quantity: "1" },
  ]);
  const nextLine = useRef(1);
  const requestId = useRef("");
  const retry = useRef<{ data: FormData; total: number } | null>(null);
  const locked = useRef(false);
  const [pending, startTransition] = useTransition();
  const [retryTotal, setRetryTotal] = useState<number | null>(null);
  const uncertain = retryTotal !== null;
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<{ ref: string; total: number } | null>(
    null,
  );
  const total = lines.reduce(
    (sum, line) =>
      sum +
      (available.find((dish) => dish.id === line.dishId)?.price ?? 0) *
        (Number(line.quantity) || 0),
    0,
  );

  function changeLine(
    key: number,
    patch: Partial<Pick<Line, "dishId" | "quantity">>,
  ) {
    setLines((current) =>
      current.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );
    setError("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current) return;
    const data = retry.current?.data ?? new FormData(event.currentTarget);
    const submittedTotal = retry.current?.total ?? total;
    if (!retry.current) {
      if (
        !lines.every((line) =>
          available.some((dish) => dish.id === line.dishId),
        )
      ) {
        setError("Choose an available dish for each item.");
        return;
      }
      requestId.current ||= crypto.randomUUID();
      data.set("requestId", requestId.current);
      data.set("slug", storefront.slug);
      retry.current = { data, total: submittedTotal };
    }
    locked.current = true;
    setError("");
    startTransition(async () => {
      try {
        const result = await placePickupOrderAction(data);
        retry.current = null;
        setRetryTotal(null);
        if (result.ok) {
          setReceipt({ ref: result.ref, total: submittedTotal });
        } else {
          setError(result.error);
          router.refresh();
        }
      } catch {
        setRetryTotal(submittedTotal);
        setError(
          "We couldn’t confirm your order. Retry to check whether the kitchen received it.",
        );
      } finally {
        locked.current = false;
      }
    });
  }

  function startAnother() {
    requestId.current = "";
    setLines([{ key: nextLine.current++, dishId: "", quantity: "1" }]);
    setReceipt(null);
    router.refresh();
  }

  const closedMessage = storefront.open
    ? "There are no dishes available for pickup right now."
    : "This kitchen is currently closed for pickup.";
  return (
    <section className={styles.panel} aria-labelledby={id + "-title"}>
      <header className={styles.header}>
        <ShoppingBag size={20} aria-hidden="true" />
        <h2 id={id + "-title"}>Order for pickup</h2>
      </header>
      {storefront.pickupAddress && (
        <p className={styles.muted}>Collect at {storefront.pickupAddress}</p>
      )}
      {receipt ? (
        <div className={styles.receipt}>
          <div role="status">
            <CheckCircle2 size={22} aria-hidden="true" />
            <div>
              <h3>Order received</h3>
              <p>
                Give the kitchen your order reference{" "}
                <strong>{receipt.ref}</strong> at pickup.
              </p>
              <p>Pay {naira(receipt.total)} at pickup.</p>
            </div>
          </div>
          {storefront.open && available.length > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={startAnother}
            >
              Place another order
            </Button>
          )}
        </div>
      ) : (!storefront.open || available.length === 0) && !uncertain ? (
        <p className={styles.muted} role="status">
          {error || closedMessage}
        </p>
      ) : (
        <form onSubmit={submit} aria-busy={pending}>
          <fieldset disabled={pending || uncertain} className={styles.controls}>
            <legend className="sr-only">Pickup order details</legend>
            {lines.map((line, index) => {
              const lineId = id + "-" + line.key;
              const selected = storefront.menu.find(
                (dish) => dish.id === line.dishId,
              );
              return (
                <div className={styles.row} key={line.key}>
                  <div className={styles.field}>
                    <label htmlFor={lineId + "-dish"}>
                      {lines.length > 1 ? "Dish " + (index + 1) : "Dish"}
                    </label>
                    <NativeSelect
                      id={lineId + "-dish"}
                      name="itemId"
                      value={line.dishId}
                      required
                      onChange={(event) =>
                        changeLine(line.key, { dishId: event.target.value })
                      }
                    >
                      <option value="">Choose a dish</option>
                      {selected && !selected.available && (
                        <option value={selected.id} disabled>
                          {selected.name} · Unavailable
                        </option>
                      )}
                      {available.map((dish) => (
                        <option
                          key={dish.id}
                          value={dish.id}
                          disabled={lines.some(
                            (other) =>
                              other.key !== line.key &&
                              other.dishId === dish.id,
                          )}
                        >
                          {dish.name} · {naira(dish.price)}
                        </option>
                      ))}
                    </NativeSelect>
                    <input
                      type="hidden"
                      name="unitPrice"
                      value={selected?.price ?? ""}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor={lineId + "-quantity"}>Quantity</label>
                    <Input
                      id={lineId + "-quantity"}
                      name="quantity"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={99}
                      step={1}
                      required
                      value={line.quantity}
                      onChange={(event) =>
                        changeLine(line.key, { quantity: event.target.value })
                      }
                    />
                  </div>
                  {lines.length > 1 && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={"Remove item " + (index + 1)}
                      onClick={() => {
                        setLines(
                          lines.filter((other) => other.key !== line.key),
                        );
                        setError("");
                      }}
                    >
                      <X size={17} aria-hidden="true" />
                    </Button>
                  )}
                </div>
              );
            })}
            {lines.length < Math.min(25, available.length) && (
              <Button
                type="button"
                variant="link"
                className={styles.add}
                onClick={() =>
                  setLines([
                    ...lines,
                    { key: nextLine.current++, dishId: "", quantity: "1" },
                  ])
                }
              >
                <Plus size={15} aria-hidden="true" /> Add another dish
              </Button>
            )}
            <div className={styles.field}>
              <label htmlFor={id + "-customer"}>Pickup name</label>
              <Input
                id={id + "-customer"}
                name="customer"
                autoComplete="name"
                minLength={2}
                maxLength={80}
                required
              />
            </div>
          </fieldset>
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
          <div className={styles.checkout}>
            <div>
              <span>Pay at pickup</span>
              <strong>{naira(retryTotal ?? total)}</strong>
            </div>
            <Button type="submit" disabled={pending}>
              {pending
                ? "Sending order…"
                : uncertain
                  ? "Retry order"
                  : "Place pickup order"}{" "}
              <ArrowRight size={16} aria-hidden="true" />
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
