import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const catalog = await fs.readFile("data/catalog.ts", "utf8");
const businessSlugs = [
  ...catalog.split("export const foods")[0].matchAll(/slug: "([^"]+)"/g),
].map((m) => m[1]);
const storySlugs = [
  ...catalog.split("export const stories")[1].matchAll(/slug: "([^"]+)"/g),
].map((m) => m[1]);
const files = await fs.readdir("app", { recursive: true });
const routes = [
  "/",
  ...files
    .filter((f) => f.endsWith("/page.tsx") && !f.includes("["))
    .map((f) => "/" + path.dirname(f)),
  ...businessSlugs.map((s) => "/business/" + s),
  ...storySlugs.map((s) => "/stories/" + s),
  "/this-page-does-not-exist",
];
const stage = process.argv[2] || "review";
const out = `/tmp/openbuka-review/${stage}`;
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch();
const report = [];
for (const width of [390, 1440]) {
  const page = await browser.newPage({ viewport: { width, height: 1000 } });
  for (const [index, route] of routes.entries()) {
    const errors = [];
    const onError = (e) => errors.push(e.message);
    const onConsole = (message) => {
      if (message.type() === "error" && !message.text().includes("404"))
        errors.push(message.text());
    };
    page.on("pageerror", onError);
    page.on("console", onConsole);
    await page.goto(
      (process.env.REVIEW_URL || "http://localhost:3000") + route,
    );
    await page.getByRole("heading", { level: 1 }).waitFor();
    await page.waitForLoadState("networkidle");
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (const img of document.images) img.loading = "eager";
      await Promise.all(
        [...document.images].map((i) => i.decode().catch(() => {})),
      );
    });
    const file = `${out}/${width}-${String(index).padStart(2, "0")}.png`;
    await page.screenshot({ path: file, fullPage: true });
    const issues = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth,
      brokenImages: [...document.images]
        .filter((i) => i.getBoundingClientRect().width && !i.naturalWidth)
        .map((i) => i.alt),
      smallText: [...document.querySelectorAll("a,button,label,p,span")].filter(
        (e) =>
          e.getBoundingClientRect().width &&
          +getComputedStyle(e).fontSize.replace("px", "") < 11,
      ).length,
    }));
    report.push({ route, width, file, ...issues, errors });
    page.off("pageerror", onError);
    page.off("console", onConsole);
  }
  await page.close();
  // Contact sheets show the opening viewport of every route, with readable route labels.
  const thumbWidth = width === 390 ? 234 : 432;
  const thumbHeight = width === 390 ? 600 : 300;
  const columns = width === 390 ? 6 : 4;
  for (let start = 0; start < routes.length; start += columns * 3) {
    const entries = report
      .filter((r) => r.width === width)
      .slice(start, start + columns * 3);
    const cells = [];
    for (const [i, entry] of entries.entries()) {
      const top = Math.floor(i / columns) * (thumbHeight + 32);
      const left = (i % columns) * thumbWidth;
      const thumb = await sharp(entry.file)
        .extract({ left: 0, top: 0, width, height: 1000 })
        .resize(thumbWidth, thumbHeight)
        .toBuffer();
      cells.push({ input: thumb, top: top + 32, left });
      cells.push({
        input: Buffer.from(
          `<svg width="${thumbWidth}" height="32"><rect width="100%" height="100%" fill="#fff"/><text x="8" y="21" font-family="sans-serif" font-size="11">${entry.route}</text></svg>`,
        ),
        top,
        left,
      });
    }
    await sharp({
      create: {
        width: columns * thumbWidth,
        height: Math.ceil(entries.length / columns) * (thumbHeight + 32),
        channels: 3,
        background: "#ccc",
      },
    })
      .composite(cells)
      .png()
      .toFile(`${out}/sheet-${width}-${start}.png`);
  }
}
await fs.writeFile(`${out}/report.json`, JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      routes: routes.length,
      screenshots: report.length,
      issues: report.filter(
        (r) => r.overflow || r.errors.length || r.brokenImages.length,
      ),
      smallText: report
        .filter((r) => r.smallText)
        .map((r) => ({ route: r.route, width: r.width, count: r.smallText })),
    },
    null,
    2,
  ),
);
await browser.close();
