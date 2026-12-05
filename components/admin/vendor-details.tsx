import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Clock3,
  Store,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";
import { StatusPill, WorkspaceCard } from "@/components/workspace/records";
import { naira } from "@/data/catalog";
import { applicationStatusLabels } from "@/lib/admin-application-types";
import type { AdminVendorDetails } from "@/lib/admin-vendors";
import { VENDOR_TYPES } from "@/lib/vendor-auth-types";
import type { StorefrontHours } from "@/lib/vendor-storefront";
import styles from "./vendor-details.module.css";

const submissionDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "Africa/Lagos",
});

function hoursLabel(hours: StorefrontHours) {
  if (hours.closed) return "Closed";
  if (hours.open === hours.close) return "Open 24 hours";
  return (
    hours.open +
    " – " +
    hours.close +
    (hours.close < hours.open ? " (next day)" : "")
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children || "Not recorded"}</dd>
    </div>
  );
}

export function VendorDetails({ vendor }: { vendor: AdminVendorDetails }) {
  const slug = encodeURIComponent(vendor.slug);
  const photoPath = "/admin/vendors/" + slug + "/photos/";
  const submittedAt = vendor.submittedAt ? Date.parse(vendor.submittedAt) : NaN;
  return (
    <div className={styles.details}>
      <WorkspaceCard className={styles.hero}>
        <div className={styles.thumb}>
          {vendor.hasCover ? (
            <Image
              src={photoPath + "cover"}
              alt={vendor.businessName + " cover photo"}
              width={106}
              height={106}
              unoptimized
            />
          ) : (
            <Store size={36} strokeWidth={1.6} aria-hidden="true" />
          )}
        </div>
        <div className={styles.identity}>
          <div className={styles.badges}>
            <StatusPill tone={vendor.published ? "success" : "neutral"}>
              {vendor.published ? "Published" : "Draft"}
            </StatusPill>
            {vendor.verified && (
              <span className={styles.verified}>
                <BadgeCheck size={16} aria-hidden="true" /> Verified
              </span>
            )}
          </div>
          <h2>{vendor.businessName}</h2>
          <p>
            {[vendor.outletName, vendor.neighbourhood, vendor.city]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {vendor.published && (
          <Link
            className="ob-action ob-action--secondary"
            href={"/business/" + slug}
          >
            View storefront <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        )}
      </WorkspaceCard>

      <div className={styles.columns}>
        <WorkspaceCard className={styles.panel}>
          <div className={styles.sectionHead}>
            <h3>
              <UserRound aria-hidden="true" size={19} /> Vendor account
            </h3>
            {vendor.accountId && (
              <Link
                href={
                  "/admin/users/vendor/" + encodeURIComponent(vendor.accountId)
                }
              >
                Manage account <ArrowRight aria-hidden="true" size={14} />
              </Link>
            )}
          </div>
          <dl className={styles.facts}>
            <Detail label="Contact name">{vendor.contactName}</Detail>
            <Detail label="Workspace role">{vendor.role}</Detail>
            <Detail label="Email address">{vendor.email}</Detail>
            <Detail label="Phone number">{vendor.phone}</Detail>
          </dl>
        </WorkspaceCard>
        <WorkspaceCard className={styles.panel}>
          <div className={styles.sectionHead}>
            <h3>
              <Store aria-hidden="true" size={19} /> Store details
            </h3>
            <Link href={"/admin/applications?application=" + slug}>
              View application <ArrowRight aria-hidden="true" size={14} />
            </Link>
          </div>
          <dl className={styles.facts}>
            <Detail label="Business type">
              {vendor.vendorType && VENDOR_TYPES[vendor.vendorType]}
            </Detail>
            <Detail label="Pickup address">{vendor.pickupAddress}</Detail>
            <Detail label="Application">
              {applicationStatusLabels[vendor.status]}
            </Detail>
            <Detail label="Submitted on">
              {Number.isFinite(submittedAt) &&
                submissionDate.format(submittedAt)}
            </Detail>
            <Detail label="Order intake">
              {vendor.accepting === null
                ? ""
                : vendor.accepting
                  ? "Accepting orders"
                  : "Paused"}
            </Detail>
            <Detail label="Verification">
              {vendor.verified === null
                ? ""
                : vendor.verified
                  ? "Verified"
                  : "Unverified"}
            </Detail>
          </dl>
          <div className={styles.story}>
            <h4>Store story</h4>
            <p>{vendor.story || "No story added yet."}</p>
          </div>
        </WorkspaceCard>
      </div>

      <div className={styles.menuColumns}>
        <WorkspaceCard className={styles.panel}>
          <div className={styles.sectionHead}>
            <h3>
              <BookOpen size={19} aria-hidden="true" /> Store menu
            </h3>
            <span className={styles.count}>
              {vendor.menu.length}{" "}
              {vendor.menu.length === 1 ? "dish" : "dishes"}
            </span>
          </div>
          {vendor.menu.length ? (
            <ul className={styles.menu}>
              {vendor.menu.map((dish) => (
                <li key={dish.id}>
                  {dish.hasPhoto && (
                    <Image
                      width={48}
                      height={48}
                      unoptimized
                      src={photoPath + encodeURIComponent(dish.id)}
                      alt=""
                    />
                  )}
                  <div className={styles.dish}>
                    <strong>{dish.name}</strong>
                    {dish.category && <small>{dish.category}</small>}
                    {dish.description && <p>{dish.description}</p>}
                  </div>
                  <div className={styles.price}>
                    <strong>
                      {dish.price === null
                        ? "Price pending"
                        : naira(dish.price)}
                    </strong>
                    <StatusPill
                      tone={
                        dish.availability === "Available"
                          ? "success"
                          : "neutral"
                      }
                    >
                      {dish.availability}
                    </StatusPill>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.empty}>No dishes added yet.</p>
          )}
        </WorkspaceCard>
        <WorkspaceCard className={styles.panel}>
          <div className={styles.sectionHead}>
            <h3>
              <Clock3 aria-hidden="true" size={19} /> Opening hours
            </h3>
            <span className={styles.count}>
              <abbr title="West Africa Time">WAT</abbr>
            </span>
          </div>
          {vendor.hours.length ? (
            <dl className={styles.hours}>
              {vendor.hours.map((day) => (
                <div key={day.day}>
                  <dt>{day.day}</dt>
                  <dd>{hoursLabel(day)}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className={styles.empty}>
              Opening hours haven’t been added yet.
            </p>
          )}
        </WorkspaceCard>
      </div>
    </div>
  );
}
