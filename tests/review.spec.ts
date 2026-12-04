import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { businesses, stories } from "../data/catalog";

const routes = [
  "/",
  "/about",
  "/business",
  "/business/join",
  "/careers",
  "/chefs",
  "/contact",
  "/cookies",
  "/credits",
  "/discover",
  "/food",
  "/help",
  "/hidden-gems",
  "/picks",
  "/privacy",
  "/restaurants",
  "/saved",
  "/sign-in",
  "/stories",
  "/surprise-me",
  "/terms",
  ...businesses.map((b) => `/business/${b.slug}`),
  ...stories.map((s) => `/stories/${s.slug}`),
  "/this-page-does-not-exist",
];
const widths = [320, 375, 390, 414, 768, 1024, 1280, 1440, 1920];
for (const width of widths) {
  test(`all ${routes.length} routes fit at ${width}px without clipped headings or controls`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      await page.getByRole("heading", { level: 1 }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      const layout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        clipped: [...document.querySelectorAll<HTMLElement>("h1,h2,h3,button")]
          .filter((e) => {
            const rect = e.getBoundingClientRect();
            return (
              rect.width > 0 &&
              e.clientWidth > 0 &&
              e.scrollWidth > e.clientWidth + 2
            );
          })
          .map((e) => e.textContent?.trim()),
      }));
      expect(layout, `${width}px ${route}`).toEqual({
        overflow: 0,
        clipped: [],
      });
    }
    expect(errors).toEqual([]);
  });
}
for (const width of [320, 1440]) {
  test(`all routes meet automated WCAG checks at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      await page.getByRole("heading", { level: 1 }).waitFor();
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
        route,
      ).toEqual([]);
    }
  });
}
test("search tolerates punctuation, preserves filters and sorting through reload and return navigation", async ({
  page,
}) => {
  await page.goto("/discover");
  const input = page.getByRole("searchbox", {
    name: "Search food, restaurants, chefs or locations",
  });
  await input.pressSequentially("Mama T's");
  await expect(page.locator(".business-card:visible")).toHaveCount(1);
  await expect(input).toBeFocused();
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Open now").check();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Show 1 place", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Sort results" })
    .selectOption("price");
  await page.reload();
  await expect(input).toHaveValue("Mama T's");
  await expect(
    page.getByRole("combobox", { name: "Sort results" }),
  ).toHaveValue("price");
  await page
    .getByRole("heading", { name: "Mama T’s Kitchen" })
    .getByRole("link")
    .click();
  await expect(page).toHaveURL(/\/business\/mama-ts-kitchen$/);
  await page.goBack();
  await expect(input).toHaveValue("Mama T's");
  await expect(page.locator(".business-card:visible")).toHaveCount(1);
});
test("saved-place empty search resets in place and malformed storage is recovered", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "openbuka-v1",
      JSON.stringify({
        saved: ["mama-t", "unknown", "mama-t"],
        cart: [
          null,
          { foodId: "missing", quantity: 2 },
          { foodId: "mama-t-0", quantity: 2 },
          { foodId: "mama-t-0", quantity: 1 },
        ],
        city: "Abuja",
      }),
    ),
  );
  await page.goto("/saved");
  await expect(page.locator(".business-card:visible")).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: "Open bag, 3 items" }),
  ).toBeVisible();
  await page
    .getByRole("searchbox", {
      name: "Search food, restaurants, chefs or locations",
    })
    .fill("nothinghere");
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(page).toHaveURL(/\/saved$/);
  await expect(page.locator(".business-card:visible")).toHaveCount(1);
});

test("the sort label stays on one line beside its selector", async ({
  page,
}) => {
  await page.goto("/saved");
  const sort = page.getByRole("combobox", { name: "Sort results" });
  await expect(sort).toBeVisible();
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const layout = await sort.evaluate((select: HTMLSelectElement) => {
      const label = select.labels![0];
      const range = document.createRange();
      range.selectNodeContents(label.firstChild!);
      const lines = range.getClientRects();
      const text = range.getBoundingClientRect();
      const control = select.getBoundingClientRect();
      return {
        label: range.toString().trim(),
        lines: lines.length,
        beside:
          text.right <= control.left &&
          text.top < control.bottom &&
          text.bottom > control.top,
        fitsViewport: text.left >= 0 && control.right <= window.innerWidth,
      };
    });
    expect(layout, `Sort control at ${width}px`).toEqual({
      label: "Sort by",
      lines: 1,
      beside: true,
      fitsViewport: true,
    });
  }
});
test("Enter advances onboarding, focuses next step and honours business type", async ({
  page,
}) => {
  await page.goto("/business/join?type=bakery");
  await expect(page.getByLabel("What kind of business?")).toHaveValue("Bakery");
  await page.getByLabel("Business name").fill("Bakehouse");
  await page.getByLabel("Neighbourhood", { exact: true }).fill("Wuse");
  await page
    .getByLabel("What makes your food special?")
    .fill("Freshly baked bread, every morning.");
  await page.getByLabel("Business name").press("Enter");
  await expect(page.getByLabel("Your name", { exact: true })).toBeFocused();
  await expect(
    page.getByRole("button", { name: "Create my application preview" }),
  ).toBeVisible();
  await expect(page.locator(".form-success")).toHaveCount(0);
});
test("cart maintains item order and prevents impossible cross-city checkout", async ({
  page,
}) => {
  await page.goto("/business/mama-ts-kitchen");
  await page
    .getByRole("button", { name: "Add Smoky party jollof to bag", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Add Peppered chicken to bag", exact: true })
    .click();
  await page.getByRole("button", { name: "Open bag, 2 items" }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("button", { name: "Increase Smoky party jollof" })
    .click();
  await expect(dialog.locator(".cart-item h3")).toHaveText([
    "Smoky party jollof",
    "Peppered chicken",
  ]);
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await page.goto("/business/ofada-and-co");
  await page
    .getByRole("button", { name: /Add .+ to bag/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Open bag, 4 items" }).click();
  await expect(dialog.getByRole("alert")).toContainText("different cities");
  await expect(
    dialog.getByRole("button", { name: "Review demo order" }),
  ).toBeDisabled();
});
test("recommendation and homepage collections follow state selection", async ({
  page,
}) => {
  await page.goto("/surprise-me");
  await page.getByRole("button", { name: "Surprise me", exact: true }).click();
  await expect(page.locator(".recommendation")).toBeVisible();
  await page
    .getByRole("combobox", { name: "Your state", exact: true })
    .selectOption("Lagos");
  await expect(page.locator(".recommendation")).toHaveCount(0);
  await page.getByRole("button", { name: "Surprise me", exact: true }).click();
  await expect(page.locator(".recommendation")).toContainText("Ofada & Co.");
  await page.goto("/");
  await expect(
    page.locator(".trending-section .business-meta").first(),
  ).toContainText("Lagos");
});
test("drawers fit every width, keep close controls visible and pass accessibility checks", async ({
  page,
}) => {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto("/discover");
    await page.getByRole("button", { name: "Filters", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.evaluate((e) => (e.scrollTop = e.scrollHeight));
    const close = await dialog
      .getByRole("button", { name: "Close dialog" })
      .boundingBox();
    expect(close?.y).toBeGreaterThanOrEqual(0);
    expect(await dialog.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
    if (width === 320 || width === 1440) {
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
      ).toEqual([]);
    }
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Filters", exact: true }),
    ).toBeFocused();
    await page.getByRole("button", { name: "Open bag, 0 items" }).click();
    expect(await dialog.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
    await page.keyboard.press("Escape");
    if (width <= 1180) {
      await page.getByRole("button", { name: "Open menu" }).click();
      const navigation = page.getByRole("navigation", {
        name: "Mobile navigation",
      });
      for (const name of ["Wishlist", "Sign in", "For businesses"]) {
        await expect(
          navigation.getByRole("link", { name, exact: true }),
        ).toBeVisible();
      }
      expect(await dialog.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(
        0,
      );
      await page.keyboard.press("Escape");
    }
  }
});
