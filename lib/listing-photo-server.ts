import "server-only";
import sharp from "sharp";
import { maxListingPhotoChars } from "./listing-photo";

type PhotoResult =
  { ok: true; photo: string | null | undefined } | { ok: false; error: string };

export async function readListingPhoto(
  data: FormData,
  name: string,
): Promise<PhotoResult> {
  const value = data.get(name);
  if (value === null) return { ok: true, photo: undefined };
  if (value === "") return { ok: true, photo: null };
  const prefix = "data:image/jpeg;base64,";
  if (
    typeof value !== "string" ||
    value.length > maxListingPhotoChars ||
    !value.startsWith(prefix)
  )
    return { ok: false, error: "Choose a JPG, PNG or WebP photo up to 5 MB." };

  try {
    const bytes = Buffer.from(value.slice(prefix.length), "base64");
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff)
      return { ok: false, error: "Choose a valid photo." };
    const webp = await sharp(bytes, {
      limitInputPixels: 1024 * 1024,
      failOn: "error",
    })
      .rotate()
      .resize({
        width: 960,
        height: 960,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 80 })
      .toBuffer();
    return {
      ok: true,
      photo: "data:image/webp;base64," + webp.toString("base64"),
    };
  } catch {
    return {
      ok: false,
      error: "This photo could not be read. Choose another image.",
    };
  }
}
