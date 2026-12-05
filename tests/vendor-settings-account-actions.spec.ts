import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { PREVIEW_CODE } from "../lib/vendor-auth-types";

async function openSettings(page: Page, outlet: "Wuse 2" | "Gwarinpa") {
  await page.goto("/vendor/sign-in");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await page
    .getByRole("textbox", { name: "Verification code" })
    .fill(PREVIEW_CODE);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  if (outlet === "Gwarinpa") {
    await page.getByRole("button", { name: /^Switch workspace,/ }).click();
    await page
      .getByRole("dialog", { name: "Switch workspace" })
      .getByRole("button", { name: /Gwarinpa/ })
      .click();
  }
  await expect(
    page.getByRole("button", { name: /^Switch workspace,/ }),
  ).toHaveAccessibleName(new RegExp(outlet));
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("link", { name: /Account settings/ }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Account settings" }),
  ).toBeVisible();
}

test("a manager can cancel deletion or confirm it for their own preview account", async ({
  page,
  browser,
  baseURL,
}) => {
  await openSettings(page, "Wuse 2");
  await page.setViewportSize({ width: 320, height: 780 });
  const signOut = page.getByRole("button", { name: "Sign out", exact: true });
  const remove = page.getByRole("button", {
    name: "Delete account",
    exact: true,
  });
  const dialog = page.getByRole("alertdialog", {
    name: "Delete your vendor account?",
  });
  const confirm = dialog.getByRole("button", {
    name: "Delete account",
    exact: true,
  });
  const businessName = dialog.getByRole("textbox", { name: /Business name/i });

  await expect(signOut).toBeVisible();
  await expect(signOut).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await remove.click();
  await expect(dialog).toHaveAccessibleDescription(/\S/);
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 780 });
    await expect(dialog).toBeInViewport({ ratio: 1 });
    const accessibility = await new AxeBuilder({ page })
      .include('[role="alertdialog"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(accessibility.violations).toEqual([]);
  }
  await expect(confirm).toBeDisabled();
  await businessName.fill("Some other business");
  await expect(confirm).toBeDisabled();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await expect(remove).toBeFocused();

  const otherAccount = await browser.newPage({ baseURL });
  try {
    await openSettings(otherAccount, "Gwarinpa");
    await remove.click();
    await expect(businessName).toHaveValue("");
    await businessName.fill("Mama’s Kitchen");
    await expect(confirm).toBeEnabled();
    await confirm.click();
    await expect(page).toHaveURL(/\/vendor\/sign-in\?account=deleted$/);
    await expect(
      page.getByText("Your vendor account has been deleted.", { exact: true }),
    ).toBeVisible();
    await page.goto("/vendor/dashboard");
    await expect(page).toHaveURL(/\/vendor\/sign-in$/);
    await otherAccount.reload();
    await expect(
      otherAccount.getByRole("heading", { level: 1, name: "Account settings" }),
    ).toBeVisible();
  } finally {
    await otherAccount.close();
  }
});

test("a previous management workspace cannot confirm deletion after switching to an order desk", async ({
  page,
  context,
}) => {
  await openSettings(page, "Wuse 2");
  await page
    .getByRole("button", { name: "Delete account", exact: true })
    .click();
  const dialog = page.getByRole("alertdialog", {
    name: "Delete your vendor account?",
  });
  await dialog
    .getByRole("textbox", { name: /Business name/i })
    .fill("Mama’s Kitchen");

  const current = await context.newPage();
  await current.goto("/vendor/settings");
  await current.getByRole("button", { name: /^Switch workspace,/ }).click();
  await current
    .getByRole("dialog")
    .getByRole("button", { name: /Gwarinpa/ })
    .click();
  await expect(
    current.getByRole("button", { name: /^Switch workspace,/ }),
  ).toHaveAccessibleName(/Gwarinpa/);
  await expect(
    current.getByRole("button", { name: "Delete account", exact: true }),
  ).toHaveCount(0);

  await dialog
    .getByRole("button", { name: "Delete account", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText(/workspace changed/i);
  await current.reload();
  await expect(
    current.getByRole("heading", { level: 1, name: "Account settings" }),
  ).toBeVisible();
  const signOut = current.getByRole("button", {
    name: "Sign out",
    exact: true,
  });
  await signOut.click();
  await expect(current).toHaveURL(/\/vendor\/sign-in$/);
});
