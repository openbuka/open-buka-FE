import { test, expect } from "@playwright/test";
import {
  defaultFilters,
  filterBusinesses,
  filterFoods,
} from "../lib/discovery";
import { foods } from "../data/catalog";
import { ravinsFoods } from "../data/ravins-menu";

test("food filters use dish ratings and the discounted price, without inventing Ravins ratings", () => {
  expect(
    filterBusinesses({ ...defaultFilters, minRating: 4.9 }).map((b) => b.id),
  ).not.toContain("suya");
  expect(
    filterFoods({ ...defaultFilters, query: "suya", minRating: 4.9 }).map(
      (f) => f.id,
    ),
  ).toEqual(["suya-0"]);
  expect(
    filterFoods({
      ...defaultFilters,
      query: "Smoky party jollof",
      city: "Abuja",
      maxPrice: 4500,
    }).map((f) => f.id),
  ).toEqual(["mama-t-0"]);
  expect(
    filterFoods({
      ...defaultFilters,
      query: "Smoky party jollof",
      city: "Abuja",
      maxPrice: 4499,
    }),
  ).toEqual([]);
  expect(
    filterFoods({ ...defaultFilters, query: "ravins", minRating: 4.5 }),
  ).toEqual([]);
  expect(
    ravinsFoods.every(
      (f) =>
        f.price > 0 &&
        f.priceKind === "sample" &&
        f.originalPrice === undefined &&
        f.rating === undefined,
    ),
  ).toBe(true);
  expect(foods.filter((f) => f.originalPrice).length).toBeGreaterThan(0);
  expect(foods.filter((f) => f.originalPrice).length).toBeLessThan(
    foods.length,
  );
});

test("food offers and ratings stay consistent between discovery, kitchen menus and the bag", async ({
  page,
}) => {
  await page.goto("/food?q=Smoky+party+jollof&city=Abuja");
  const card = page.locator(".dish-card:visible");
  await expect(card).toHaveCount(1);
  await expect(card.locator(".food-discount")).toHaveText("25% off");
  await expect(card.locator(".food-price strong")).toContainText("₦4,500");
  await expect(card.locator(".food-price del")).toContainText("₦6,000");
  await expect(
    card.getByRole("img", { name: "Rated 4.9 out of 5 from 128 demo reviews" }),
  ).toBeVisible();
  await card
    .getByRole("button", { name: "Add Smoky party jollof to bag" })
    .click();
  await page.getByRole("button", { name: "Open bag, 1 items" }).click();
  const bag = page.getByRole("dialog");
  await expect(bag.locator(".total")).toContainText("₦4,500");
  await bag
    .getByRole("button", { name: "Increase Smoky party jollof" })
    .click();
  await expect(bag.locator(".total")).toContainText("₦9,000");
  await bag.getByRole("button", { name: "Close dialog" }).click();
  await card.locator(".dish-kitchen").click();
  await expect(page).toHaveURL(/business\/mama-ts-kitchen$/);
  const menuCard = page
    .locator(".food-card:visible")
    .filter({ has: page.getByRole("heading", { name: "Smoky party jollof" }) });
  await expect(menuCard.locator(".food-discount")).toHaveText("25% off");
  await expect(menuCard.locator(".food-price del")).toContainText("₦6,000");
  await expect(
    menuCard.getByRole("img", {
      name: "Rated 4.9 out of 5 from 128 demo reviews",
    }),
  ).toBeVisible();
  await page.goto("/food?city=Abuja&sort=rating");
  const cards = page.locator(".dish-card:visible");
  await expect(cards.first().locator(".food-rating strong")).toHaveText("4.9");
  const ratings = (
    await page
      .locator(".dish-card:visible .food-rating strong")
      .allTextContents()
  ).map(Number);
  expect(ratings).toEqual([...ratings].sort((a, b) => b - a));
  await page.goto("/food?q=ravins&city=Abuja");
  await expect(page.locator(".dish-card:visible")).toHaveCount(4);
  await expect(
    page.locator(
      ".dish-card:visible .food-discount, .dish-card:visible .food-rating",
    ),
  ).toHaveCount(0);
});
