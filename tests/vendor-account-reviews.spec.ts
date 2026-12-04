import { expect, test, type Page } from "@playwright/test";
import { PREVIEW_CODE } from "../lib/vendor-auth-types";
import { getPreviewStoreReviews } from "../lib/vendor-reviews";

async function openWorkspace(page: Page, outlet: RegExp) {
  await page.getByRole("button", { name: "Continue with email" }).click();
  await page
    .getByRole("textbox", { name: "Verification code" })
    .fill(PREVIEW_CODE);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await page.getByRole("radio", { name: outlet }).check();
  await page.getByRole("button", { name: "Open dashboard" }).click();
}

async function openReviews(page: Page) {
  await page.getByRole("button", { name: /^Account menu/ }).click();
  await page.getByRole("link", { name: /Account settings for/ }).click();
  await page.getByRole("tab", { name: "Reviews", exact: true }).click();
  await expect(page).toHaveURL("/vendor/settings/reviews");
}

async function expectOutletReviews(page: Page, workspaceId: string) {
  const reviews = getPreviewStoreReviews(workspaceId);
  const list = page.getByRole("list", {
    name: "Customer ratings and comments",
  });
  const rows = list.getByRole("listitem");
  await expect(rows).toHaveCount(reviews.length);
  for (const [index, review] of reviews.entries()) {
    const row = rows.nth(index);
    await expect(row.getByText(review.author, { exact: true })).toBeVisible();
    await expect(
      row.getByRole("img", { name: `${review.rating} out of 5 stars` }),
    ).toBeVisible();
    if (review.comment) {
      await expect(
        row.getByText(review.comment, { exact: true }),
      ).toBeVisible();
    } else {
      await expect(row.getByRole("paragraph")).toHaveCount(0);
    }
  }
}

test("account reviews show every rating for the selected outlet across switches and reloads", async ({
  page,
}) => {
  await page.goto("/vendor/sign-in");
  await openWorkspace(page, /Wuse 2/);
  await openReviews(page);

  const panel = page.getByRole("region", { name: "Customer reviews" });
  await expect(panel.getByText("5 ratings · 4 comments")).toBeVisible();
  await expect(panel.getByText("4.2", { exact: true })).toBeVisible();
  await expectOutletReviews(page, "restaurant-wuse");

  const account = page.getByRole("button", {
    name: /^Account menu for Amina\b/,
  });
  const accountName = account.getByText("Amina", { exact: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(accountName).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(account).toBeVisible();
  await expect(accountName).toBeHidden();

  await page.getByRole("button", { name: /^Switch workspace,/ }).click();
  await page
    .getByRole("dialog", { name: "Switch workspace" })
    .getByRole("button", { name: /Gwarinpa/ })
    .click();
  await expect(panel.getByText("Mama’s Kitchen · Gwarinpa")).toBeVisible();
  await expect(panel.getByText("2 ratings · 2 comments")).toBeVisible();
  await expect(panel.getByText("4.5", { exact: true })).toBeVisible();
  await expectOutletReviews(page, "restaurant-gwarinpa");

  await page.reload();
  await expect(page.getByRole("tab", { name: "Reviews" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expectOutletReviews(page, "restaurant-gwarinpa");
});

test("a newly registered store with the same business name has its own empty review history", async ({
  page,
}) => {
  await page.goto("/vendor/sign-up");
  const next = page.getByRole("button", { name: "Continue", exact: true });
  await next.click();
  await page.getByRole("radio", { name: "Management", exact: true }).check();
  await next.click();
  await page
    .getByRole("textbox", { name: "Business name" })
    .fill("Mama’s Kitchen");
  await openWorkspace(page, /Main outlet/);
  await openReviews(page);

  const panel = page.getByRole("region", { name: "Customer reviews" });
  await expect(panel.getByText("Mama’s Kitchen · Main outlet")).toBeVisible();
  await expect(
    panel.getByRole("heading", { name: "No ratings yet" }),
  ).toBeVisible();
  await expect(panel.getByRole("listitem")).toHaveCount(0);
});
