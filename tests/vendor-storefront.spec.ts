import { expect, test } from "@playwright/test";
import { PREVIEW_CODE } from "../lib/vendor-auth-types";

test("a manager saves an outlet profile, publishes its link and takes it offline", async ({
  page,
}) => {
  const businessName =
    "Rice Bowl Test Kitchen " + crypto.randomUUID().slice(0, 8);
  await page.goto("/vendor/storefront");
  await expect(page).toHaveURL("/vendor/sign-in");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await page
    .getByRole("textbox", { name: "Verification code" })
    .fill(PREVIEW_CODE);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await page.getByRole("link", { name: "Register a new business" }).click();
  const next = page.getByRole("button", { name: "Continue", exact: true });
  await next.click();
  await page.getByRole("radio", { name: "Management", exact: true }).check();
  await next.click();
  await page.getByLabel(/^Business name/).fill(businessName);
  await page.getByRole("button", { name: "Continue with email" }).click();
  await page
    .getByLabel("Verification code", { exact: true })
    .fill(PREVIEW_CODE);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await page.getByRole("radio", { name: new RegExp(businessName) }).check();
  await page.getByRole("button", { name: "Open dashboard" }).click();
  await page.getByRole("link", { name: "Storefront", exact: true }).click();
  const visibility = page.getByRole("complementary", {
    name: "Storefront visibility",
  });
  await expect(visibility.getByText("Draft", { exact: true })).toBeVisible();
  await expect(
    visibility.getByRole("link", { name: "Open your outlet in Settings" }),
  ).toHaveAttribute("href", "/vendor/settings");

  const story =
    "We cook seasonal rice bowls and serve fresh zobo from our family kitchen.";
  await page.getByRole("textbox", { name: "Kitchen story" }).fill(story);
  await page.getByLabel("State or FCT").selectOption("Kano");
  await page.getByLabel("Neighbourhood").fill("Nasarawa");
  await page
    .getByLabel("Cover photo", { exact: true })
    .setInputFiles("public/icons/icon-192.png");
  await expect(
    page.getByRole("img", { name: "Cover photo preview" }),
  ).toBeVisible();
  await page
    .getByRole("checkbox", { name: "Monday open", exact: true })
    .check();
  await page
    .getByLabel("Monday opening time")
    .filter({ visible: true })
    .fill("09:30");
  await page.getByLabel("Monday closing time").fill("18:00");
  await page
    .getByRole("checkbox", { name: "Sunday open", exact: true })
    .uncheck();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible();
  await expect(
    visibility.getByRole("link", { name: "View storefront" }),
  ).toHaveCount(0);

  await page.reload();
  await expect(
    page.getByRole("textbox", { name: "Kitchen story" }),
  ).toHaveValue(story);
  await expect(
    page.getByLabel("Monday opening time").filter({ visible: true }),
  ).toHaveValue("09:30");
  await expect(
    page.getByRole("checkbox", { name: "Sunday open", exact: true }),
  ).not.toBeChecked();
  await expect(
    page.getByRole("img", { name: "Cover photo preview" }),
  ).toHaveAttribute("src", /^data:image\/webp/);
  await visibility.getByRole("button", { name: "Publish storefront" }).click();
  await expect(visibility.getByRole("alert")).toContainText(/dish|menu/i);
  await visibility.getByRole("link", { name: "Manage menu" }).click();
  await page.getByRole("button", { name: "Add dish" }).click();
  const dish = page.getByRole("dialog", { name: "Add dish" });
  await dish.getByLabel(/^Dish name/).fill("Vegetable rice bowl");
  await dish.getByLabel(/^Category/).fill("Rice");
  await dish.getByLabel(/^Price/).fill("2000");
  await dish.getByRole("button", { name: "Add dish" }).click();
  await expect(dish).toBeHidden();
  await page.getByRole("link", { name: "Storefront", exact: true }).click();
  await visibility.getByRole("button", { name: "Publish storefront" }).click();
  await expect(
    visibility.getByText("Published", { exact: true }),
  ).toBeVisible();
  await expect(
    visibility.getByRole("link", { name: "View storefront" }),
  ).toHaveAttribute("href", /^\/business\/.+/);
  await expect(
    visibility.getByRole("button", { name: "Copy link" }),
  ).toBeVisible();
  await visibility
    .getByRole("button", { name: "Unpublish storefront" })
    .click();
  await expect(visibility.getByText("Draft", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Kitchen story" }),
  ).toHaveValue(story);
  await page.setViewportSize({ width: 320, height: 780 });
  await visibility.scrollIntoViewIfNeeded();
  await expect(
    visibility.getByRole("button", { name: "Publish storefront" }),
  ).toBeInViewport();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.getByRole("button", { name: /^Switch workspace,/ }).click();
  await page
    .getByRole("dialog", { name: "Switch workspace" })
    .getByRole("button", { name: /Gwarinpa/ })
    .click();
  await expect(page).toHaveURL("/vendor/dashboard");
  await page.goto("/vendor/storefront");
  await expect(page).toHaveURL("/vendor/dashboard");
  await expect(
    page.getByRole("heading", { name: "Kitchen profile" }),
  ).toHaveCount(0);
});

test("a food patron can find a photographed dish, return from Saved and send its last portions to the vendor", async ({
  page: vendor,
  browser,
  baseURL,
}) => {
  const dishName = "Garden jollof " + crypto.randomUUID().slice(0, 8);
  async function signIn() {
    await vendor.goto("/vendor/sign-in");
    await vendor.getByRole("button", { name: "Continue with email" }).click();
    await vendor
      .getByLabel("Verification code", { exact: true })
      .fill(PREVIEW_CODE);
    await vendor.getByRole("button", { name: "Verify and continue" }).click();
    await vendor.getByRole("radio", { name: /Wuse 2/ }).check();
    await vendor.getByRole("button", { name: "Open dashboard" }).click();
    await expect(vendor).toHaveURL("/vendor/dashboard");
  }
  await signIn();
  await vendor.goto("/vendor/menu");
  await vendor.getByRole("button", { name: "Add dish" }).click();
  const editor = vendor.getByRole("dialog");
  await editor.getByLabel(/^Dish name/).fill(dishName);
  await editor.getByLabel(/^Category/).fill("Rice");
  await editor.getByLabel(/^Price/).fill("1700");
  await editor.getByLabel(/^Portions remaining/).fill("2");
  await editor
    .getByLabel("Dish photo", { exact: true })
    .setInputFiles("public/images/jollof.jpg");
  await expect(editor.getByAltText("Dish photo preview")).toBeVisible();
  await editor.getByRole("button", { name: "Add dish" }).click();
  await expect(editor).toBeHidden();
  await vendor.getByRole("link", { name: "Storefront", exact: true }).click();
  await vendor.getByLabel("State or FCT").selectOption("Abuja");
  await vendor.getByLabel("Neighbourhood").fill("Wuse 2");
  await vendor.getByLabel("Public pickup address").fill("12 Test Lane, Wuse 2");
  for (const input of await vendor.getByLabel(/closing time$/).all())
    await input.fill("09:00");
  await vendor.getByRole("button", { name: "Publish storefront" }).click();
  const publicPath = await vendor
    .getByRole("link", { name: "View storefront" })
    .getAttribute("href");
  expect(publicPath).toMatch(/^\/business\/kitchen-/);
  const patron = await browser.newContext({ baseURL });
  try {
    await vendor.getByRole("button", { name: "Account menu" }).click();
    await vendor.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(vendor).toHaveURL("/vendor/sign-in");
    const customer = await patron.newPage();
    await customer.goto("/food?q=" + encodeURIComponent(dishName));
    await customer
      .getByRole("button", { name: "Save " + dishName, exact: true })
      .click();
    await customer.goto("/saved");
    await customer
      .getByRole("link", { name: "Order " + dishName, exact: true })
      .click();
    await expect(
      customer.getByRole("combobox", { name: "Dish", exact: true }),
    ).toHaveValue(/.+/);
    await expect(
      customer.getByText("Collect at 12 Test Lane, Wuse 2"),
    ).toBeVisible();
    const stale = await patron.newPage();
    await stale.goto(customer.url());
    await stale
      .getByRole("textbox", { name: "Pickup name" })
      .fill("Second customer");
    await customer.getByRole("spinbutton", { name: "Quantity" }).fill("2");
    await customer
      .getByRole("textbox", { name: "Pickup name" })
      .fill("Seyi Pickup");
    await customer.getByRole("button", { name: "Place pickup order" }).click();
    const receipt = customer
      .getByRole("status")
      .filter({ hasText: "Order received" });
    await expect(receipt).toContainText("₦3,400");
    const ref = (await receipt.textContent())!.match(/OD-\d+ \d+/)![0];
    await stale.getByRole("button", { name: "Place pickup order" }).click();
    await expect(
      stale
        .getByRole("region", { name: "Order for pickup" })
        .getByRole("alert"),
    ).toContainText(/unavailable|available|portions/i);
    await signIn();
    await vendor.getByRole("link", { name: "Orders", exact: true }).click();
    const ticket = vendor.getByRole("row").filter({ hasText: "Seyi Pickup" });
    await expect(ticket).toContainText(ref);
    await expect(ticket).toContainText("₦3,400");
    await expect(
      vendor.getByRole("row").filter({ hasText: "Second customer" }),
    ).toHaveCount(0);
  } finally {
    await patron.close();
    if (vendor.url().endsWith("/vendor/sign-in")) await signIn();
    await vendor.goto("/vendor/storefront");
    await vendor.getByRole("button", { name: "Unpublish storefront" }).click();
    await expect(
      vendor.getByText("Storefront unpublished.", { exact: true }),
    ).toBeVisible();
  }
});
