import Link from "next/link";
import Image from "next/image";
import { BadgeCheck } from "lucide-react";
import { Photo, Rating } from "@/components/ui/common";
import type { Business } from "@/types";
// Adapted from the supplied Figma Vendor Card (31:7). The thumbnail slot accepts photography.
export function CompactVendor({ business: b }: { business: Business }) {
  return (
    <Link href={`/business/${b.slug}`} className="compact-vendor">
      <Photo name={b.image} alt="" sizes="76px" />
      <div>
        <h3>
          {b.name}
          {b.verified && <BadgeCheck className="verified" size={15} />}
        </h3>
        <p>{b.categories.slice(0, 2).join(" · ").toUpperCase()}</p>
        <div className="compact-vendor-meta">
          <Rating value={b.rating} count={b.reviewCount} />
          <Image src="/images/figma-meta-dot.svg" alt="" width={3} height={3} />
          <span>
            {b.deliveryTime?.toUpperCase() || `${b.location}, ${b.city}`}
          </span>
        </div>
      </div>
    </Link>
  );
}
