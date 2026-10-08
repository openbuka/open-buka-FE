import { readFile, writeFile, mkdir } from "node:fs/promises";
import sharp from "sharp";

// Keep every device icon derived from the supplied brand symbol.
const root = new URL("../", import.meta.url);
const source = await readFile(new URL("public/logo-head.svg", root), "utf8");
const paths = source
  .replace(/^[\s\S]*?<svg[^>]*>/, "")
  .replace(/<\/svg>\s*$/, "");
function artwork(inset, rounded = false) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100"><rect width="100" height="100"${rounded ? ' rx="18"' : ""} fill="#f8f5ee"/><svg x="${inset}" y="${inset}" width="${100 - inset * 2}" height="${100 - inset * 2}" viewBox="0 0 20 20" fill="none">${paths}</svg></svg>\n`;
}
async function png(path, size, inset = 10) {
  await sharp(Buffer.from(artwork(inset)))
    .resize(size, size)
    .png()
    .toFile(new URL(path, root).pathname);
}

await mkdir(new URL("public/icons/", root), { recursive: true });
await writeFile(new URL("app/icon.svg", root), artwork(6, true));
await png("app/apple-icon.png", 180);
await png("public/icons/icon-192.png", 192);
await png("public/icons/icon-512.png", 512);
// The whole symbol stays inside the central safe zone when Android masks it.
await png("public/icons/icon-maskable-512.png", 512, 20);

// ICO directory with embedded PNGs for small browser/desktop icon sizes.
const sizes = [16, 32, 48];
const images = await Promise.all(
  sizes.map((size) =>
    sharp(Buffer.from(artwork(6, true)))
      .resize(size, size)
      .png()
      .toBuffer(),
  ),
);
const directory = Buffer.alloc(6 + 16 * sizes.length);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(sizes.length, 4);
let offset = directory.length;
images.forEach((image, index) => {
  const entry = 6 + index * 16;
  directory[entry] = sizes[index];
  directory[entry + 1] = sizes[index];
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(image.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += image.length;
});
await writeFile(
  new URL("app/favicon.ico", root),
  Buffer.concat([directory, ...images]),
);
console.log(
  "Generated browser, Apple, Android and maskable icons from public/logo-head.svg.",
);
