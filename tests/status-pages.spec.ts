import { expect, test } from "@playwright/test";

test("a missing page returns 404 and links back to food discovery", async ({
  page,
}) => {
  const response = await page.goto("/this-page-is-off-the-menu");
  expect(response?.status()).toBe(404);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(
    "This one’s off the menu.",
  );
  await expect(
    main.getByRole("link", { name: "Back to home" }),
  ).toHaveAttribute("href", "/");
  await main.getByRole("link", { name: "Explore food" }).click();
  await expect(page).toHaveURL(/\/discover$/);
});

test("a missing workspace view offers a route back to the workspace", async ({
  page,
}) => {
  await page.goto("/workspace/unknown-view");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(
    "This one’s off the menu.",
  );
  await main.getByRole("link", { name: "Back to workspace" }).click();
  await expect(page.getByRole("table", { name: "Order queue" })).toBeVisible();
});

test("the unauthorised page offers a sign-in entry point and stays out of search", async ({
  page,
}) => {
  await page.goto("/unauthorized");
  await expect(
    page.locator('meta[name="robots"][content*="noindex"]').first(),
  ).toBeAttached();
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(
    "This page is private.",
  );
  await expect(main.getByRole("link", { name: "Get help" })).toHaveAttribute(
    "href",
    "/help",
  );
  await main.getByRole("link", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Sign in with email" }),
  ).toBeVisible();
});
