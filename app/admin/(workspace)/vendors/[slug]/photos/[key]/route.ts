import { getAdminVendorPhoto } from "@/lib/admin-vendors";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string; key: string }> },
) {
  const { slug, key } = await params;
  const bytes = await getAdminVendorPhoto(slug, key);
  return new Response(bytes, {
    status: bytes ? 200 : 404,
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
