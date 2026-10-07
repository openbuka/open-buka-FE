"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Clock3,
  Heart,
  MapPin,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { foods, reviews, naira, startingPrice } from "@/data/catalog";
import { Photo, Rating } from "@/components/ui/common";
import type { Business } from "@/types";
export function BusinessProfile({ business: b }: { business: Business }) {
  const [tab, setTab] = useState("Menu");
  const [category, setCategory] = useState("Popular");
  const { saved, toggleSave, addItem, cart, setCartOpen } = useApp();
  const menu = foods.filter((f) => f.businessId === b.id);
  const groups = ["Popular", ...new Set(menu.map((f) => f.category))];
  const businessReviews = reviews.filter((r) => r.businessId === b.id);
  return (
    <>
      <div className="profile-hero">
        <Photo
          name={b.image}
          alt={`Food from ${b.name}`}
          priority
          sizes="100vw"
        />
        <Link className="profile-back" href="/discover">
          <ArrowLeft size={16} />
          Back to discovery
        </Link>
      </div>
      <div className="container page-content">
        <div className="profile-header">
          <div>
            <p className="eyebrow">
              {b.verified && <BadgeCheck size={15} />}{" "}
              {b.verified
                ? "OPENBUKA VERIFIED · DEMO PROFILE"
                : "A NEW DISCOVERY · DEMO PROFILE"}
            </p>
            <h1>{b.name}</h1>
            <p>{b.description}</p>
            <div className="profile-info">
              <Rating value={b.rating} count={b.reviewCount} />
              <span>
                <MapPin size={15} />
                {b.location}, {b.city}
              </span>
              <span>
                <Clock3 size={15} />
                {b.deliveryTime}
              </span>
              <span>{b.open ? "Open now" : "Closed for now"}</span>
              <span>From {naira(startingPrice(b))}</span>
            </div>
          </div>
          <div className="profile-actions">
            <button
              className="button button-secondary"
              aria-pressed={saved.includes(b.id)}
              onClick={() => toggleSave(b.id)}
            >
              <Heart
                size={16}
                fill={saved.includes(b.id) ? "currentColor" : "none"}
              />
              {saved.includes(b.id) ? "Saved" : "Save place"}
            </button>
            <button
              className="icon-button"
              aria-label="Open your bag"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingBag size={21} />
            </button>
          </div>
        </div>
        <div className="tabs" role="tablist" aria-label="Business details">
          {["Menu", "About", "Reviews", "Photos"].map((name, index) => (
            <button
              role="tab"
              id={`tab-${name}`}
              aria-selected={tab === name}
              aria-controls={`panel-${name}`}
              tabIndex={tab === name ? 0 : -1}
              key={name}
              className={tab === name ? "active" : ""}
              onClick={() => setTab(name)}
              onKeyDown={(e) => {
                const tabs = ["Menu", "About", "Reviews", "Photos"];
                const next =
                  e.key === "ArrowRight"
                    ? (index + 1) % 4
                    : e.key === "ArrowLeft"
                      ? (index + 3) % 4
                      : e.key === "Home"
                        ? 0
                        : e.key === "End"
                          ? 3
                          : -1;
                if (next >= 0) {
                  e.preventDefault();
                  setTab(tabs[next]);
                  document.getElementById(`tab-${tabs[next]}`)?.focus();
                }
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          tabIndex={0}
        >
          {tab === "Menu" ? (
            <>
              <p className="page-note">
                Made fresh, worth finding. Menu prices and availability are
                examples. {b.delivery ? "Delivery available. " : ""}
                {b.pickup ? "Pickup available." : ""}
              </p>
              <div className="menu-layout">
                <nav className="menu-categories" aria-label="Menu categories">
                  {groups.map((group) => (
                    <button
                      key={group}
                      aria-pressed={category === group}
                      className={category === group ? "active" : ""}
                      onClick={() => setCategory(group)}
                    >
                      {group}
                    </button>
                  ))}
                </nav>
                <div className="menu-grid">
                  {menu
                    .filter(
                      (f) => category === "Popular" || f.category === category,
                    )
                    .map((f) => (
                      <article className="food-card" key={f.id}>
                        <Photo
                          name={f.image}
                          alt={
                            f.name === "Amala & ewedu"
                              ? "Nigerian soup and swallow — illustrative menu photography"
                              : f.name
                          }
                          sizes="(max-width: 600px) 90vw, (max-width: 760px) 45vw, 35vw"
                        />
                        <div className="food-card-content">
                          <h3>{f.name}</h3>
                          <p>{f.description}</p>
                          <div className="food-card-bottom">
                            <strong>{naira(f.price)}</strong>
                            <button
                              className="button"
                              disabled={!b.open}
                              aria-label={`Add ${f.name} to bag`}
                              onClick={() => addItem(f.id)}
                            >
                              {!b.open
                                ? "Closed"
                                : cart.some((i) => i.foodId === f.id)
                                  ? `Add more (${cart.find((i) => i.foodId === f.id)!.quantity})`
                                  : "Add to bag"}
                              <Plus size={15} />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                </div>
              </div>
            </>
          ) : tab === "About" ? (
            <div className="profile-prose">
              <h2>A little more about {b.name}</h2>
              <p>{b.description}</p>
              <p>
                Meet {b.chef}, the cook behind this demonstration kitchen.
                Explore their food, save a favourite and make a little room for
                something new.
              </p>
              <h2>Find the kitchen</h2>
              <p>
                {b.location}, {b.city}. The preview uses a neighbourhood
                location; a precise address and opening schedule will be
                supplied by the business before launch.
              </p>
              <h2>Good to know</h2>
              <p>
                Ask the kitchen about ingredients and allergens before ordering.
                The dishes pictured are illustrative food photography, and may
                differ from a final menu item.
              </p>
            </div>
          ) : tab === "Reviews" ? (
            <div className="profile-prose">
              <h2>A taste of the conversation</h2>
              <p className="preview-notice">
                These reviews and ratings demonstrate the interface. They are
                not real customer testimonials.
              </p>
              {businessReviews.length ? (
                businessReviews.map((r) => (
                  <article className="review-card" key={r.name}>
                    <div>
                      <strong>{r.name}</strong>
                      <Rating value={r.rating} />
                    </div>
                    <p>{r.text}</p>
                    <small>{r.date} · Example review</small>
                  </article>
                ))
              ) : (
                <p>No example reviews have been added for this kitchen yet.</p>
              )}
            </div>
          ) : (
            <>
              <p className="page-note">
                Illustrative food photography for this demonstration profile.
              </p>
              <div className="gallery-grid">
                {[...new Set(menu.map((f) => f.image))].map((name) => (
                  <Photo
                    key={name}
                    name={name}
                    alt={`${b.name} food inspiration — ${name}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
