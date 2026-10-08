import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const currentSlide = '.kitchen-slide[aria-hidden="false"]:visible';

test("hero kitchens loop with arrows and keyboard, and Ravins Place opens its profile", async ({
  page,
}) => {
  await page.goto("/");
  const carousel = page.getByRole("region", { name: "Featured kitchens" });
  await expect(page.locator(currentSlide)).toContainText("Ravins Place");
  await carousel.getByRole("button", { name: "Next kitchen" }).click();
  await expect(page.locator(currentSlide)).toContainText("Mama T’s Kitchen");
  await carousel
    .getByRole("button", { name: "Next kitchen" })
    .press("ArrowLeft");
  await expect(page.locator(currentSlide)).toContainText("Ravins Place");
  await carousel.getByRole("button", { name: "Previous kitchen" }).click();
  await expect(page.locator(currentSlide)).toContainText("The Green Bowl");
  await carousel.getByRole("button", { name: "Next kitchen" }).click();
  await expect(page.locator(currentSlide)).toContainText("Ravins Place");
  await expect(carousel.locator(".kitchen-slide[inert]")).toHaveCount(3);
  await carousel.getByRole("link", { name: "Discover Ravins Place" }).click();
  await expect(page).toHaveURL(/\/business\/ravins-place$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Ravins Place",
  );
});

test("rotation advances, pauses on interaction and respects reduced motion", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Pause slide rotation" }),
  ).toBeVisible();
  await page.clock.runFor(7600);
  await expect(page.locator(currentSlide)).toContainText("Mama T’s Kitchen");
  await page.getByRole("button", { name: "Pause slide rotation" }).click();
  await page.mouse.move(1, 1);
  await page.clock.runFor(15000);
  await expect(page.locator(currentSlide)).toContainText("Mama T’s Kitchen");
  await page.getByRole("button", { name: "Start slide rotation" }).click();
  await page.mouse.move(1, 1);
  await page.clock.runFor(7600);
  await expect(page.locator(currentSlide)).toContainText("The Suya Yard");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.runFor(15000);
  await expect(page.locator(currentSlide)).toContainText("The Suya Yard");
  await expect(
    page.getByRole("button", { name: /slide rotation/ }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Next kitchen" }).click();
  await expect(page.locator(currentSlide)).toContainText("The Green Bowl");
});

test("touch swipe changes kitchens without breaking vertical page scrolling", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 1000 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto("/");
  const slide = page
    .getByRole("region", { name: "Featured kitchens" })
    .locator('[data-slot="carousel-content"]');
  await expect(
    page.getByRole("button", { name: "Next kitchen" }),
  ).toBeEnabled();
  const box = (await slide.boundingBox())!;
  const client = await context.newCDPSession(page);
  const y = box.y + box.height / 2;
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x + box.width * 0.85, y }],
  });
  for (let step = 1; step <= 8; step++) {
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: box.x + box.width * (0.85 - step * 0.09), y }],
    });
  }
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(page.locator(currentSlide)).toContainText("Mama T’s Kitchen");
  await page.getByRole("search").scrollIntoViewIfNeeded();
  await expect(page.getByRole("search")).toBeInViewport();
  await context.close();
});

test("Ravins Place is searchable, saveable and uses the shared restaurant layout without invented live details", async ({
  page,
}) => {
  await page.goto("/discover?q=ravins");
  const card = page.locator(".business-card:visible");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("Ravins Place");
  await expect(card).toContainText("₦2,000");
  await expect(card).toContainText("Sample menu price");
  await expect(
    card.getByRole("link", { name: "View menu", exact: true }),
  ).toBeVisible();
  await expect(card).not.toContainText(/Infinity|NaN/);
  await card
    .getByRole("button", { name: "Save Ravins Place", exact: true })
    .click();
  await page.goto("/saved");
  await page.reload();
  await page.getByRole("link", { name: "Ravins Place", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Saved", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /Add .* to bag/ })).toHaveCount(
    4,
  );
  await expect(page.locator(".profile-info")).not.toContainText(
    /Open now|Closed for now/,
  );
  await page.getByRole("tab", { name: "About", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Call restaurant" }),
  ).toHaveAttribute("href", "tel:+2348036069624");
  await expect(
    page.getByRole("link", { name: "Get directions" }),
  ).toHaveAttribute("href", /google.com\/maps/);
  await expect(page.locator(".rating")).toHaveCount(0);
  await page.getByRole("tab", { name: "Photos", exact: true }).click();
  await expect(page.locator(".gallery-grid:visible img")).toHaveCount(5);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations).toEqual([]);
});
