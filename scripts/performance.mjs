import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
const browser = await chromium.launch();
const results = [];
for (const route of [
  "/",
  "/discover",
  "/business/mama-ts-kitchen",
  "/business/join",
]) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 100,
    downloadThroughput: 1250000,
    uploadThroughput: 625000,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(() => {
    window.__reviewMetrics = { lcp: 0, cls: 0, longTasks: 0 };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        window.__reviewMetrics.lcp = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        if (!entry.hadRecentInput) window.__reviewMetrics.cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((list) => {
      window.__reviewMetrics.longTasks += list.getEntries().length;
    }).observe({ type: "longtask", buffered: true });
  });
  await page.goto((process.env.REVIEW_URL || "http://localhost:3001") + route);
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.waitForLoadState("networkidle");
  // Allow buffered paint/layout observers to report after the initial network work.
  await page.waitForTimeout(1000);
  results.push(
    await page.evaluate(
      ({ route, errors }) => {
        const resources = performance.getEntriesByType("resource");
        const kb = (entries) =>
          Math.round(
            entries.reduce((sum, e) => sum + e.encodedBodySize, 0) / 1024,
          );
        return {
          route,
          ...window.__reviewMetrics,
          fcp: performance.getEntriesByName("first-contentful-paint")[0]
            ?.startTime,
          resourceKB: kb(resources),
          fontKB: kb(resources.filter((r) => /woff|ttf/.test(r.name))),
          imageKB: kb(
            resources.filter(
              (r) =>
                r.initiatorType === "img" || r.name.includes("/_next/image"),
            ),
          ),
          jsKB: kb(resources.filter((r) => r.name.includes(".js"))),
          errors,
        };
      },
      { route, errors },
    ),
  );
  await page.close();
}
await fs.mkdir("/tmp/openbuka-review", { recursive: true });
await fs.writeFile(
  "/tmp/openbuka-review/performance.json",
  JSON.stringify(
    {
      conditions:
        "Chromium, 390 × 844, cold browser cache, 4× CPU slowdown, 10Mbps download, 100ms latency; local production server",
      results,
    },
    null,
    2,
  ),
);
console.log(JSON.stringify(results, null, 2));
await browser.close();
