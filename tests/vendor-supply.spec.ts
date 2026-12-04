import { expect, test, type Page } from "@playwright/test";
import { PREVIEW_CODE } from "../lib/vendor-auth-types";

async function verifyAndOpen(page: Page, workspace: string) {
  await page.getByRole("button", { name: "Continue with email" }).click();
  await page
    .getByRole("textbox", { name: "Verification code" })
    .fill(PREVIEW_CODE);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await page.getByRole("radio", { name: new RegExp(workspace) }).check();
  await page.getByRole("button", { name: "Open dashboard" }).click();
}

async function addSupplier(page: Page, name: string, type: string) {
  await page.getByRole("button", { name: "Add supplier", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Add supplier" });
  await dialog.getByLabel(/^Business name/).fill(name);
  await dialog.getByLabel(/^Supplier type/).selectOption({ label: type });
  await dialog
    .getByRole("button", { name: "Add supplier", exact: true })
    .click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("row", { name: new RegExp(name) })).toContainText(
    type,
  );
}

async function addStockItem(
  page: Page,
  name: string,
  category: string,
  unit: string,
  openingStock = "0",
) {
  await page
    .getByRole("button", { name: "Add stock item", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^Item name/).fill(name);
  await dialog.getByLabel(/^Category/).selectOption(category);
  await dialog.getByLabel(/^Unit/).fill(unit);
  await dialog.getByLabel(/^Opening stock/).fill(openingStock);
  await dialog.getByLabel(/^Reorder level/).fill("3");
  await dialog
    .getByRole("button", { name: "Add stock item", exact: true })
    .click();
  await expect(dialog).toBeHidden();
  await expect(
    page.getByRole("rowheader", { name: new RegExp(name) }),
  ).toBeVisible();
}

async function enterMovement(
  page: Page,
  item: string,
  type: string,
  quantity: string,
) {
  await page
    .getByRole("button", { name: "Record movement for " + item, exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^Movement type/).selectOption(type);
  await dialog.getByLabel(/^Quantity/).fill(quantity);
  return dialog;
}

test("a manager tracks supplied stock and its movement history by outlet", async ({
  page,
}) => {
  const bakery = "Kubwa Bakes";
  const grocer = "Karu Produce";
  const item = "Millet flour";
  await page.goto("/vendor/sign-in");
  await verifyAndOpen(page, "Wuse 2");
  const nav = page.getByRole("navigation", { name: "Vendor navigation" });
  await nav.getByRole("link", { name: "Suppliers", exact: true }).click();
  await addSupplier(page, bakery, "Resale food vendor");
  await addSupplier(page, grocer, "Kitchen supplier");
  await nav.getByRole("link", { name: "Inventory", exact: true }).click();
  await addStockItem(page, item, "ingredient", "kg");
  const row = page.getByRole("row", { name: new RegExp(item) });
  const dialog = await enterMovement(page, item, "received", "8.5");
  const save = dialog.getByRole("button", {
    name: "Record movement",
    exact: true,
  });
  await dialog.getByLabel(/^Supplier/).selectOption({ label: grocer });
  await save.click();
  await expect(dialog).toBeHidden();
  await expect(row).toContainText("8.5");
  await enterMovement(page, item, "used", "4");
  await expect(dialog.getByRole("option", { name: /sold/i })).toHaveCount(0);
  await save.click();
  await expect(dialog).toBeHidden();
  await expect(row).toContainText("4.5");
  await enterMovement(page, item, "waste", "2");
  await dialog.getByLabel(/^Note/).fill("Torn bag");
  await save.click();
  await expect(dialog).toBeHidden();
  await expect(row).toContainText("2.5");
  await expect(row).toContainText(/low/i);
  await enterMovement(page, item, "used", "3");
  await save.click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.reload();
  await expect(row).toContainText("2.5");
  await page
    .getByRole("tab", { name: "Movement history", exact: true })
    .click();
  const history = page
    .getByRole("table", { name: "Stock movement history" })
    .getByRole("row", { name: new RegExp(item) });
  await expect(history).toHaveCount(3);
  await expect(history.filter({ hasText: grocer })).toContainText("8.5");
  await expect(history.filter({ hasText: "Torn bag" })).toContainText("−2 kg");

  await page.goto("/vendor/sign-up");
  const next = page.getByRole("button", { name: "Continue", exact: true });
  await next.click();
  await page.getByRole("radio", { name: "Management", exact: true }).check();
  await next.click();
  await page.getByLabel(/^Business name/).fill("Marina Kitchen");
  await verifyAndOpen(page, "Marina Kitchen");
  await nav.getByRole("link", { name: "Inventory", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Kitchen inventory", level: 1 }),
  ).toBeVisible();
  await expect(row).toHaveCount(0);
  await nav.getByRole("link", { name: "Suppliers", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your suppliers", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("row", { name: new RegExp(bakery + "|" + grocer) }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: /^Switch workspace,/ }).click();
  await page
    .getByRole("dialog", { name: "Switch workspace" })
    .getByRole("button", { name: /Wuse 2/ })
    .click();
  await expect(
    page.getByRole("row", { name: new RegExp(bakery) }),
  ).toBeVisible();
  await nav.getByRole("link", { name: "Inventory", exact: true }).click();
  await expect(row).toContainText("2.5");
  await page.getByRole("button", { name: /^Account menu/ }).click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL("/vendor/sign-in");
  await verifyAndOpen(page, "Wuse 2");
  await nav.getByRole("link", { name: "Inventory", exact: true }).click();
  await expect(row).toContainText("2.5");
});

test("sales deduct resale snacks and receipts retain an archived vendor's name", async ({
  page,
}) => {
  const vendor = "Utako Pie Shop";
  const item = "Mini chicken pies";
  await page.goto("/vendor/sign-in");
  await verifyAndOpen(page, "Wuse 2");
  const navigation = page.getByRole("navigation", {
    name: "Vendor navigation",
  });
  await navigation
    .getByRole("link", { name: "Suppliers", exact: true })
    .click();
  await addSupplier(page, vendor, "Resale food vendor");
  await navigation
    .getByRole("link", { name: "Inventory", exact: true })
    .click();
  await addStockItem(page, item, "resale", "pieces", "2");
  const dialog = await enterMovement(page, item, "received", "12");
  await dialog.getByLabel(/^Supplier/).selectOption({ label: vendor });
  const save = dialog.getByRole("button", {
    name: "Record movement",
    exact: true,
  });
  await save.click();
  await expect(dialog).toBeHidden();
  await enterMovement(page, item, "sold", "4");
  await save.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("row", { name: new RegExp(item) })).toContainText(
    "10 pieces",
  );
  await navigation
    .getByRole("link", { name: "Suppliers", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Archive " + vendor, exact: true })
    .click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Archive supplier" })
    .click();
  await expect(page.getByRole("row", { name: new RegExp(vendor) })).toHaveCount(
    0,
  );
  await navigation
    .getByRole("link", { name: "Inventory", exact: true })
    .click();
  await enterMovement(page, item, "received", "1");
  await expect(
    dialog.getByRole("option", { name: vendor, exact: true }),
  ).toHaveCount(0);
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await page
    .getByRole("tab", { name: "Movement history", exact: true })
    .click();
  const history = page.getByRole("table", { name: "Stock movement history" });
  await expect(
    history
      .getByRole("row", { name: new RegExp(item) })
      .filter({ hasText: "Opening balance" }),
  ).toContainText("+2 pieces");
  await expect(
    history.getByRole("row", { name: new RegExp(vendor) }),
  ).toContainText("+12 pieces");
  await expect(
    history
      .getByRole("row", { name: new RegExp(item) })
      .filter({ hasText: /Sold/i }),
  ).toContainText("−4 pieces");
  await page.setViewportSize({ width: 320, height: 780 });
  await expect(
    page.getByRole("tab", { name: "Stock on hand" }),
  ).toBeInViewport();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page
    .getByRole("combobox", { name: "Vendor navigation" })
    .selectOption("suppliers");
  await expect(
    page.getByRole("heading", { name: "Supplier directory" }),
  ).toBeVisible();
  await page
    .getByRole("combobox", { name: "Supplier status" })
    .selectOption("archived");
  await expect(
    page.getByRole("row", { name: new RegExp(vendor) }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page
    .getByRole("button", { name: "Restore " + vendor, exact: true })
    .click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Restore supplier", exact: true })
    .click();
  await expect(
    page.getByRole("combobox", { name: "Supplier status" }),
  ).toHaveValue("active");
  await expect(
    page.getByRole("button", { name: "Edit " + vendor, exact: true }),
  ).toBeVisible();
});
