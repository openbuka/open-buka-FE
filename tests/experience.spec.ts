import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("search, categories, combined filters and useful empty state", async ({
  page,
}) => {
  await page.goto("/");
  const hero = page.getByRole("search");
  await hero
    .getByRole("combobox", { name: "Search state" })
    .selectOption("Abuja");
  const heroSearch = hero.getByRole("searchbox");
  await heroSearch.fill("jollof");
  await heroSearch.press("Enter");
  await expect(page).toHaveURL(/\/discover\?q=jollof&city=Abuja$/);
  const search = page.getByRole("searchbox", {
    name: "Search food, restaurants, chefs or locations",
  });
  await expect(search).toHaveValue("jollof");
  await expect(page.locator(".business-card:visible")).toHaveCount(1);
  await expect(page.locator(".business-card:visible h3")).toHaveText(
    "Mama T’s Kitchen",
  );
  await page.getByRole("button", { name: "Clear search", exact: true }).click();
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  await search.fill("Aisha");
  await expect(page.locator(".business-card:visible")).toHaveCount(2);
  await search.fill("unfindablemeal");
  await expect(
    page.getByRole("heading", { name: "We couldn’t find that yet." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(page.locator(".business-card:visible")).toHaveCount(9);
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("combobox", { name: "State", exact: true })
    .selectOption("Lagos");
  await dialog.getByLabel("Minimum rating").selectOption("4.8");
  await dialog.getByLabel("Open now").check();
  await dialog.getByLabel("Pickup", { exact: true }).check();
  await dialog.getByRole("button", { name: "Show 2 places" }).click();
  await expect(page.locator(".business-card:visible")).toHaveCount(2);
  await page.getByRole("button", { name: "Jollof", exact: true }).click();
  await expect(page.locator(".business-card:visible")).toHaveCount(2);
});
test("saved businesses persist and can be removed", async ({ page }) => {
  await page.goto("/discover");
  await page
    .getByRole("button", { name: "Save Mama T’s Kitchen", exact: true })
    .click();
  await page.goto("/saved");
  await expect(page.locator(".business-card:visible")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".business-card:visible")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Unsave Mama T’s Kitchen", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Save the food you love." }),
  ).toBeVisible();
});
test("wishlist hearts reflect saved dishes and places across navigation and reload", async ({
  page,
}) => {
  await page.goto("/food?q=Smoky+party+jollof&city=Abuja");
  const wishlist = page.locator("header a[href='/saved']");
  const headerHeart = wishlist.locator("svg");
  const orange = "rgb(232, 89, 12)";
  const saveDish = page.getByRole("button", {
    name: "Save Smoky party jollof",
    exact: true,
  });
  const unsaveDish = page.getByRole("button", {
    name: "Unsave Smoky party jollof",
    exact: true,
  });

  await expect(headerHeart).toHaveCSS("fill", "none");
  await expect(saveDish.locator("svg")).toHaveCSS("fill", "none");
  await saveDish.click();
  await expect(unsaveDish).toHaveAttribute("aria-pressed", "true");
  await expect(unsaveDish).toHaveCSS("outline-style", "none");
  await expect(unsaveDish.locator("svg")).toHaveCSS("fill", orange);
  await expect(headerHeart).toHaveCSS("fill", orange);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open menu" }).click();
  const mobileWishlist = page
    .getByRole("dialog")
    .getByRole("link", { name: "Wishlist" });
  await expect(mobileWishlist.locator("svg")).toHaveCSS("fill", orange);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1440, height: 1000 });

  await page.goto("/discover");
  await page
    .getByRole("button", { name: "Save Mama T’s Kitchen", exact: true })
    .click();
  await wishlist.click();
  await expect(page).toHaveURL(/\/saved$/);
  await page.reload();
  await expect(unsaveDish).toBeVisible();
  await expect(unsaveDish.locator("svg")).toHaveCSS("fill", orange);
  await page
    .getByRole("button", { name: "Unsave Mama T’s Kitchen", exact: true })
    .click();
  await expect(headerHeart).toHaveCSS("fill", orange);
  await unsaveDish.click();
  await expect(headerHeart).toHaveCSS("fill", "none");
  await page.goto("/food?q=Smoky+party+jollof&city=Abuja");
  await expect(saveDish).toHaveAttribute("aria-pressed", "false");
  await expect(saveDish.locator("svg")).toHaveCSS("fill", "none");
});
test("the sign-in link has a neutral keyboard focus indicator", async ({
  page,
}) => {
  await page.goto("/food");
  const header = page.locator("header");
  await header.getByRole("button", { name: "Open bag, 0 items" }).focus();
  await page.keyboard.press("Tab");
  const signIn = header.getByRole("link", { name: "Sign in", exact: true });
  await expect(signIn).toBeFocused();
  await expect(signIn).toHaveCSS("outline-style", "solid");
  await expect(signIn).toHaveCSS("outline-color", "rgb(112, 119, 130)");
});
test("menu tabs, bag quantities, persistence, removal and demo checkout", async ({
  page,
}) => {
  await page.goto("/business/mama-ts-kitchen");
  await page.getByRole("tab", { name: "About", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Find the kitchen" }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Menu", exact: true }).click();
  await page
    .getByRole("button", { name: "Add Smoky party jollof to bag", exact: true })
    .click();
  await page.getByRole("button", { name: "Open bag, 1 items" }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("button", { name: "Increase Smoky party jollof" })
    .click();
  await expect(dialog.locator(".total")).toContainText("₦9,000");
  await dialog
    .getByRole("button", { name: "Decrease Smoky party jollof" })
    .click();
  await expect(dialog.locator(".total")).toContainText("₦4,500");
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Open bag, 1 items" }).click();
  await expect(dialog.locator(".total")).toContainText("₦4,500");
  await dialog
    .getByRole("button", { name: "Remove Smoky party jollof" })
    .click();
  await expect(
    dialog.getByRole("heading", { name: "Something good belongs here." }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await page
    .getByRole("button", { name: "Add Smoky party jollof to bag", exact: true })
    .click();
  await page.getByRole("button", { name: "Open bag, 1 items" }).click();
  await dialog.getByLabel("Delivery · ₦1,000").check();
  await expect(dialog.locator(".total")).toContainText("₦5,500");
  await dialog.getByRole("button", { name: "Review demo order" }).click();
  await dialog.getByLabel("Your name").fill("Nneka");
  await dialog
    .getByLabel("Delivery address")
    .fill("12 Demo Street, Wuse, Abuja");
  await dialog.getByRole("button", { name: "Complete demo checkout" }).click();
  await expect(
    dialog.getByRole("heading", { name: "You’re all set for the demo." }),
  ).toBeVisible();
  await expect(dialog).toContainText(
    "No payment was taken and no order was sent.",
  );
});
test("surprise recommendation honours criteria and handles no match", async ({
  page,
}) => {
  await page.goto("/surprise-me");
  await page
    .getByRole("combobox", { name: "Budget", exact: true })
    .selectOption("2000");
  await page.getByRole("button", { name: "Surprise me", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "No match just yet.",
    }),
  ).toBeVisible();
  await page
    .getByRole("combobox", { name: "Craving", exact: true })
    .selectOption("Treat");
  await page.getByRole("button", { name: "Surprise me", exact: true }).click();
  await expect(page.locator(".recommendation h3")).toHaveText(
    "Berry yoghurt cup",
  );
  await page.getByRole("button", { name: "Add to bag · ₦2,000" }).click();
  await expect(
    page.getByRole("button", { name: "Open bag, 1 items" }),
  ).toBeVisible();
});
test("business onboarding validates, prepares downloadable data, and preserves edits", async ({
  page,
}) => {
  await page.goto("/business/join");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const businessName = page.getByRole("textbox", { name: "Business name" });
  await expect(businessName).toBeFocused();
  await businessName.fill("Nneka’s Kitchen");
  await page
    .getByRole("combobox", { name: "What kind of business?", exact: true })
    .selectOption("Home kitchen");
  await page
    .getByRole("textbox", { name: "Neighbourhood", exact: true })
    .fill("Wuse");
  await page
    .getByRole("textbox", {
      name: "What makes your food special?",
      exact: true,
    })
    .fill("Freshly cooked family favourites, prepared with care.");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const ownerName = page.getByRole("textbox", {
    name: "Your name",
    exact: true,
  });
  await expect(ownerName).toBeFocused();
  await ownerName.fill("Nneka Obi");
  await page
    .getByRole("textbox", { name: "Email address", exact: true })
    .fill("nneka@example.com");
  await page
    .getByRole("textbox", { name: "Phone number", exact: true })
    .fill("08012345678");
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Create my application preview" })
    .click();
  await expect(
    page.getByRole("heading", { name: "A good start for Nneka’s Kitchen." }),
  ).toBeVisible();
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download application" }).click();
  await expect((await downloaded).suggestedFilename()).toBe(
    "openbuka-business-application.json",
  );
  await page.getByRole("button", { name: "Edit application" }).click();
  await expect(businessName).toHaveValue("Nneka’s Kitchen");
});
test("mobile menus and filters support keyboard escape and focus restoration", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  await page.getByRole("button", { name: "Open menu" }).click();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Discover", exact: true })
    .click();
  await expect(page).toHaveURL(/discover/);
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Open now").check();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Show 7 places" })
    .click();
  await expect(page.locator(".business-card:visible")).toHaveCount(7);
});
test("primary pages have no serious accessibility violations", async ({
  page,
}) => {
  for (const route of [
    "/",
    "/discover",
    "/business/mama-ts-kitchen",
    "/business/join",
    "/surprise-me",
  ]) {
    await page.goto(route);
    await page.getByRole("heading", { level: 1 }).waitFor();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      results.violations,
      `${route}: ${JSON.stringify(results.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target) })))}`,
    ).toEqual([]);
  }
});
test("all requested widths fit the screen across main layouts", async ({
  page,
}) => {
  for (const width of [320, 375, 390, 414, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "/",
      "/discover",
      "/business/mama-ts-kitchen",
      "/business/join",
    ]) {
      await page.goto(route);
      await page.getByRole("heading", { level: 1 }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        elements: [...document.querySelectorAll("main *")]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return (
              r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)
            );
          })
          .slice(0, 8)
          .map((e) => ({ tag: e.tagName, class: e.className })),
      }));
      expect(
        overflow.document,
        `${width}px ${route}: ${JSON.stringify(overflow.elements)}`,
      ).toBeLessThanOrEqual(width);
    }
  }
});
test("all internal links resolve and images load", async ({
  page,
  request,
}) => {
  const routes = new Set<string>([
    "/",
    "/discover",
    "/food",
    "/restaurants",
    "/chefs",
    "/stories",
    "/hidden-gems",
    "/picks",
    "/surprise-me",
    "/business",
    "/business/join",
    "/about",
    "/contact",
    "/help",
    "/saved",
    "/sign-in",
    "/careers",
    "/terms",
    "/privacy",
    "/cookies",
    "/credits",
  ]);
  for (const route of ["/", "/discover", "/stories", "/chefs", "/business"]) {
    await page.goto(route);
    for (const href of await page
      .locator('a[href^="/"]')
      .evaluateAll((links) => links.map((l) => l.getAttribute("href")!)))
      routes.add(href.split(/[?#]/)[0]);
  }
  for (const route of routes) {
    const response = await request.get(route);
    expect(response.status(), route).toBe(200);
  }
  await page.goto("/");
  await page.locator("footer").scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    for (const img of document.images) {
      img.loading = "eager";
    }
    await Promise.all(
      [...document.images].map((i) => i.decode().catch(() => {})),
    );
  });
  const broken = await page
    .locator("img")
    .evaluateAll((images) =>
      images
        .filter(
          (i) =>
            i instanceof HTMLImageElement &&
            (!i.complete || i.naturalWidth === 0),
        )
        .map((i) => i.getAttribute("src")),
    );
  expect(broken).toEqual([]);
});
