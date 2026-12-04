import { test, expect } from "@playwright/test";
import {
  defaultFilters,
  filterBusinesses,
  filterFoods,
} from "../lib/discovery";
import { parseRegion, regionMatches } from "../data/regions";
import { foods } from "../data/catalog";
import { ravinsFoods } from "../data/ravins-menu";

test("regional food filters follow cuisine, combine on the same dish, and handle sample-priced restaurant dishes", () => {
  for (const region of ["north-west", "north-east", "north-central"] as const) {
    expect(regionMatches([region], "northern")).toBe(true);
    expect(regionMatches([region], "southern")).toBe(false);
  }
  for (const region of ["south-west", "south-east", "south-south"] as const) {
    expect(regionMatches([region], "southern")).toBe(true);
    expect(regionMatches([region], "northern")).toBe(false);
  }
  expect(parseRegion("unrecognised")).toBe("");
  expect(
    filterBusinesses({
      ...defaultFilters,
      city: "Abuja",
      region: "north-central",
    }).map((b) => b.id),
  ).not.toContain("ravins-place");
  expect(
    filterFoods({ ...defaultFilters, city: "Abuja", region: "south-east" }).map(
      (f) => f.id,
    ),
  ).toEqual(["buka-0"]);
  expect(
    filterFoods({
      ...defaultFilters,
      region: "south-west",
      category: "Amala",
      maxPrice: 3000,
    }),
  ).toEqual([]);
  expect(
    filterFoods({
      ...defaultFilters,
      region: "south-west",
      category: "Amala",
      maxPrice: 5000,
    }).map((f) => f.id),
  ).toEqual(["buka-1"]);
  expect(filterFoods({ ...defaultFilters, query: "ravins" })).toHaveLength(4);
  expect(
    filterFoods({ ...defaultFilters, query: "ravins", maxPrice: 20000 }),
  ).toHaveLength(4);
  expect(
    filterFoods({ ...defaultFilters, query: "ravins", city: "Lagos" }),
  ).toEqual([]);
  expect(
    ravinsFoods.every(
      (f) =>
        f.price > 0 &&
        f.priceKind === "sample" &&
        foods.some((item) => item.id === f.id),
    ),
  ).toBe(true);
});

