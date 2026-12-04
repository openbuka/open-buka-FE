import { expect, test, type Page } from "@playwright/test";
import { PREVIEW_CODE } from "../lib/vendor-auth-types";

async function openWuseMenu(page: Page) {
  await page.goto("/vendor/sign-in");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await page
    .getByRole("textbox", { name: "Verification code" })
    .fill(PREVIEW_CODE);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await page.getByRole("radio", { name: /Wuse 2/ }).check();
  await page.getByRole("button", { name: "Open dashboard" }).click();
  await page.getByRole("link", { name: "Menu", exact: true }).click();
}

test("a vendor can add, replace and remove a dish photo", async ({ page }) => {
  await openWuseMenu(page);
  await page.getByRole("button", { name: "Add dish" }).click();
  const editor = page.getByRole("dialog");
  const name = "Pepper rice plate";
  const photoInput = editor.getByLabel("Dish photo", { exact: true });
  await editor.getByLabel(/^Dish name/).fill(name);
  await editor.getByLabel(/^Category/).fill("Rice dishes");
  await editor.getByLabel(/^Price/).fill("1900");
  await photoInput.setInputFiles({
    name: "unreadable.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("invalid image"),
  });
  await expect(editor.getByRole("alert")).toContainText("could not be opened");
  await editor.getByRole("button", { name: "Add dish" }).click();
  await expect(editor).toBeVisible();
  await photoInput.setInputFiles("public/images/jollof.jpg");
  await expect(editor.getByAltText("Dish photo preview")).toBeVisible();
  await editor.getByRole("button", { name: "Add dish" }).click();
  const sheet = page.getByRole("region", { name: "Dish details" });
  const saved = sheet.getByRole("img", { name, exact: true });
  await expect(saved).toHaveAttribute("src", /^data:image\/webp;base64,/);
  const original = (await saved.getAttribute("src"))!;
  await page.reload();
  await page.getByRole("button", { name: "View " + name, exact: true }).click();
  await expect(saved).toHaveAttribute("src", original);
  await sheet.getByRole("button", { name: "Edit dish" }).click();
  await editor.getByLabel(/^Price/).fill("2100");
  await editor.getByRole("button", { name: "Save changes" }).click();
  await expect(sheet.getByText("₦2,100", { exact: true })).toBeVisible();
  await expect(saved).toHaveAttribute("src", original);

  await page.setViewportSize({ width: 360, height: 780 });
  await sheet.getByRole("button", { name: "Edit dish" }).click();
  await photoInput.setInputFiles("app/apple-icon.png");
  await expect(editor.getByAltText("Dish photo preview")).toHaveAttribute(
    "src",
    /^data:image\/jpeg;base64,/,
  );
  await expect(editor.getByAltText("Dish photo preview")).toBeInViewport();
  await editor.getByRole("button", { name: "Cancel" }).click();
  await expect(saved).toHaveAttribute("src", original);
  await sheet.getByRole("button", { name: "Edit dish" }).click();
  await photoInput.setInputFiles("app/apple-icon.png");
  await expect(editor.getByAltText("Dish photo preview")).toHaveAttribute(
    "src",
    /^data:image\/jpeg;base64,/,
  );
  await editor.getByRole("button", { name: "Save changes" }).click();
  await expect(saved).not.toHaveAttribute("src", original);
  await expect(saved).toHaveAttribute("src", /^data:image\/webp;base64,/);

  await sheet.getByRole("button", { name: "Edit dish" }).click();
  await editor.getByRole("button", { name: "Remove photo" }).click();
  await expect(editor.getByAltText("Dish photo preview")).toHaveCount(0);
  await editor.getByRole("button", { name: "Save changes" }).click();
  await expect(saved).toHaveCount(0);
});

