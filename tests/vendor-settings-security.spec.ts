import { expect, test, type Page } from "@playwright/test";
import { PREVIEW_CODE } from "../lib/vendor-auth-types";

async function openSettings(page: Page, account: "new" | "returning") {
  await page.goto(account === "new" ? "/vendor/sign-up" : "/vendor/sign-in");
  if (account === "new") {
    const next = page.getByRole("button", { name: "Continue", exact: true });
    await next.click();
    await page.getByRole("radio", { name: "Management", exact: true }).check();
    await next.click();
    await page
      .getByRole("textbox", { name: "Business name" })
      .fill("Palm Kitchen");
  }
  await page.getByRole("button", { name: "Continue with email" }).click();
  await page
    .getByRole("textbox", { name: "Verification code" })
    .fill(PREVIEW_CODE);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await page
    .getByRole("radio", { name: account === "new" ? /Palm Kitchen/ : /Wuse 2/ })
    .check();
  await page.getByRole("button", { name: "Open dashboard" }).click();
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("link", { name: /Account settings/ }).click();
}

test("a vendor can set and change a password and use it to confirm a verification submission", async ({
  page,
}) => {
  await openSettings(page, "new");
  await expect(page.getByRole("img", { name: "Verified account" })).toHaveCount(
    0,
  );
  await page.getByRole("tab", { name: "Password" }).click();
  const passwordPanel = page.getByRole("region", { name: "Account password" });
  const newPassword = passwordPanel.getByLabel(/^New password/);
  const confirmation = passwordPanel.getByLabel(/^Confirm new password/);
  const currentPassword = passwordPanel.getByLabel(/^Current password/);
  const initial = "OpenBuka preview 081";
  const changed = "OpenBuka preview 082";
  await expect(
    passwordPanel.locator('input[type="password"]').first(),
  ).toHaveAttribute("name", "currentPassword");
  await expect(currentPassword).toBeVisible();
  await expect(currentPassword).toHaveAccessibleDescription(
    "Leave this blank when setting your first password.",
  );
  await currentPassword.fill("unexpected passphrase");
  await passwordPanel.getByRole("button", { name: "Set password" }).click();
  await expect(currentPassword).toBeFocused();
  await expect(currentPassword).toHaveAttribute("aria-invalid", "true");
  await currentPassword.fill("");
  await newPassword.fill(initial);
  await confirmation.fill("different passphrase");
  await passwordPanel.getByRole("button", { name: "Set password" }).click();
  await expect(confirmation).toHaveAttribute("aria-invalid", "true");
  await expect(confirmation).toBeFocused();
  await expect(newPassword).toHaveValue(initial);
  await confirmation.fill(initial);
  await passwordPanel.getByRole("button", { name: "Set password" }).click();
  await expect(passwordPanel.getByRole("status")).toHaveText("Password set.");
  await expect(newPassword).toHaveValue("");
  await expect(currentPassword).toHaveJSProperty("required", true);
  await newPassword.fill(changed);
  await confirmation.fill(changed);
  await passwordPanel.getByRole("button", { name: "Change password" }).click();
  await expect(passwordPanel.getByRole("alert")).toHaveText(
    "Enter your current password.",
  );
  await expect(currentPassword).toBeFocused();
  await currentPassword.fill("incorrect passphrase");
  await passwordPanel.getByRole("button", { name: "Change password" }).click();
  await expect(currentPassword).toHaveAttribute("aria-invalid", "true");
  await currentPassword.fill(initial);
  await passwordPanel.getByRole("button", { name: "Change password" }).click();
  await expect(passwordPanel.getByRole("status")).toHaveText(
    "Password changed.",
  );

  await page.getByRole("tab", { name: "Verification" }).click();
  const verification = page.getByRole("region", {
    name: "Identity verification",
  });
  await verification.getByLabel(/^Full legal name/).fill("Test Vendor");
  await verification.getByLabel(/^Document type/).selectOption("Passport");
  await verification
    .getByLabel(/^Sample identity document/)
    .setInputFiles("app/apple-icon.png");
  await verification.getByRole("checkbox").check();
  const passwordCheck = verification.getByLabel(/^Current password/);
  await passwordCheck.fill(initial);
  await verification
    .getByRole("button", { name: "Submit verification" })
    .click();
  await expect(passwordCheck).toHaveAttribute("aria-invalid", "true");
  await passwordCheck.fill(changed);
  await verification
    .getByRole("button", { name: "Submit verification" })
    .click();
  await expect(
    verification.getByText("Submitted", { exact: true }),
  ).toBeVisible();
  await expect(
    verification.getByText("Test Vendor", { exact: true }),
  ).toBeVisible();
  const reference = await verification
    .locator("dt")
    .filter({ hasText: /^Reference$/ })
    .locator("+ dd")
    .textContent();
  expect(reference?.trim()).toBeTruthy();
  await page.reload();
  await page.getByRole("tab", { name: "Verification" }).click();
  await expect(
    verification.getByText(reference!, { exact: true }),
  ).toBeVisible();
  await expect(
    verification.getByRole("button", { name: "Submit verification" }),
  ).toHaveCount(0);
  await page.getByRole("tab", { name: "Profile" }).click();
  await expect(page.getByRole("img", { name: "Verified account" })).toHaveCount(
    0,
  );
});

test("the returning account shows its verified badge and approved identity check", async ({
  page,
}) => {
  await openSettings(page, "returning");
  const photo = page.getByRole("region", { name: "Profile photo" });
  await expect(
    photo.getByRole("img", { name: "Verified account" }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Verification" }).click();
  const verification = page.getByRole("region", {
    name: "Identity verification",
  });
  await expect(
    verification.getByText("Verified", { exact: true }),
  ).toBeVisible();
  await expect(
    verification.getByRole("button", { name: "Submit verification" }),
  ).toHaveCount(0);
});

test("an invalid verification attachment can be corrected on a narrow screen", async ({
  page,
}) => {
  await openSettings(page, "new");
  await page.setViewportSize({ width: 320, height: 780 });
  await page.getByRole("tab", { name: "Verification" }).click();
  const panel = page.getByRole("region", { name: "Identity verification" });
  const file = panel.getByLabel(/^Sample identity document/);
  await panel.getByLabel(/^Full legal name/).fill("Test Applicant");
  await panel.getByLabel(/^Document type/).selectOption("National ID");
  await file.setInputFiles({
    name: "sample-document-".repeat(12) + ".txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Sample attachment"),
  });
  await panel.getByRole("button", { name: "Submit verification" }).click();
  await expect(file).toHaveAttribute("aria-invalid", "true");
  await expect(file).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await file.setInputFiles({
    name: "document.png",
    mimeType: "image/png",
    buffer: Buffer.from("Not an image"),
  });
  await panel.getByRole("checkbox").check();
  await panel.getByRole("button", { name: "Submit verification" }).click();
  await expect(file).toHaveAttribute("aria-invalid", "true");
  await file.setInputFiles("app/apple-icon.png");
  await panel.getByRole("button", { name: "Submit verification" }).click();
  await expect(panel.getByText("Submitted", { exact: true })).toBeVisible();
  await expect(
    panel.getByRole("heading", { name: "Identity verification" }),
  ).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
