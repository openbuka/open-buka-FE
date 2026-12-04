import Link from "next/link";
import { ArrowLeft, BadgeCheck, CalendarClock, MapPin } from "lucide-react";
import { Photo } from "@/components/ui/common";
import { FoodCard } from "@/components/discovery/food-card";
import { StorefrontOrderForm } from "./storefront-order-form";
import { SaveKitchenButton } from "./save-kitchen-button";
import { ShareButton } from "./share-button";
import { storefrontDishes, storefrontKitchen } from "@/lib/public-catalog";
import type { PublicStorefront } from "@/lib/vendor-storefront";
import styles from "./public-storefront.module.css";

function openingTimes({
  open,
  close,
  closed,
}: PublicStorefront["hours"][number]) {
  if (closed) return "Closed";
  if (open === close) return "Open 24 hours";
  return `${open} – ${close}${close < open ? " next day" : ""}`;
}

export function PublicKitchenPage({
  storefront,
  initialDishId,
}: {
  storefront: PublicStorefront;
  initialDishId?: string;
}) {
  const kitchen = storefrontKitchen(storefront);
  const dishes = storefrontDishes(storefront);
  return (
    <>
      {kitchen.image && (
        <div className={`profile-hero ${styles.cover}`}>
          <Photo
            name={kitchen.image}
            alt={
              storefront.coverPhoto
                ? `${kitchen.name} cover photo`
                : `Food from ${kitchen.name}`
            }
            priority
            sizes="100vw"
          />
          <Link className="profile-back" href="/discover">
            <ArrowLeft size={16} /> Back to discovery
          </Link>
        </div>
      )}
      <div className="container page-content">
        {!kitchen.image && (
          <Link className={`text-link ${styles.back}`} href="/discover">
            <ArrowLeft size={16} /> Back to discovery
          </Link>
        )}
        <div className="profile-header">
          <div>
            <div className={styles.name}>
              <h1>{kitchen.name}</h1>
              {kitchen.verified && (
                <BadgeCheck
                  className="verified"
                  size={22}
                  role="img"
                  aria-label="Verified business"
                />
              )}
            </div>
            <div className="profile-info">
              <span>
                <MapPin size={15} />{" "}
                {[
                  ...new Set(
                    [
                      storefront.outletName,
                      kitchen.location,
                      kitchen.city,
                    ].filter(Boolean),
                  ),
                ].join(", ")}
              </span>
              <span>
                {kitchen.open ? "Open for pickup" : "Closed for pickup"}
              </span>
            </div>
          </div>
          <div className="profile-actions">
            <ShareButton business={kitchen} showLabel />
            <SaveKitchenButton id={kitchen.id} />
          </div>
        </div>
        <div className={styles.details}>
          <div>
            {storefront.story && (
              <section className={styles.story}>
                <h2>Our story</h2>
                <p>{storefront.story}</p>
              </section>
            )}
            <section aria-labelledby="kitchen-menu">
              <h2 id="kitchen-menu">Menu</h2>
              {dishes.length ? (
                <div className={styles.dishes}>
                  {dishes.map((dish) => (
                    <FoodCard
                      key={dish.id}
                      food={dish}
                      business={kitchen}
                      showKitchen={false}
                    />
                  ))}
                </div>
              ) : (
                <p>This kitchen hasn’t listed any dishes yet.</p>
              )}
            </section>
          </div>
          <aside>
            <section className={styles.hours} aria-labelledby="kitchen-hours">
              <h2 id="kitchen-hours">
                <CalendarClock size={19} /> Opening hours
              </h2>
              <p>West Africa Time</p>
              <dl>
                {storefront.hours.map((hours) => (
                  <div key={hours.day}>
                    <dt>{hours.day}</dt>
                    <dd>{openingTimes(hours)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </aside>
        </div>
        <div id="pickup" className={styles.pickup}>
          <StorefrontOrderForm
            key={initialDishId || ""}
            storefront={storefront}
            initialDishId={initialDishId}
          />
        </div>
      </div>
    </>
  );
}