test("menu portions follow orders and a later price change preserves the kitchen ticket", async ({
  page,
}) => {
  await openWuseMenu(page);
  const dish = "Grilled mushroom bowl";
  await page.getByRole("button", { name: "Add dish" }).click();
  const editor = page.getByRole("dialog", { name: "Add dish" });
  await editor.getByLabel(/^Dish name/).fill(dish);
  await editor.getByLabel(/^Category/).fill("Vegetable bowls");
  await editor.getByLabel(/^Price/).fill("3200");
  await editor.getByLabel(/^Portions remaining/).fill("2");
  await editor.getByLabel(/^Kitchen station/).fill("Vegetable station");
  await editor.getByLabel(/^Prep time/).fill("12");
  await editor.getByLabel(/^Ingredients/).fill("Mushrooms, beans, tahini");
  await editor.getByLabel(/^Allergens/).fill("Sesame");
  await editor
    .getByLabel(/^Prep instructions/)
    .fill("Pack the dressing separately.");
  await editor.getByRole("button", { name: "Add dish", exact: true }).click();
  const sheet = page.getByRole("region", { name: "Dish details" });
  await expect(sheet.getByRole("heading", { name: dish })).toBeVisible();
  await expect(sheet.getByText("Sesame", { exact: true })).toBeVisible();
  await expect(sheet.getByText("Pack the dressing separately.")).toBeVisible();
  await page.getByRole("link", { name: "Orders", exact: true }).click();
  await page.getByRole("button", { name: "Create new order" }).click();
  const order = page.getByRole("dialog", { name: "Create new order" });
  await order.getByLabel(/^Customer name/).fill("Kemi Ola");
  await order
    .getByLabel("Add from menu")
    .selectOption({ label: dish + " · ₦3,200" });
  await order.getByLabel(/^Quantity/).fill("2");
  await expect(order.getByLabel(/^Unit price/)).toHaveValue("3200");
  await order
    .getByRole("button", { name: "Create order", exact: true })
    .click();
  await expect(order).toBeHidden();
  await page.getByRole("link", { name: "Menu", exact: true }).click();
  await page.getByRole("button", { name: "View " + dish, exact: true }).click();
  const row = page.getByRole("row").filter({
    has: page.getByRole("button", { name: "View " + dish, exact: true }),
  });
  await expect(row).toContainText("Sold out");
  await sheet.getByRole("button", { name: "Edit dish" }).click();
  const edit = page.getByRole("dialog", { name: "Edit dish" });
  await edit.getByLabel(/^Price/).fill("3500");
  await edit.getByRole("button", { name: "Save changes" }).click();
  await expect(sheet.getByText("₦3,500", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Kitchen prep", exact: true }).click();
  const prepList = page.getByRole("table", {
    name: "Vegetable station prep list",
  });
  const prepRow = prepList.getByRole("row", { name: new RegExp(dish) });
  await expect(prepRow.getByRole("cell")).toHaveText(["2", "0"]);
  await page.setViewportSize({ width: 320, height: 780 });
  await prepRow.getByRole("rowheader").scrollIntoViewIfNeeded();
  const lastCell = prepRow.getByRole("cell").last();
  await expect(lastCell).toBeInViewport({ ratio: 1 });
  await prepRow.getByRole("button", { name: /Open ticket/ }).click();
  const receipt = page
    .locator('[data-slot="card"]')
    .filter({ has: page.getByText("Selected order", { exact: true }) });
  await expect(receipt).toContainText("Kemi Ola");
  await expect(receipt).toContainText("₦6,400");
  await expect(receipt).not.toContainText("₦7,000");
  await page.getByRole("button", { name: "Create new order" }).click();
  await expect(
    order
      .getByLabel("Add from menu")
      .getByRole("option", { name: new RegExp(dish) }),
  ).toHaveCount(0);
});

test("staff can replenish, archive and return a dish to service", async ({
  page,
}) => {
  await openWuseMenu(page);
  const dish = "Ofada rice + ayamase";
  const view = page.getByRole("button", { name: "View " + dish, exact: true });
  await view.click();
  const sheet = page.getByRole("region", { name: "Dish details" });
  const row = page.getByRole("row").filter({ has: view });
  await expect(row).toContainText("Sold out");
  await sheet.getByRole("button", { name: "Update service" }).click();
  const service = page.getByRole("dialog", { name: "Update service" });
  await service.getByLabel("Service action").selectOption("restock");
  await service.getByLabel(/^Portions to add/).fill("6");
  await service.getByRole("button", { name: "Add portions" }).click();
  await expect(row).toContainText("Available");
  await expect(row).toContainText("6 portions left");
  await sheet.getByRole("button", { name: "Archive dish" }).click();
  const archive = page.getByRole("alertdialog", {
    name: "Archive " + dish + "?",
  });
  await archive.getByRole("button", { name: "Cancel" }).click();
  await expect(view).toBeVisible();
  await sheet.getByRole("button", { name: "Archive dish" }).click();
  await archive
    .getByRole("button", { name: "Archive dish", exact: true })
    .click();
  await expect(view).toHaveCount(0);
  await page.getByRole("button", { name: /^Archived/ }).click();
  await expect(row).toContainText("Archived");
  await sheet.getByRole("button", { name: "Restore dish" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Restore dish" })
    .click();
  await expect(row).toContainText("Paused");
  await sheet.getByRole("button", { name: "Update service" }).click();
  await service.getByLabel("Service action").selectOption("resume");
  await service.getByRole("button", { name: "Resume orders" }).click();
  await expect(row).toContainText("Available");
  await page.reload();
  await expect(row).toContainText("6 portions left");
});

test("a kitchen workspace opens its own prep list with service permissions", async ({
  page,
}) => {
  await page.goto("/vendor/sign-up");
  const next = page.getByRole("button", { name: "Continue", exact: true });
  await next.click();
  await page.getByRole("radio", { name: "Kitchen", exact: true }).check();
  await next.click();
  await page.getByLabel(/^Business name/).fill("Cedar Kitchen");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await page
    .getByRole("textbox", { name: "Verification code" })
    .fill(PREVIEW_CODE);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await page.getByRole("radio", { name: /Cedar Kitchen/ }).check();
  await page.getByRole("button", { name: "Open dashboard" }).click();
  const nav = page.getByRole("navigation", { name: "Vendor navigation" });
  await expect(
    nav.getByRole("link", { name: /^(Analytics|Team|Suppliers)$/ }),
  ).toHaveCount(0);
  await nav.getByRole("link", { name: "Inventory", exact: true }).click();
  await expect(page).toHaveURL("/vendor/inventory");
  await expect(
    page.getByRole("heading", { name: "Kitchen inventory", level: 1 }),
  ).toBeVisible();
  await page.goto("/vendor/suppliers");
  await expect(page).toHaveURL("/vendor/orders");
  await nav.getByRole("link", { name: "Menu", exact: true }).click();
  await expect(
    page.getByText("No menu items yet", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Add dish" })).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 780 });
  await page.getByRole("button", { name: "Kitchen prep", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "No dishes waiting for prep" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
