"use client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowUpRight, Heart, BadgeCheck, MapPin, Share2 } from "lucide-react";
import { useApp } from "@/components/providers";
import { Photo, Rating } from "@/components/ui/common";
import { naira, startingPrice } from "@/data/catalog";
import type { Business } from "@/types";
export function BusinessCard({
  business: b,
  editorial = false,
  layout = "standard",
}: {
  business: Business;
  editorial?: boolean;
  layout?: "standard" | "feature";
}) {
  const { saved, toggleSave, notify } = useApp();
  const isSaved = saved.includes(b.id);
  const price = startingPrice(b);
  async function share() {
    const url = `${window.location.origin}/business/${b.slug}`;
    try {
      if (navigator.share) await navigator.share({ title: b.name, url });
      else {
        await navigator.clipboard.writeText(url);
        notify("Link copied. Good food is better shared.");
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError")
        notify("Sharing is unavailable. You can copy this page’s address.");
    }
  }
  const content = (
    <>
      <div className="business-card-title">
        <h3>
          <Link href={`/business/${b.slug}`}>{b.name}</Link>
          {b.verified && (
            <BadgeCheck
              size={16}
              className="verified"
              aria-label="Demo verified business"
            />
          )}
        </h3>
        <Rating value={b.rating} />
      </div>
      {layout !== "feature" && (
        <p className="business-category">
          {b.categories.slice(0, 2).join(" · ")}
        </p>
      )}
      <div className="business-meta">
        <span>
          <MapPin size={13} />
          {b.location}, {b.city}
        </span>
        {layout !== "feature" && <span>{b.deliveryTime}</span>}
      </div>
      {editorial && (
        <div className="business-description">
          <p>{b.description}</p>
          {b.chef && layout !== "feature" && (
            <span className="kitchen-byline">In the kitchen with {b.chef}</span>
          )}
        </div>
      )}
      <div className="business-card-bottom">
        <span>
          {Number.isFinite(price) ? (
            <>
              From <strong>{naira(price)}</strong>
              {b.demoOrdering && (
                <small className="sample-price-note">Sample menu price</small>
              )}
            </>
          ) : (
            "Explore the kitchen"
          )}
        </span>
        <div>
          {layout !== "feature" && (
            <Button
              variant="plain"
              className="share-button"
              aria-label={`Share ${b.name}`}
              onClick={share}
            >
              <Share2 size={15} />
            </Button>
          )}
          <Link className="text-link" href={`/business/${b.slug}`}>
            View menu
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </>
  );
  return (
    <Card asChild>
      <article
        data-reveal
        className={`business-card ${editorial ? "editorial-card" : ""} ${layout === "feature" ? "feature-card" : ""}`}
      >
        <div className="business-image-wrap">
          <Link href={`/business/${b.slug}`} tabIndex={-1} aria-hidden="true">
            <Photo
              name={b.image}
              alt={`${b.name} — ${b.categories.slice(0, 2).join(" and ")}`}
              sizes={
                layout === "feature"
                  ? "(max-width: 600px) 90vw, (max-width: 1279px) 35vw, 22vw"
                  : editorial
                    ? "(max-width: 600px) 90vw, 40vw"
                    : "(max-width: 600px) 90vw, (max-width: 1100px) 45vw, 33vw"
              }
            />
          </Link>
          {layout !== "feature" && (b.pick || b.isNew) && (
            <span className={`image-badge ${b.isNew ? "new" : ""}`}>
              {b.isNew ? "Just added" : "OpenBuka pick"}
            </span>
          )}
          <Button
            variant="plain"
            className={`save-button ${isSaved ? "saved" : ""}`}
            aria-label={`${isSaved ? "Unsave" : "Save"} ${b.name}`}
            aria-pressed={isSaved}
            onClick={() => toggleSave(b.id)}
          >
            <Heart size={18} fill={isSaved ? "currentColor" : "none"} />
          </Button>
        </div>
        {layout === "feature" ? (
          <div className="feature-card-content">{content}</div>
        ) : (
          content
        )}
      </article>
    </Card>
  );
}