test("Ravins dishes use restaurant photos, sample prices and the shared kitchen menu", async ({
  page,
}) => {
  await page.goto("/food?q=ravins&city=Abuja");
  const cards = page.locator(".dish-card:visible");
  await expect(cards).toHaveCount(4);
  await expect(page.locator(".dish-card:visible h3")).toHaveText(
    ravinsFoods.map((f) => f.name),
  );
  await expect(page.getByRole("button", { name: /Add .* to bag/ })).toHaveCount(
    4,
  );
  for (const card of await cards.all()) {
    await expect(card.locator(".food-price strong")).toContainText("₦");
    await expect(card.locator(".sample-price-note")).toHaveText("Sample price");
    await expect(
      card.getByRole("button", { name: /Add .* to bag/ }),
    ).toBeEnabled();
    await card.scrollIntoViewIfNeeded();
    const photo = card.locator("img");
    await photo.evaluate((img: HTMLImageElement) => img.decode());
    await expect(photo).toHaveAttribute("src", /ravins/);
  }
  await cards.first().getByRole("link", { name: "Ravins Place" }).click();
  await expect(page).toHaveURL(/business\/ravins-place$/);
  await expect(
    page.getByRole("tab", { name: "Menu", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".menu-grid .food-card:visible")).toHaveCount(4);
  await page.goBack();
  await expect(cards).toHaveCount(4);
  await page.goto("/discover?q=flatbread&city=Abuja");
  await expect(page.locator(".business-card:visible h3")).toHaveText([
    "Ravins Place",
  ]);
});

test("regional selection survives reload and navigation, combines with category and budget, and resets in place", async ({
  page,
}) => {
  await page.goto("/food?city=Abuja");
  const region = page
    .locator(".discovery-regions:visible")
    .getByRole("combobox", { name: "Regional cuisine" });
  await region.selectOption("south-west");
  await page.getByRole("button", { name: "Amala", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Sort results" })
    .selectOption("price");
  await expect(page.locator(".dish-card:visible h3")).toHaveText([
    "Amala & ewedu",
  ]);
  await page.reload();
  await expect(region).toHaveValue("south-west");
  await expect(
    page.getByRole("button", { name: "Amala", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("combobox", { name: "Sort results" }),
  ).toHaveValue("price");
  await page
    .locator(".dish-card:visible")
    .getByRole("link", { name: "Iya Abeke’s Buka" })
    .click();
  await expect(page).toHaveURL(/\/business\/iya-abekes-buka$/);
  await page.goBack();
  await expect(region).toHaveValue("south-west");
  await page.getByRole("button", { name: /^Filters/ }).click();
  const drawer = page.getByRole("dialog");
  await expect(
    drawer.getByRole("combobox", { name: "Regional cuisine" }),
  ).toHaveValue("south-west");
  await drawer
    .getByRole("combobox", { name: "Budget per item" })
    .selectOption("2000");
  await drawer.getByRole("button", { name: "Show 0 dishes" }).click();
  await expect(
    page.getByRole("heading", { name: "We couldn’t find that yet." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(page).toHaveURL(/\/food$/);
  await expect(region).toHaveValue("");
  await expect(
    page.getByRole("button", { name: "All food", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("regional filters work in kitchen discovery and saved places without changing state", async ({
  page,
}) => {
  await page.goto("/discover?city=Abuja&region=north-west");
  await expect(page.locator(".business-card:visible h3")).toHaveText([
    "The Suya Yard",
  ]);
  await expect(
    page.getByRole("combobox", { name: "Your state", exact: true }),
  ).toHaveValue("Abuja");
  await page
    .getByRole("button", { name: "Save The Suya Yard", exact: true })
    .click();
  await page.goto("/saved?region=northern");
  await expect(page.locator(".business-card:visible h3")).toHaveText([
    "The Suya Yard",
  ]);
  await page
    .locator(".discovery-regions:visible")
    .getByRole("combobox", { name: "Regional cuisine" })
    .selectOption("south-east");
  await expect(page.locator(".business-card:visible")).toHaveCount(0);
  await page.getByRole("button", { name: "Clear region", exact: true }).click();
  await expect(page.locator(".business-card:visible h3")).toHaveText([
    "The Suya Yard",
  ]);
});

test("state choices persist across reload and match on desktop and mobile", async ({
  page,
}) => {
  await page.goto("/food");
  const state = page.getByRole("combobox", { name: "Your state", exact: true });
  const choices = state.locator("option");
  await expect(choices).toHaveCount(37);
  const names = await choices.allTextContents();
  expect(new Set(names).size).toBe(37);
  expect(names).toEqual(
    expect.arrayContaining([
      "Abia",
      "Cross River",
      "FCT (Abuja)",
      "Lagos",
      "Zamfara",
    ]),
  );
  await state.selectOption("Cross River");
  await expect(page.locator(".results-heading p")).toContainText("Cross River");
  await expect(page.locator(".dish-card:visible")).toHaveCount(0);
  await page.reload();
  await expect(state).toHaveValue("Cross River");
  await page.getByRole("button", { name: "Browse all states" }).click();
  await expect(page).toHaveURL(/city=all/);
  await expect(page.locator(".dish-card:visible").first()).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open menu" }).click();
  const mobileState = page
    .getByRole("dialog")
    .getByRole("combobox", { name: "Your state" });
  await expect(mobileState.locator("option")).toHaveText(names);
  await expect(mobileState).toHaveValue("Cross River");
  await mobileState.selectOption({ label: "FCT (Abuja)" });
  await expect(mobileState).toHaveValue("Abuja");
  await expect(page).toHaveURL(/city=Abuja/);
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("heading", { name: "Smoky party jollof", exact: true }),
  ).toBeVisible();
});
