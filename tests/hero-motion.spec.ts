import { test, expect, type Page } from "@playwright/test";

declare global {
  interface Window {
    heroEntrances: Animation[];
    holdHeroEntrance?: boolean;
  }
}

async function observeEntrances(page: Page) {
  await page.addInitScript(() => {
    window.heroEntrances = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options);
      if (this.hasAttribute("data-hero-enter")) {
        window.heroEntrances.push(animation);
        // Hold the entrance so keyboard interruption can be tested reliably.
        if (window.holdHeroEntrance) animation.pause();
      }
      return animation;
    };
  });
}

async function moveOverScene(page: Page, pointerType = "mouse") {
  const scene = page.locator(".hero-scene:visible");
  const box = (await scene.boundingBox())!;
  await scene.dispatchEvent("pointermove", {
    pointerType,
    clientX: box.x + box.width * 0.8,
    clientY: box.y + box.height * 0.25,
  });
}

async function sceneTilt(page: Page) {
  return page
    .locator(".hero-scene:visible")
    .evaluate((element) =>
      ["--hero-tilt-x", "--hero-tilt-y"].map((property) =>
        (element as HTMLElement).style.getPropertyValue(property),
      ),
    );
}

test("hero entrance enhances the page without hydration errors and settles for keyboard focus", async ({
  page,
}) => {
  const hydrationErrors: string[] = [];
  page.on("console", (message) => {
    if (/hydrat|didn't match/i.test(message.text()))
      hydrationErrors.push(message.text());
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await observeEntrances(page);
  await page.addInitScript(() => {
    window.holdHeroEntrance = true;
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const count = await page.locator("[data-hero-enter]:visible").count();
  expect(count).toBeGreaterThan(0);
  await expect
    .poll(() => page.evaluate(() => window.heroEntrances.length))
    .toBeGreaterThanOrEqual(count);
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.heroEntrances.some(
          (animation) => animation.playState === "paused",
        ),
      ),
    )
    .toBe(true);

  const actions = page.locator(".hero-action-buttons:visible a");
  await actions.first().focus();
  await page.keyboard.press("Tab");
  await expect(actions.nth(1)).toBeFocused();
  await expect
    .poll(() =>
      page
        .locator("[data-hero-enter]:visible")
        .evaluateAll(
          (elements) =>
            elements.flatMap((element) => element.getAnimations()).length,
        ),
    )
    .toBe(0);
  expect(
    await page
      .locator("[data-hero-enter]:visible")
      .evaluateAll((elements) =>
        elements.every((element) => getComputedStyle(element).opacity === "1"),
      ),
  ).toBe(true);
  expect(hydrationErrors).toEqual([]);
});

test("hero content and navigation work without the browser animation API", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, "animate", { value: undefined });
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".hero-scene:visible")).toBeVisible();
  expect(
    await page.locator("[data-hero-enter]:visible").evaluateAll(
      (elements) =>
        elements.length > 0 &&
        elements.every((element) => {
          const style = getComputedStyle(element);
          return style.opacity === "1" && style.visibility === "visible";
        }),
    ),
  ).toBe(true);
  await page
    .locator(".hero-action-buttons:visible")
    .getByRole("link", { name: "Explore food", exact: true })
    .click();
  await expect(page).toHaveURL(/\/food\?city=Abuja/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});

test("reduced motion stops active tilt and disables hero motion on reload", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await observeEntrances(page);
  await page.goto("/");
  await expect
    .poll(() => page.evaluate(() => window.heroEntrances.length))
    .toBeGreaterThan(0);
  await moveOverScene(page, "touch");
  expect(await sceneTilt(page)).toEqual(["", ""]);
  await moveOverScene(page);
  await expect.poll(() => sceneTilt(page)).not.toEqual(["", ""]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => sceneTilt(page)).toEqual(["", ""]);

  await page.reload();
  // Enabled carousel controls confirm hydration has completed.
  await expect(
    page.getByRole("button", { name: "Next kitchen" }),
  ).toBeEnabled();
  await moveOverScene(page);
  expect(await sceneTilt(page)).toEqual(["", ""]);
  expect(await page.evaluate(() => window.heroEntrances.length)).toBe(0);
  await expect(page.locator(".kitchen-slider-image:visible")).toHaveCSS(
    "transform",
    "none",
  );
});

test("coarse-pointer devices retain a static hero depth treatment", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "no-preference",
  });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "Next kitchen" }),
    ).toBeEnabled();
    expect(
      await page.evaluate(() => matchMedia("(pointer: coarse)").matches),
    ).toBe(true);
    await moveOverScene(page, "touch");
    await moveOverScene(page);
    // A rendering frame lets any incorrectly scheduled pointer handler run.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );
    expect(await sceneTilt(page)).toEqual(["", ""]);
    await expect(page.locator(".kitchen-slider-image:visible")).toHaveCSS(
      "transform",
      "none",
    );
  } finally {
    await context.close();
  }
});
