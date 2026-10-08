import { test, expect } from "@playwright/test";

declare global {
  interface Window {
    scrollReveals: Element[];
  }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.scrollReveals = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if (this.hasAttribute("data-reveal")) window.scrollReveals.push(this);
      return animate.call(this, frames, options);
    };
  });
});

test("scroll reveals play once, keep layout stable and leave native scrolling available", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => window.scrollReveals.length)).toBe(0);
  const height = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );
  const card = page.locator(".trending-section .business-card:visible").first();
  await card.evaluate((element) =>
    element.scrollIntoView({ behavior: "instant", block: "center" }),
  );
  await expect
    .poll(() =>
      card.evaluate(
        (element) =>
          window.scrollReveals.filter((target) => target === element).length,
      ),
    )
    .toBe(1);
  await card.evaluate(async (element) => {
    await Promise.all(
      element
        .getAnimations()
        .map((animation) => animation.finished.catch(() => {})),
    );
  });
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
    height,
  );
  expect(
    await card.evaluate((element) => getComputedStyle(element).opacity),
  ).toBe("1");
  const before = await page.evaluate(() => scrollY);
  await page.mouse.move(5, 400);
  await page.mouse.wheel(0, 700);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before);
  await card.evaluate((element) =>
    element.scrollIntoView({ behavior: "instant", block: "center" }),
  );
  expect(
    await card.evaluate(
      (element) =>
        window.scrollReveals.filter((target) => target === element).length,
    ),
  ).toBe(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBe(0);
});

test("keyboard focus settles moving cards and reduced motion stops and disables reveals", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const card = page.locator(".trending-section .business-card:visible").first();
  await card.evaluate((element) =>
    element.scrollIntoView({ behavior: "instant", block: "center" }),
  );
  await expect
    .poll(() =>
      card.evaluate((element) => window.scrollReveals.includes(element)),
    )
    .toBe(true);
  const link = card.getByRole("heading").getByRole("link");
  await link.focus();
  await expect(link).toBeFocused();
  expect(await card.evaluate((element) => element.getAnimations().length)).toBe(
    0,
  );
  expect(
    await card.evaluate((element) => getComputedStyle(element).opacity),
  ).toBe("1");
  const panel = page.locator(".app-download-panel:visible");
  await panel.evaluate((element) =>
    element.scrollIntoView({ behavior: "instant", block: "center" }),
  );
  await expect
    .poll(() =>
      panel.evaluate((element) => window.scrollReveals.includes(element)),
    )
    .toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          [...document.querySelectorAll("[data-reveal]")].flatMap((element) =>
            element.getAnimations(),
          ).length,
      ),
    )
    .toBe(0);
  await page.reload();
  await page.waitForLoadState("networkidle");
  await page
    .locator(".stories-grid:visible")
    .evaluate((element) => element.scrollIntoView({ behavior: "instant" }));
  expect(await page.evaluate(() => window.scrollReveals.length)).toBe(0);
  expect(
    await page
      .locator(".story-card:visible")
      .first()
      .evaluate((element) => getComputedStyle(element).opacity),
  ).toBe("1");
});

test("homepage content stays visible when the animation API is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, "animate", { value: undefined });
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Worth a visit." }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "From our neighbourhoods." }),
  ).toBeVisible();
  const hidden = await page.locator("[data-reveal]").evaluateAll(
    (elements) =>
      elements.filter((element) => {
        const style = getComputedStyle(element);
        return style.opacity === "0" || style.visibility === "hidden";
      }).length,
  );
  expect(hidden).toBe(0);
});
