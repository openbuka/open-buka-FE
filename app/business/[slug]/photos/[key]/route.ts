import { io } from "next/cache";
import { getPublishedStorefront } from "@/lib/vendor-identity";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string; key: string }> },
) {
  const { slug, key } = await params;
  await io();
  const store = getPublishedStorefront(slug);
  const photo =
    key === "cover"
      ? store?.coverPhoto
      : store?.menu.find((dish) => dish.id === key)?.photo;
  const prefix = "data:image/webp;base64,";
  if (!photo?.startsWith(prefix)) return new Response(null, { status: 404 });
  return new Response(Buffer.from(photo.slice(prefix.length), "base64"), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
