import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { PREVIEW_CODE } from "../lib/vendor-auth-types";

async function verifyAndOpenWorkspace(page: Page, outlet: RegExp) {
  await page.getByRole("button", { name: "Continue with email" }).click();
  await page
    .getByRole("textbox", { name: "Verification code" })
    .fill(PREVIEW_CODE);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await page.getByRole("radio", { name: outlet }).check();
  await page.getByRole("button", { name: "Open dashboard" }).click();
}

test("analytics reconcile orders, collections, menu quantities and the exported channel", async ({
  page,
}) => {
  await page.goto("/vendor/sign-in");
  await verifyAndOpenWorkspace(page, /Wuse 2/);
  await page.getByRole("link", { name: "Analytics", exact: true }).click();
  const period = page.getByRole("group", { name: "Reporting period" });
  await period.getByRole("button", { name: "Today", exact: true }).click();
  const overview = page.getByRole("region", { name: "Outlet performance" });
  for (const value of ["₦45,800", "₦41,300", "6", "₦7,633"]) {
    await expect(overview.getByText(value, { exact: true })).toBeVisible();
  }
  const chart = page.getByRole("group", {
    name: "Order value by interval",
    exact: true,
  });
  await expect(chart.getByRole("button")).toHaveAccessibleName(
    /₦45,800.*Previous period.*₦13,000/,
  );
  const metric = page.getByRole("combobox", { name: "Trend metric" });
  await metric.selectOption({ label: "Orders" });
  await expect(
    page.getByRole("group", { name: "Orders by interval" }).getByRole("button"),
  ).toHaveAccessibleName(/, 6\. Previous period.*?, 1\./);
  await metric.selectOption({ label: "Collected payments" });
  await expect(
    page
      .getByRole("group", { name: "Collected payments by interval" })
      .getByRole("button"),
  ).toHaveAccessibleName(/₦41,300.*Previous period.*₦13,000/);

  const channel = page.getByRole("combobox", {
    name: "Filter by order channel",
  });
  await channel.selectOption({ label: "Pickup" });
  await metric.selectOption({ label: "Order value" });
  await expect(chart.getByRole("button")).toHaveAccessibleName(
    /₦17,300.*Previous period.*₦13,000/,
  );
  await channel.selectOption({ label: "Delivery" });
  await expect(chart.getByRole("button")).toHaveAccessibleName(
    /₦13,500.*Previous period.*₦0/,
  );
  const table = page.getByRole("table", { name: "Menu item performance" });
  await expect(
    table.getByRole("row", { name: /Spicy beef shawarma/ }).getByRole("cell"),
  ).toHaveText(["3", "₦13,500"]);
  const payments = page.locator('[data-slot="card"]').filter({
    has: page.getByRole("heading", { name: "Payments", exact: true }),
  });
  await expect(
    payments.locator("dl > div").filter({ hasText: "Unpaid" }),
  ).toContainText("₦4,500");
  await page
    .getByRole("combobox", { name: "Group payments by" })
    .selectOption("method");
  await expect(payments.locator("dl > div")).toHaveCount(1);
  await expect(payments.locator("dl > div")).toContainText("Card");
  await expect(payments.locator("dl > div")).toContainText("₦9,000");

  await page.getByRole("button", { name: "View data table" }).click();
  const intervals = page.getByRole("table", {
    name: "Order value by reporting interval",
  });
  await expect(intervals.getByRole("row").last()).toContainText("₦13,500");
  await expect(intervals.getByRole("row").last()).toContainText("₦0");

  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const download = await downloaded;
  expect(download.suggestedFilename()).toMatch(
    /^openbuka-analytics-restaurant-wuse-.*\.csv$/i,
  );
  const path = await download.path();
  if (!path) throw new Error("The report download has no local file");
  const contents = await readFile(path, "utf8");
  const summary = contents
    .split(/\r?\n/)
    .find(
      (line) => line.includes("Selected period") && line.includes("Overview"),
    );
  expect(summary?.replaceAll('"', "").split(",").slice(4)).toEqual([
    "Delivery",
    "2",
    "",
    "13500",
    "9000",
    "6750",
  ]);
  expect(contents).not.toContain("Tunde A.");
});

test("a paid order created at the order desk updates the outlet report", async ({
  page,
}) => {
  await page.goto("/vendor/sign-in");
  await verifyAndOpenWorkspace(page, /Wuse 2/);
  await page.getByRole("link", { name: "Orders", exact: true }).click();
  await page.getByRole("button", { name: "Create new order" }).click();
  const dialog = page.getByRole("dialog", { name: "Create new order" });
  await dialog.getByLabel(/^Customer name/).fill("Femi Jacobs");
  await dialog.getByLabel(/^Item name/).fill("Smoked fish rice");
  await dialog.getByLabel(/^Quantity/).fill("2");
  await dialog.getByLabel(/^Unit price/).fill("3000");
  await dialog.getByLabel(/^Payment/).selectOption("Transfer");
  await dialog
    .getByRole("button", { name: "Create order", exact: true })
    .click();
  await expect(dialog).toBeHidden();

  await page.getByRole("link", { name: "Analytics", exact: true }).click();
  await page
    .getByRole("group", { name: "Reporting period" })
    .getByRole("button", { name: "Today" })
    .click();
  const overview = page.getByRole("region", { name: "Outlet performance" });
  for (const value of ["₦51,800", "₦47,300", "7"]) {
    await expect(overview.getByText(value, { exact: true })).toBeVisible();
  }
  await expect(
    page.getByRole("row", { name: /Smoked fish rice/ }).getByRole("cell"),
  ).toHaveText(["2", "₦6,000"]);
});

test("the finance workspace opens an empty outlet report without order or team access", async ({
  page,
}) => {
  await page.goto("/vendor/sign-up");
  const next = page.getByRole("button", { name: "Continue", exact: true });
  await next.click();
  await page.getByRole("radio", { name: "Finance", exact: true }).check();
  await next.click();
  await page
    .getByRole("textbox", { name: "Business name", exact: true })
    .fill("Audu Foods");
  await verifyAndOpenWorkspace(page, /Audu Foods/);
  await expect(
    page.getByRole("heading", { name: "Sales analytics", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Performance report" }),
  ).toBeVisible();
  await expect(
    page.getByText("No orders in either period.", { exact: true }),
  ).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Vendor navigation" });
  await expect(
    nav.getByRole("link", { name: /^(Orders|Team|Dashboard)$/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("table", { name: "Menu item performance" }),
  ).toHaveCount(0);
  await expect(page.getByText("₦45,800", { exact: true })).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 780 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
