import { Suspense } from "react";
import { notFound } from "next/navigation";
import Loading from "@/app/loading";
import { businesses, imagePath } from "@/data/catalog";
import { BusinessProfile } from "@/components/businesses/business-profile";
import { pageMetadata } from "@/lib/metadata";
export const generateStaticParams = () =>
  businesses.map((b) => ({ slug: b.slug }));
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const b = businesses.find((b) => b.slug === slug);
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
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <KitchenPage params={params} />
    </Suspense>
  );
}

async function KitchenPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const business = businesses.find((b) => b.slug === slug);
  if (!business) notFound();
  return <BusinessProfile business={business} />;
}
