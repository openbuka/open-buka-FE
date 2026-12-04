export const listingPhotoTypes = ["image/jpeg", "image/png", "image/webp"];
export const maxListingPhotoChars = 640 * 1024;

/** Make a small, orientation-correct preview that fits in the menu or storefront form. */
export async function prepareListingPhoto(file: File): Promise<string> {
  if (!listingPhotoTypes.includes(file.type))
    throw new Error("Choose a JPG, PNG or WebP image.");
  if (file.size > 5 * 1024 * 1024)
    throw new Error("Choose a photo up to 5 MB.");

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => {
      throw new Error("This photo could not be opened. Choose another image.");
    });
    const scale = Math.min(
      1,
      1024 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare this photo.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    let jpeg = canvas.toDataURL("image/jpeg", 0.83);
    if (jpeg.length > maxListingPhotoChars)
      jpeg = canvas.toDataURL("image/jpeg", 0.62);
    if (
      !jpeg.startsWith("data:image/jpeg;base64,") ||
      jpeg.length > maxListingPhotoChars
    )
      throw new Error("Choose a smaller photo and try again.");
    return jpeg;
  } finally {
    URL.revokeObjectURL(url);
  }
}
