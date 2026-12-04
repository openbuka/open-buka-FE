import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Compass, Star, Utensils } from "lucide-react";
import { imagePath } from "@/data/catalog";
import type { ReactNode } from "react";
export function Photo({
  name,
  alt,
  className = "",
  sizes = "(max-width: 650px) 100vw, 50vw",
  priority = false,
}: {
  name: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (!name)
    return (
      <div
        className={`photo grid place-items-center bg-stone-100 text-stone-400 ${className}`}
        aria-hidden="true"
      >
        <Utensils size={28} strokeWidth={1.3} />
      </div>
    );
  const uploaded = name.startsWith("/business/");
  return (
    <div className={`photo ${className}`}>
      <Image
        src={uploaded ? name : imagePath(name)}
        alt={alt}
        fill
        sizes={sizes}
        preload={priority}
        unoptimized={uploaded}
        style={{ objectFit: "cover" }}
      />
    </div>
  );
}
export function SectionHeading({
  title,
  description,
  href,
  link = "Explore all",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  link?: string;
}) {
  return (
    <div className="section-heading" data-reveal>
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {href && (
        <Link href={href} className="text-link">
          {link}
          <ArrowUpRight size={18} />
        </Link>
      )}
    </div>
  );
}
export function PageHeading({
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <h1>{title}</h1>
      <p className="lead">{description}</p>
      {children}
    </div>
  );
}
export function Rating({ value, count }: { value?: number; count?: number }) {
  if (value === undefined) return null;
  return (
    <span className="rating">
      <Star size={14} fill="currentColor" />
      <strong>{value.toFixed(1)}</strong>
      {count !== undefined && <span>({count})</span>}
    </span>
  );
}
export function EmptyState({
  title,
  description,
  children,
  headingLevel = 2,
}: {
  title: string;
  description: string;
  children?: ReactNode;
  headingLevel?: 1 | 2;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <div className="empty-state">
      <Compass size={36} strokeWidth={1.3} />
      <Heading>{title}</Heading>
      <p>{description}</p>
      {children}
    </div>
  );
}
