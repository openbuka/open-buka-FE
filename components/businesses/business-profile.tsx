"use client";
import { Card } from "@/components/ui/card";
import { ShareButton } from "./share-button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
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
  Phone,
  ArrowUpRight,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { foods, reviews, naira, startingPrice } from "@/data/catalog";
import { Photo, Rating } from "@/components/ui/common";
import type { Business } from "@/types";
import { canAddToBag } from "@/lib/ordering";
import {
  FoodDiscount,
  FoodPrice,
  FoodRating,
} from "@/components/discovery/food-details";
export function BusinessProfile({ business: b }: { business: Business }) {
  const [tab, setTab] = useState("Menu");
  const [category, setCategory] = useState("Popular");
  const { saved, toggleSave, addItem, cart, setCartOpen } = useApp();
  const menu = foods.filter((f) => f.businessId === b.id);
  const groups = ["Popular", ...new Set(menu.map((f) => f.category))];
  const businessReviews = reviews.filter((r) => r.businessId === b.id);
  const available = canAddToBag(b);
  const gallery = [
    ...(b.listing?.photos || []),
    ...menu
      .filter(
        (food, index) =>
          !b.listing?.photos.some((photo) => photo.image === food.image) &&
          menu.findIndex((item) => item.image === food.image) === index,
      )
      .map((food) => ({ image: food.image, caption: food.name })),
  ];
  return (
    <>
      <div className="profile-hero">
        <Photo
          name={b.image}
          alt={b.listing ? `Inside ${b.name}` : `Food from ${b.name}`}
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
              {b.listing
                ? `RESTAURANT · ${b.location.toUpperCase()}, ${b.city.toUpperCase()}`
                : b.verified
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
              {b.deliveryTime && (
                <span>
                  <Clock3 size={15} />
                  {b.deliveryTime}
                </span>
              )}
              {b.open !== undefined && (
                <span>{b.open ? "Open now" : "Closed for now"}</span>
              )}
              <span>
                From {naira(startingPrice(b))}
                {b.demoOrdering && " · sample price"}
              </span>
            </div>
          </div>
          <div className="profile-actions">
            <ShareButton business={b} showLabel />
            <Button
              variant="plain"
              className="button button-secondary"
              aria-pressed={saved.includes(b.id)}
              onClick={() => toggleSave(b.id)}
            >
              <Heart
                size={16}
                fill={saved.includes(b.id) ? "currentColor" : "none"}
              />
              {saved.includes(b.id) ? "Saved" : "Save place"}
            </Button>
            <Button
              variant="plain"
              className="icon-button"
              aria-label="Open your bag"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingBag size={21} />
            </Button>
          </div>
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList
            className="tabs"
            variant="line"
            aria-label="Business details"
          >
            {["Menu", "About", "Reviews", "Photos"].map((name) => (
              <TabsTrigger
                value={name}
                key={name}
                className={tab === name ? "active" : ""}
              >
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value={tab} key={tab}>
            {tab === "Menu" ? (
              <>
                <p className="page-note">
                  {b.demoOrdering ? (
                    "Sample menu prices for this preview, not confirmed restaurant prices. No real orders are sent."
                  ) : (
                    <>
                      Menu prices, offers, ratings and availability are
                      illustrative. {b.delivery ? "Delivery available. " : ""}
                      {b.pickup ? "Pickup available." : ""}
                    </>
                  )}
                </p>
                <div className="menu-layout">
                  <nav className="menu-categories" aria-label="Menu categories">
                    {groups.map((group) => (
                      <Button
                        variant="plain"
                        key={group}
                        aria-pressed={category === group}
                        className={category === group ? "active" : ""}
                        onClick={() => setCategory(group)}
                      >
                        {group}
                      </Button>
                    ))}
                  </nav>
                  <div className="menu-grid">
                    {menu
                      .filter(
                        (f) =>
                          category === "Popular" || f.category === category,
                      )
                      .map((f) => (
                        <Card asChild key={f.id}>
                          <article className="food-card" id={f.id}>
                            <FoodDiscount food={f} />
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
                              <FoodRating food={f} />
                              <p>{f.description}</p>
                              <div className="food-card-bottom">
                                <FoodPrice food={f} />
                                <Button
                                  variant="plain"
                                  className="button"
                                  disabled={!available}
                                  aria-label={`Add ${f.name} to bag`}
                                  onClick={() => addItem(f.id)}
                                >
                                  {!available
                                    ? "Closed"
                                    : cart.some((i) => i.foodId === f.id)
                                      ? `Add more (${cart.find((i) => i.foodId === f.id)!.quantity})`
                                      : "Add to bag"}
                                  <Plus size={15} />
                                </Button>
                              </div>
                            </div>
                          </article>
                        </Card>
                      ))}
                  </div>
                </div>
              </>
            ) : tab === "About" ? (
              <div className="profile-prose">
                <h2>A little more about {b.name}</h2>
                <p>{b.description}</p>
                {b.chef && (
                  <p>
                    Meet {b.chef}, the cook behind this demonstration kitchen.
                    Explore their food, save a favourite and make a little room
                    for something new.
                  </p>
                )}
                <h2>Find the kitchen</h2>
                {b.listing ? (
                  <>
                    <p>{b.listing.address}</p>
                    <div className="button-row">
                      <Button asChild variant="secondary">
                        <a href={`tel:${b.listing.phone}`}>
                          <Phone size={17} />
                          Call restaurant
                        </a>
                      </Button>
                      <Button asChild variant="secondary">
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.name + ", " + b.listing.address)}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Get directions
                          <ArrowUpRight size={17} />
                        </a>
                      </Button>
                    </div>
                  </>
                ) : (
                  <p>
                    {b.location}, {b.city}. The preview uses a neighbourhood
                    location; a precise address and opening schedule will be
                    supplied by the business before launch.
                  </p>
                )}
                <h2>Good to know</h2>
                <p>
                  Ask the kitchen about ingredients and allergens before
                  ordering.{" "}
                  {b.listing
                    ? "The restaurant photos are from public listings; menu prices shown here are samples for the preview."
                    : "The dishes pictured are illustrative food photography, and may differ from a final menu item."}
                </p>
              </div>
            ) : tab === "Reviews" ? (
              <div className="profile-prose">
                <h2>A taste of the conversation</h2>
                {!b.listing && (
                  <p className="preview-notice">
                    These reviews and ratings demonstrate the interface. They
                    are not real customer testimonials.
                  </p>
                )}
                {businessReviews.length ? (
                  businessReviews.map((r) => (
                    <Card asChild key={r.name}>
                      <article className="review-card">
                        <div>
                          <strong>{r.name}</strong>
                          <Rating value={r.rating} />
                        </div>
                        <p>{r.text}</p>
                        <small>{r.date} · Example review</small>
                      </article>
                    </Card>
                  ))
                ) : (
                  <p>
                    {b.listing
                      ? "No customer reviews have been added for this restaurant yet."
                      : "No example reviews have been added for this kitchen yet."}
                  </p>
                )}
              </div>
            ) : (
              <>
                <p className="page-note">
                  {b.listing
                    ? `Food and dining room photos from ${b.name}.`
                    : "Illustrative food photography for this demonstration profile."}
                </p>
                <div className="gallery-grid">
                  {gallery.map(({ image, caption }) => (
                    <Photo
                      key={image}
                      name={image}
                      alt={
                        b.listing
                          ? caption
                          : `${b.name} food inspiration — ${caption}`
                      }
                    />
                  ))}
                </div>
                {b.listing && (
                  <p className="directory-source">
                    Photos and location:{" "}
                    <a href={b.listing.source} target="_blank" rel="noreferrer">
                      {b.name} on Restaurant Guru
                    </a>
                    .
                  </p>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
