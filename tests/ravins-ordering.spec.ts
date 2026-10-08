import { test, expect } from "@playwright/test";
import { businesses } from "../data/catalog";
import { canAddToBag, supportsFulfilment } from "../lib/ordering";
import { filterFoods, defaultFilters } from "../lib/discovery";

test("sample ordering does not invent opening hours, delivery, or reviews", () => {
  const ravins = businesses.find((b) => b.id === "ravins-place")!;
  expect(ravins.type).toBe("restaurant");
  expect(canAddToBag(ravins)).toBe(true);
  expect(supportsFulfilment(ravins, "pickup")).toBe(true);
  expect(supportsFulfilment(ravins, "delivery")).toBe(false);
  expect(ravins.open).toBeUndefined();
  expect(ravins.rating).toBeUndefined();
  expect(
    filterFoods({ ...defaultFilters, query: "ravins", open: true }),
  ).toEqual([]);
  expect(
    filterFoods({ ...defaultFilters, query: "ravins", maxPrice: 5000 }).map(
      (f) => f.id,
    ),
  ).toEqual(["ravins-flatbread-curry", "ravins-tea"]);
});

test("Ravins uses normal menu tabs, prices, persisted bag quantities and demo checkout", async ({
  page,
}) => {
  await page.goto("/business/ravins-place");
  await expect(
    page.getByRole("tab", { name: "Menu", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".menu-grid .food-card:visible")).toHaveCount(4);
  await expect(page.getByText("Price on request", { exact: true })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Rice", exact: true }).click();
  await expect(page.locator(".menu-grid .food-card:visible")).toHaveCount(2);
  await page.getByRole("button", { name: "Popular", exact: true }).click();
  for (const name of [
    "Biryani",
    "Rice, chicken & plantain",
    "Flatbread & curry",
    "Tea",
  ]) {
    await page
      .getByRole("button", { name: `Add ${name} to bag`, exact: true })
      .click();
  }
  await page
    .getByRole("button", { name: "Open bag, 4 items", exact: true })
    .click();
  const bag = page.getByRole("dialog");
  await expect(bag.locator(".total")).toContainText("₦19,500");
  await expect(bag.locator(".sample-price-note")).toHaveCount(4);
  await expect(
    bag.getByRole("radio", { name: "Delivery · ₦1,000" }),
  ).toBeDisabled();
  await bag.getByRole("button", { name: "Increase Biryani" }).click();
  await expect(bag.locator(".total")).toContainText("₦26,000");
  await bag.getByRole("button", { name: "Close dialog" }).click();
  await page.reload();
  await page
    .getByRole("button", { name: "Open bag, 5 items", exact: true })
    .click();
  await expect(bag.locator(".total")).toContainText("₦26,000");
  await bag.getByRole("button", { name: "Decrease Biryani" }).click();
  await bag.getByRole("button", { name: "Remove Tea" }).click();
  await expect(bag.locator(".total")).toContainText("₦17,500");
  await bag.getByRole("button", { name: "Review demo order" }).click();
  await bag.getByLabel("Your name").fill("Ada");
  await bag.getByRole("button", { name: "Complete demo checkout" }).click();
  await expect(
    bag.getByRole("heading", { name: "You’re all set for the demo." }),
  ).toBeVisible();
  await expect(bag).toContainText(
    "No payment was taken and no order was sent.",
  );
});
