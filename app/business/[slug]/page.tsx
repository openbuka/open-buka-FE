import { Suspense } from "react";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import Loading from "@/app/loading";
import { businesses, imagePath } from "@/data/catalog";
import { BusinessProfile } from "@/components/businesses/business-profile";
import { pageMetadata } from "@/lib/metadata";
import { getPublishedStorefront } from "@/lib/vendor-identity";
import { storefrontWithImageUrls } from "@/lib/public-catalog";
import { PublicKitchenPage } from "@/components/businesses/public-storefront";
export const generateStaticParams = () =>
  businesses.map((b) => ({ slug: b.slug }));
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const b = businesses.find((b) => b.slug === slug);
  if (slug.startsWith("kitchen-")) {
    await io();
    const store = getPublishedStorefront(slug);
    if (store)
      return pageMetadata(
        store.businessName,
        store.story,
        `/business/${slug}`,
        store.coverPhoto ? `/business/${slug}/photos/cover` : undefined,
      );
  }
  return b
    ? pageMetadata(
        b.name,
        b.description,
        `/business/${b.slug}`,
        imagePath(b.image),
      )
    : { title: "Kitchen not found" };
}
export default function Page({
  params,
  searchParams,
}: PageProps<"/business/[slug]">) {
  return (
    <Suspense fallback={<Loading />}>
      <KitchenPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function KitchenPage({
  params,
  searchParams,
}: PageProps<"/business/[slug]">) {
  const { slug } = await params;
  const business = businesses.find((b) => b.slug === slug);
  if (business) return <BusinessProfile business={business} />;
  if (!slug.startsWith("kitchen-")) notFound();
  await io();
  const store = getPublishedStorefront(slug);
  if (!store) notFound();
  const { dish } = await searchParams;
  return (
    <PublicKitchenPage
      storefront={storefrontWithImageUrls(store)}
      initialDishId={typeof dish === "string" ? dish : undefined}
    />
  );
}
