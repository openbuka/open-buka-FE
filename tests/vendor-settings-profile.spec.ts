import { expect, test } from "@playwright/test";
import { PREVIEW_CODE } from "../lib/vendor-auth-types";

test.beforeEach(async ({ page }) => {
  await page.goto("/vendor/sign-in");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await page
    .getByRole("textbox", { name: "Verification code" })
    .fill(PREVIEW_CODE);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await page.getByRole("radio", { name: /Wuse 2/ }).check();
  await page.getByRole("button", { name: "Open dashboard" }).click();
  const account = page.getByRole("button", { name: "Account menu" });
  await account.click();
  await page.getByRole("link", { name: /Account settings for/ }).click();
});

test("profile edits and photo changes appear across the vendor workspace", async ({
  page,
}) => {
  const account = page.getByRole("button", { name: "Account menu" });
  const profile = page.getByRole("tabpanel", { name: "Profile" });
  const firstName = profile.getByLabel(/^First name/);
  const lastName = profile.getByLabel(/^Last name/);
  await expect(firstName).toHaveValue("Amina");
  await expect(page.getByLabel("Account ID")).toHaveJSProperty(
    "readOnly",
    true,
  );
  await firstName.fill("Ada");
  const save = page.getByRole("button", { name: "Save changes", exact: true });
  await save.click();
  await expect(lastName).toBeFocused();
  await expect(firstName).toHaveValue("Ada");
  await lastName.fill("Eze");
  await page.getByLabel(/^Contact email/).fill("ada@example.test");
  await page.getByLabel(/^Mobile number/).fill("+234 801 234 5678");
  await page.getByLabel("Gender").selectOption("Female");
  await page.getByLabel("Tax identification number").fill("1234567");
  await page.getByLabel(/^Tax identification country/).selectOption("Nigeria");
  await page.getByLabel("Residential address").fill("Wuse, Abuja");
  await save.click();
  await expect(page.getByText("Profile saved.", { exact: true })).toBeVisible();
  await expect(account.getByText("Ada Eze", { exact: true })).toBeVisible();

  const photo = profile.getByRole("region", { name: "Profile photo" });
  const camera = photo.getByRole("button", { name: "Choose profile photo" });
  await expect(photo.getByRole("button")).toHaveCount(1);
  const picker = page.waitForEvent("filechooser");
  await camera.click();
  await (
    await picker
  ).setFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Image required"),
  });
  await expect(
    page.getByText("Choose a JPG, PNG or WebP image."),
  ).toBeVisible();
  const file = photo.getByLabel("Profile photo file");
  await file.setInputFiles("public/icons/icon-192.png");
  const savePhoto = photo.getByRole("button", {
    name: "Save photo",
    exact: true,
  });
  await expect(savePhoto).toBeFocused();
  await photo.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(camera).toBeFocused();
  await expect(photo.getByRole("button")).toHaveCount(1);
  await file.setInputFiles("public/icons/icon-192.png");
  await savePhoto.click();
  await expect(page.getByText("Profile photo updated.")).toBeVisible();
  const headerPhoto = account.locator('img[src^="data:image/webp;base64,"]');
  await expect(headerPhoto).toHaveCount(1);
  await page.reload();
  await expect(firstName).toHaveValue("Ada");
  await expect(lastName).toHaveValue("Eze");
  await expect(profile.getByLabel("Residential address")).toHaveValue(
    "Wuse, Abuja",
  );
  await expect(headerPhoto).toHaveCount(1);
  await expect(photo.getByRole("button")).toHaveCount(1);
  await page
    .getByRole("navigation", { name: "Vendor navigation" })
    .getByRole("link", { name: "Dashboard" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ada");
});

test("unsaved settings drafts survive tab navigation and browser Back", async ({
  page,
}) => {
  const firstName = page.getByRole("textbox", { name: /^First name/ });
  const notifications = page.getByRole("tab", { name: "Notifications" });
  const newOrders = page.getByRole("checkbox", {
    name: "New orders",
    exact: true,
  });
  await firstName.fill("Ijeoma");
  await notifications.click();
  await expect(page).toHaveURL("/vendor/settings/notifications");
  await newOrders.uncheck();
  await page.getByRole("tab", { name: "Password" }).click();
  await expect(page).toHaveURL("/vendor/settings/password");
  await page.goBack();
  await expect(page).toHaveURL("/vendor/settings/notifications");
  await expect(newOrders).not.toBeChecked();
  await page.getByRole("tab", { name: "Profile" }).click();
  await expect(page).toHaveURL("/vendor/settings");
  await expect(firstName).toHaveValue("Ijeoma");
  await page.getByRole("button", { name: "Discard changes" }).click();
  await expect(firstName).toHaveValue("Amina");
});

test("the mobile number keeps its calling code when saved, pasted and restored", async ({
  page,
  context,
}) => {
  const country = page.getByRole("combobox", { name: "Country calling code" });
  const mobile = page.getByRole("textbox", { name: /^Mobile number/ });
  const phone = page
    .getByRole("tabpanel", { name: "Profile" })
    .locator('input[type="hidden"][name="phone"]');
  const save = page.getByRole("button", { name: "Save changes", exact: true });
  const discard = page.getByRole("button", { name: "Discard changes" });

  await expect(country).toHaveValue("NG");
  await expect(mobile).toHaveValue("");
  await page.getByLabel(/^Last name/).fill("Musa");
  await mobile.fill("0801 234 5678");
  await expect(phone).toHaveValue("+2348012345678");

  await country.selectOption("GB");
  await mobile.fill("07400 123456");
  await expect(phone).toHaveValue("+447400123456");
  await save.click();
  await expect(page.getByText("Profile saved.", { exact: true })).toBeVisible();
  await page.reload();
  await expect(country).toHaveValue("GB");
  await expect(phone).toHaveValue("+447400123456");
  const savedNumber = await mobile.inputValue();
  expect(savedNumber.replace(/\D/g, "")).toMatch(/^0?7400123456$/);

  await mobile.fill("12");
  await save.click();
  await expect(mobile).toHaveAttribute("aria-invalid", "true");
  await expect(mobile).toBeFocused();
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.evaluate(() => navigator.clipboard.writeText("+33 6 12 34 56 78"));
  await mobile.fill("");
  await mobile.press("ControlOrMeta+v");
  await expect(country).toHaveValue("FR");
  await expect(phone).toHaveValue("+33612345678");

  await discard.click();
  await expect(country).toHaveValue("GB");
  await expect(mobile).toHaveValue(savedNumber);
  await expect(phone).toHaveValue("+447400123456");
});
