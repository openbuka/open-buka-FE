"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormControl } from "@/components/forms/form-control";
import { checkoutSchema, type CheckoutValues } from "@/lib/form-schemas";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
import { canAddToBag, supportsFulfilment } from "@/lib/ordering";
import { FoodPrice } from "@/components/discovery/food-details";
export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, setQuantity, clearCart } = useApp();
  const [checkout, setCheckout] = useState(false);
  const [complete, setComplete] = useState(false);
  const [method, setMethod] = useState("pickup");
  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    mode: "onSubmit",
    defaultValues: { name: "", address: "", method: "pickup" },
  });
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
  const hasClosedKitchen = vendors.some((b) => !canAddToBag(b));
  const canDeliver = vendors.every((b) => supportsFulfilment(b, "delivery"));
  const canPickup = vendors.every((b) => supportsFulfilment(b, "pickup"));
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
    form.reset();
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
          <Button variant="plain" className="button" onClick={close}>
            Keep exploring
          </Button>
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
                  <FoodPrice food={food} />
                  <div className="quantity">
                    <Button
                      variant="plain"
                      aria-label={`Decrease ${food.name}`}
                      onClick={() => setQuantity(food.id, quantity - 1)}
                    >
                      <Minus size={14} />
                    </Button>
                    <span>{quantity}</span>
                    <Button
                      variant="plain"
                      aria-label={`Increase ${food.name}`}
                      onClick={() => setQuantity(food.id, quantity + 1)}
                      disabled={quantity >= 99}
                    >
                      <Plus size={14} />
                    </Button>
                    <Button
                      variant="plain"
                      className="remove-item"
                      aria-label={`Remove ${food.name}`}
                      onClick={() => setQuantity(food.id, 0)}
                    >
                      <Trash2 size={14} />
                    </Button>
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
            <RadioGroup
              aria-label="How would you like it?"
              value={effectiveMethod}
              onValueChange={(value) => {
                setMethod(value);
                form.setValue("method", value as "pickup" | "delivery");
              }}
            >
              <label>
                <RadioGroupItem value="pickup" disabled={!canPickup} />
                Pickup · free
              </label>
              <label>
                <RadioGroupItem value="delivery" disabled={!canDeliver} />
                Delivery · {naira(vendorIds.length * 1000)}
              </label>
            </RadioGroup>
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
            <FormProvider {...form}>
              <form
                noValidate
                onSubmit={(e) => {
                  form.setValue(
                    "method",
                    effectiveMethod === "delivery" ? "delivery" : "pickup",
                  );
                  return form.handleSubmit(() => {
                    if (
                      mixedCities ||
                      hasClosedKitchen ||
                      effectiveMethod === "mixed"
                    )
                      return;
                    clearCart();
                    setComplete(true);
                    form.reset();
                  })(e);
                }}
                className="stack-form"
              >
                <FormControl
                  name="name"
                  label="Your name"
                  autoComplete="name"
                  placeholder="What should we call you?"
                />
                {effectiveMethod === "delivery" && (
                  <FormControl
                    kind="textarea"
                    name="address"
                    label="Delivery address"
                    autoComplete="street-address"
                    placeholder="Street, neighbourhood and city"
                  />
                )}
                <p className="subtle-note">
                  This is a demo checkout. Details are not sent or saved.
                </p>
                <Button
                  variant="plain"
                  className="button full"
                  type="submit"
                  disabled={
                    mixedCities ||
                    hasClosedKitchen ||
                    effectiveMethod === "mixed"
                  }
                >
                  Complete demo checkout
                  <CheckCircle2 size={17} />
                </Button>
                <Button
                  variant="plain"
                  type="button"
                  className="text-link"
                  onClick={() => setCheckout(false)}
                >
                  Back to your bag
                </Button>
              </form>
            </FormProvider>
          ) : (
            <Button
              variant="plain"
              className="button full"
              disabled={
                effectiveMethod === "mixed" || mixedCities || hasClosedKitchen
              }
              onClick={() => {
                setCheckout(true);
                requestAnimationFrame(() => form.setFocus("name"));
              }}
            >
              Review demo order
              <ShoppingBag size={18} />
            </Button>
          )}
        </>
      )}
    </Dialog>
  );
}
