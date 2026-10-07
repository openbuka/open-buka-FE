import { chromium } from "@playwright/test";
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
for (const [name, width, height, route] of [
  ["home-desktop", 1440, 1050, "/"],
  ["home-mobile", 390, 844, "/"],
  ["discovery-desktop", 1440, 1000, "/discover"],
  ["profile-mobile", 390, 844, "/business/mama-ts-kitchen"],
]) {
  await page.setViewportSize({ width, height });
  await page.goto("http://localhost:3000" + route);
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.getByRole("link", { name: "OpenBuka home" }).first().waitFor();
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (const img of document.images) img.loading = "eager";
    await Promise.all(
      [...document.images].map((i) => i.decode().catch(() => {})),
    );
  });
  await page.screenshot({
    path: "/tmp/openbuka-" + name + ".png",
    fullPage: true,
  });
}
console.log({ errors });
await browser.close();
