"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState, Photo } from "@/components/ui/common";
import { businesses, foods, naira } from "@/data/catalog";
export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, setQuantity, clearCart } = useApp();
  const [checkout, setCheckout] = useState(false);
  const [complete, setComplete] = useState(false);
  const [method, setMethod] = useState("pickup");
  const nameRef = useRef<HTMLInputElement>(null);
  const items = cart.flatMap((item) => {
    const food = foods.find((f) => f.id === item.foodId);
    return food ? [{ ...item, food }] : [];
  });
  const subtotal = items.reduce(
    (sum, item) => sum + item.food.price * item.quantity,
    0,
  );
  const vendorIds = [...new Set(items.map((i) => i.food.businessId))];
  const vendors = vendorIds.map((id) => businesses.find((b) => b.id === id)!);
  const mixedCities = new Set(vendors.map((b) => b.city)).size > 1;
  const hasClosedKitchen = vendors.some((b) => !b.open);
  const canDeliver = vendors.every((b) => b.delivery);
  const canPickup = vendors.every((b) => b.pickup);
  const effectiveMethod =
    method === "delivery" && canDeliver
      ? "delivery"
      : canPickup
        ? "pickup"
        : canDeliver
          ? "delivery"
          : "mixed";
  const delivery = effectiveMethod === "delivery" ? vendorIds.length * 1000 : 0;
  const close = () => {
    setCartOpen(false);
    setCheckout(false);
    setComplete(false);
  };
  return (
    <Dialog
      open={cartOpen}
      onClose={close}
      title={
        complete
          ? "A delicious rehearsal"
          : checkout
            ? "Review your meal"
            : "Your food bag"
      }
      drawer
    >
      {complete ? (
        <div className="empty-state">
          <CheckCircle2 size={45} />
          <h2 tabIndex={-1} ref={(node) => node?.focus()}>
            You’re all set for the demo.
          </h2>
          <p>
            No payment was taken and no order was sent. Your real discovery
            journey is still ahead.
          </p>
          <button className="button" onClick={close}>
            Keep exploring
          </button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="Something good belongs here."
          description="Your next favourite meal could go here. Find a kitchen and add something delicious."
        >
          <Link href="/discover" className="button" onClick={close}>
            Explore food
            <ArrowRight size={16} />
          </Link>
        </EmptyState>
      ) : (
        <>
          <p className="subtle-note">
            Preview bag · no real orders or payments
          </p>
          <div className="cart-items">
            {items.map(({ food, quantity }) => (
              <article className="cart-item" key={food.id}>
                <Photo name={food.image} alt="" sizes="90px" />
                <div>
                  <p className="eyebrow">
                    {businesses.find((b) => b.id === food.businessId)?.name}
                  </p>
                  <h3>{food.name}</h3>
                  <strong>{naira(food.price)}</strong>
                  <div className="quantity">
                    <button
                      aria-label={`Decrease ${food.name}`}
                      onClick={() => setQuantity(food.id, quantity - 1)}
                    >
                      <Minus size={14} />
                    </button>
                    <span>{quantity}</span>
                    <button
                      aria-label={`Increase ${food.name}`}
                      onClick={() => setQuantity(food.id, quantity + 1)}
                      disabled={quantity >= 99}
                    >
                      <Plus size={14} />
                    </button>
                    <button
                      className="remove-item"
                      aria-label={`Remove ${food.name}`}
                      onClick={() => setQuantity(food.id, 0)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {mixedCities && (
            <p className="preview-notice" role="alert">
              Your bag has kitchens in different cities. Keep items from one
              city to review an order.
            </p>
          )}
          {hasClosedKitchen && (
            <p className="preview-notice" role="alert">
              A kitchen in your bag is closed. Remove its items to continue.
            </p>
          )}
          <fieldset className="fulfilment">
            <legend>How would you like it?</legend>
            <label>
              <input
                type="radio"
                name="fulfilment"
                value="pickup"
                checked={effectiveMethod === "pickup"}
                disabled={!canPickup}
                onChange={() => setMethod("pickup")}
              />
              Pickup · free
            </label>
            <label>
              <input
                type="radio"
                name="fulfilment"
                value="delivery"
                checked={effectiveMethod === "delivery"}
                disabled={!canDeliver}
                onChange={() => setMethod("delivery")}
              />
              Delivery · {naira(vendorIds.length * 1000)}
            </label>
            {effectiveMethod === "mixed" && (
              <p role="alert">
                These kitchens have different collection options. Remove an item
                to choose a shared option.
              </p>
            )}
          </fieldset>
          <div className="cart-totals">
            <p>
              <span>Subtotal</span>
              <span>{naira(subtotal)}</span>
            </p>
            <p>
              <span>
                {effectiveMethod === "delivery"
                  ? "Estimated delivery"
                  : "Pickup"}
              </span>
              <span>{naira(delivery)}</span>
            </p>
            <p className="total">
              <strong>Total</strong>
              <strong>{naira(subtotal + delivery)}</strong>
            </p>
          </div>
          {checkout ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  mixedCities ||
                  hasClosedKitchen ||
                  effectiveMethod === "mixed"
                )
                  return;
                clearCart();
                setComplete(true);
              }}
              className="stack-form"
            >
              <label>
                Your name
                <input
                  ref={nameRef}
                  required
                  name="name"
                  autoComplete="name"
                  placeholder="What should we call you?"
                />
              </label>
              {effectiveMethod === "delivery" && (
                <label>
                  Delivery address
                  <textarea
                    required
                    name="address"
                    autoComplete="street-address"
                    placeholder="Street, neighbourhood and city"
                  />
                </label>
              )}
              <p className="subtle-note">
                This is a demo checkout. Details are not sent or saved.
              </p>
              <button
                className="button full"
                type="submit"
                disabled={
                  mixedCities || hasClosedKitchen || effectiveMethod === "mixed"
                }
              >
                Complete demo checkout
                <CheckCircle2 size={17} />
              </button>
              <button
                type="button"
                className="text-link"
                onClick={() => setCheckout(false)}
              >
                Back to your bag
              </button>
            </form>
          ) : (
            <button
              className="button full"
              disabled={
                effectiveMethod === "mixed" || mixedCities || hasClosedKitchen
              }
              onClick={() => {
                setCheckout(true);
                requestAnimationFrame(() => nameRef.current?.focus());
              }}
            >
              Review demo order
              <ShoppingBag size={18} />
            </button>
          )}
        </>
      )}
    </Dialog>
  );
}
