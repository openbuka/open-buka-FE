import { expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { PREVIEW_CODE } from "../lib/vendor-auth-types";
import { test, signIn, submitCredentials } from "./fixtures/admin-app";

// Share the temporary server across this suite.
test.describe.configure({ mode: "default" });

test("admin pages require a separate session and sign-out revokes it", async ({
  page,
  adminApp,
  browser,
}) => {
  for (const path of [
    "dashboard",
    "applications",
    "vendors",
    "vendors/unlisted-kitchen",
    "users",
    "users/admin/" + "0".repeat(32),
    "activity",
    "settings",
  ]) {
    await page.goto(adminApp.origin + "/admin/" + path);
    await expect(page).toHaveURL(adminApp.origin + "/admin/sign-in");
  }
  await page.getByRole("textbox", { name: "Work email" }).fill(adminApp.email);
  await page
    .getByLabel(/^Password/)
    .filter({ visible: true })
    .fill("incorrect-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(adminApp.origin + "/admin/sign-in");
  await signIn(page, adminApp);
  const previousSession = await page.context().storageState();
  await page.setViewportSize({ width: 320, height: 800 });
  const navigation = page.getByRole("navigation", { name: "Admin navigation" });
  for (const [menu, title] of [
    ["Applications", "Vendor applications"],
    ["Vendors", "Vendor directory"],
    ["Users", "User management"],
    ["Activity", "Activity log"],
    ["Dashboard", "Admin dashboard"],
  ]) {
    const link = navigation.getByRole("link", { name: menu, exact: true });
    await link.click();
    await expect(
      page.getByRole("heading", { name: title, exact: true, level: 1 }),
    ).toBeVisible();
    await expect(link).toHaveAttribute("aria-current", "page");
    const breadcrumb = page
      .getByRole("banner")
      .getByRole("navigation", { name: "Breadcrumb" });
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(menu);
    const navGlyph = await link.locator("svg").innerHTML();
    expect(
      await page.getByRole("banner").locator("svg").first().innerHTML(),
    ).toBe(navGlyph);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
  const account = page.getByRole("button", { name: /^Account menu/ });
  const menu = page.getByRole("dialog", { name: "Account menu" });
  await expect(menu).toBeHidden();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeHidden();
  await expect(page.getByText(adminApp.email, { exact: true })).toBeHidden();
  await account.focus();
  await page.keyboard.press("Enter");
  await expect(menu.getByText(adminApp.email, { exact: true })).toBeVisible();
  await expect(menu.getByText("Administrator", { exact: true })).toBeVisible();
  await expect(
    menu.getByRole("link", { name: "Account settings" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(account).toBeFocused();
  await account.click();
  await menu.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(adminApp.origin + "/admin/sign-in");
  const oldTab = await browser.newContext({ storageState: previousSession });
  try {
    const stale = await oldTab.newPage();
    await stale.goto(adminApp.origin + "/admin/applications");
    await expect(stale).toHaveURL(adminApp.origin + "/admin/sign-in");
  } finally {
    await oldTab.close();
  }
});

test("a verified vendor registration can be reviewed with a persistent decision and audit history", async ({
  page,
  adminApp,
}) => {
  const businessName = "Market Kitchen " + randomUUID().slice(0, 8);
  await page.goto(adminApp.origin + "/vendor/sign-up");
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
  await expect(page).toHaveURL(adminApp.origin + "/vendor/dashboard");

  await page.goto(adminApp.origin + "/admin/applications");
  await expect(page).toHaveURL(adminApp.origin + "/admin/sign-in");
  await signIn(page, adminApp);
  const nav = page.getByRole("navigation", { name: "Admin navigation" });
  await page.getByRole("link", { name: new RegExp(businessName) }).click();
  const dialog = page.getByRole("dialog", { name: businessName });
  await dialog.getByRole("button", { name: "Start review" }).click();
  await expect(dialog).toBeHidden();
  await nav.getByRole("link", { name: "Applications", exact: true }).click();
  const search = page.getByRole("searchbox", { name: "Search applications" });
  const row = page.getByRole("row", { name: new RegExp(businessName) });
  await search.fill("An unrelated business");
  await expect(row).toHaveCount(0);
  await search.fill(businessName);
  await expect(row).toContainText("In review");
  await row.getByRole("button", { name: "Review " + businessName }).click();
  await dialog.getByRole("button", { name: "Decline application" }).click();
  await expect(dialog.getByRole("alert")).toContainText(/note/i);
  await dialog.getByLabel("Review note").fill("Business details checked.");
  await dialog.getByRole("button", { name: "Approve application" }).click();
  await expect(row).toContainText("Approved");
  await page.reload();
  await expect(row).toContainText("Approved");
  const status = page.getByRole("combobox", { name: "Application status" });
  await status.selectOption("submitted");
  await expect(row).toHaveCount(0);
  await status.selectOption("approved");
  await expect(row).toBeVisible();
  await nav.getByRole("link", { name: "Activity", exact: true }).click();
  await expect(
    page.getByText("Business details checked.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(businessName, { exact: true }).first(),
  ).toBeVisible();
  const actionFilters = page.getByRole("navigation", {
    name: "Filter review actions",
  });
  await actionFilters.getByRole("link", { name: /^Approved/ }).click();
  const historySearch = page.getByRole("search", { name: "Review history" });
  await historySearch.getByRole("searchbox").fill("Business details checked");
  await historySearch
    .getByRole("button", { name: "Search", exact: true })
    .click();
  await expect(page).toHaveURL(/action=approved/);
  await expect(
    page.getByRole("link", { name: businessName, exact: true }),
  ).toHaveCount(1);
  await actionFilters.getByRole("link", { name: /^Declined/ }).click();
  await expect(
    page.getByRole("heading", { name: "No matching activity" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(adminApp.origin + "/admin/activity");
  await nav.getByRole("link", { name: "Dashboard", exact: true }).click();
  await page.getByRole("link", { name: "7 days", exact: true }).click();
  await expect(page).toHaveURL(adminApp.origin + "/admin/dashboard?days=7");
  const metrics = page.getByRole("group", { name: "Activity metric" });
  await expect(
    metrics.getByRole("button", { name: /Applications submitted\s*1$/ }),
  ).toBeVisible();
  await metrics.getByRole("button", { name: /Review actions\s*2$/ }).click();
  await expect(
    page.getByRole("img", { name: /Review actions by day.*Total 2\./ }),
  ).toBeVisible();
  await page.getByText("Daily values", { exact: true }).click();
  const table = page.getByRole("table", { name: /Daily activity/ });
  await expect(table.locator("tbody tr")).toHaveCount(7);
  await nav.getByRole("link", { name: "Vendors", exact: true }).click();
  const outlet = page.getByRole("row", { name: new RegExp(businessName) });
  await expect(outlet).toContainText("Draft");
  const visibility = page.getByRole("combobox", { name: "Listing visibility" });
  await visibility.selectOption("published");
  await expect(outlet).toHaveCount(0);
  await visibility.selectOption("draft");
  await expect(outlet).toBeVisible();
  await outlet
    .getByRole("link", { name: "View details for " + businessName })
    .click();
  await expect(
    page.getByRole("heading", { name: businessName, exact: true }),
  ).toBeVisible();
  for (const section of [
    "Vendor account",
    "Store details",
    "Store menu",
    "Opening hours",
  ]) {
    await expect(
      page.getByRole("heading", { name: section, exact: true }),
    ).toBeVisible();
  }
  await expect(
    page.getByRole("link", { name: "Manage account" }),
  ).toHaveAttribute("href", /^\/admin\/users\/vendor\/[a-f0-9]{32}$/);
  await page.setViewportSize({ width: 320, height: 800 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.goto(adminApp.origin + "/vendor/settings");
  await expect(
    page.getByRole("heading", { name: "Vendor application" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("complementary", { name: "Workspace settings" })
      .getByText("Business details checked.", { exact: true }),
  ).toBeVisible();
});

test("administrators can find users and suspend and restore another administrator", async ({
  page,
  browser,
  adminApp,
}) => {
  const member = adminApp.createAccount();
  const other = await browser.newPage();
  try {
    await signIn(other, member);
    await signIn(page, adminApp);
    const usersLink = page
      .getByRole("navigation", { name: "Admin navigation" })
      .getByRole("link", { name: "Users", exact: true });
    await usersLink.click();
    const search = page.getByLabel("Search users", { exact: true });
    const apply = page.getByRole("button", { name: "Apply filters" });
    const memberLink = page.getByRole("link", {
      name: "Manage " + member.email,
      exact: true,
    });
    const ownLink = page.getByRole("link", {
      name: "Manage " + adminApp.email,
      exact: true,
    });
    await search.fill(adminApp.email);
    await apply.click();
    await expect(memberLink).toHaveCount(0);
    await ownLink.click();
    await expect(
      page.getByRole("heading", {
        name: "User details",
        exact: true,
        level: 1,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByRole("link", { name: "Account settings" }),
    ).toHaveAttribute("href", "/admin/settings");
    await expect(
      page.getByRole("button", { name: "Suspend access" }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Delete user" })).toHaveCount(
      0,
    );

    await usersLink.click();
    await search.fill(member.email);
    await apply.click();
    await expect(
      page
        .getByRole("navigation", { name: "Filter by account status" })
        .getByRole("link", { name: "All users 1", exact: true }),
    ).toBeVisible();
    await expect(ownLink).toHaveCount(0);
    await memberLink.click();
    const suspend = page.getByRole("button", {
      name: "Suspend access",
      exact: true,
    });
    const restore = page.getByRole("button", {
      name: "Reactivate access",
      exact: true,
    });
    const confirmation = page.getByRole("alertdialog");
    await suspend.click();
    await confirmation
      .getByRole("button", { name: "Suspend access", exact: true })
      .click();
    await expect(restore).toBeVisible();
    await other.reload();
    await expect(other).toHaveURL(adminApp.origin + "/admin/sign-in");
    await submitCredentials(other, member);
    await expect(other.getByRole("alert")).toBeVisible();

    await page.reload();
    await restore.click();
    await confirmation
      .getByRole("button", { name: "Reactivate access", exact: true })
      .click();
    await expect(suspend).toBeVisible();
    await other.goto(member.origin + "/admin/users");
    await expect(other).toHaveURL(member.origin + "/admin/sign-in");
    await signIn(other, member);
  } finally {
    await other.close();
  }
});

test("an admin can update their profile, login email and password", async ({
  page,
  browser,
  adminApp,
}) => {
  const original = adminApp.createAccount();
  const updated = {
    origin: original.origin,
    email: randomUUID() + "@example.test",
    password: randomUUID(),
  };
  await signIn(page, original);
  const account = page.getByRole("button", { name: /^Account menu/ });
  const menu = page.getByRole("dialog", { name: "Account menu" });
  await account.click();
  const profile = menu.getByRole("link", {
    name: "Account settings",
    exact: true,
  });
  await expect(profile).toHaveAttribute("href", "/admin/settings");
  await profile.click();
  await expect(page).toHaveURL(original.origin + "/admin/settings");
  await expect(menu).toBeHidden();
  await account.click();
  await expect(profile).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  expect(
    await page.getByRole("banner").locator("svg").first().innerHTML(),
  ).toBe(await account.locator("svg").first().innerHTML());
  const activePanel = page.getByRole("tabpanel");
  const name = activePanel.locator("input[name=name]");
  const email = activePanel.locator("input[name=email]");
  const current = activePanel.locator("input[name=currentPassword]");
  const save = page.getByRole("button", { name: "Save profile", exact: true });
  await expect(email).toHaveValue(original.email);
  await expect(current).toBeHidden();
  await name.fill("Amina Musa");
  await save.click();
  await expect(
    page.getByRole("status").filter({ hasText: "Profile saved." }),
  ).toBeVisible();
  await page.reload();
  await expect(name).toHaveValue("Amina Musa");
  await expect(account).toHaveAccessibleName("Account menu for Amina Musa");
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(account.getByText("Amina Musa")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(account.getByText("Amina Musa")).toBeHidden();
  await account.click();
  await expect(menu.getByText("Amina Musa")).toBeVisible();
  await page.keyboard.press("Escape");

  await email.fill(updated.email);
  await current.fill("incorrect-password");
  await save.click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.reload();
  await expect(email).toHaveValue(original.email);
  await email.fill(updated.email);
  await current.fill(original.password);
  await save.click();
  await expect(
    page.getByRole("status").filter({ hasText: "Profile saved." }),
  ).toBeVisible();
  await page.reload();
  await expect(email).toHaveValue(updated.email);

  const other = await browser.newPage();
  try {
    await signIn(other, { ...updated, password: original.password });
    await page.getByRole("tab", { name: "Password", exact: true }).click();
    const change = page.getByRole("button", {
      name: "Change password",
      exact: true,
    });
    const newPassword = activePanel.locator("input[name=newPassword]");
    const confirmPassword = activePanel.locator("input[name=confirmPassword]");
    await current.fill("incorrect-password");
    await newPassword.fill(updated.password);
    await confirmPassword.fill(updated.password);
    await change.click();
    await expect(page.getByRole("alert")).toBeVisible();
    await current.fill(original.password);
    await newPassword.fill(updated.password);
    await confirmPassword.fill(updated.password);
    await change.click();
    await expect(
      page.getByRole("status").filter({ hasText: "Password changed." }),
    ).toBeVisible();
    await other.reload();
    await expect(other).toHaveURL(updated.origin + "/admin/sign-in");
  } finally {
    await other.close();
  }

  await account.click();
  await menu.getByRole("button", { name: "Sign out", exact: true }).click();
  await submitCredentials(page, original);
  await expect(page.getByRole("alert")).toBeVisible();
  await submitCredentials(page, { ...updated, password: original.password });
  await expect(page.getByRole("alert")).toBeVisible();
  await signIn(page, updated);
  await account.click();
  await profile.click();
  await expect(name).toHaveValue("Amina Musa");
});

for (const kind of ["admin", "vendor", "foodie"] as const) {
  test(`administrators can create, edit and delete ${kind} accounts`, async ({
    page,
    browser,
    adminApp,
  }) => {
    const key = randomUUID().slice(0, 8);
    const name = `Directory ${kind} ${key}`;
    const email = `${kind}-${key}@example.test`;
    const newName = `Updated ${kind} ${key}`;
    const newEmail = `updated-${email}`;
    const business = `Kitchen ${key}`;
    const password = randomUUID();
    await signIn(page, adminApp);
    await page
      .getByRole("navigation", { name: "Admin navigation" })
      .getByRole("link", { name: "Users", exact: true })
      .click();
    await page.getByRole("button", { name: "Add user" }).click();
    const add = page.getByRole("dialog", { name: "Add user" });
    await add
      .getByRole("combobox", { name: /Account type/ })
      .selectOption(kind);
    await add.getByLabel(/^Display name/).fill(name);
    await add.getByLabel(/^Email address/).fill(email);
    if (kind === "vendor")
      await add.getByLabel(/^Business name/).fill(business);
    if (kind === "admin")
      await add.locator('input[name="password"]').fill(password);
    await add.getByRole("button", { name: "Add user", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/users/${kind}/[^/]+$`));
    const main = page.getByRole("main");
    await expect(
      main.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    if (kind === "vendor") {
      await expect(
        main.getByRole("link", { name: new RegExp(business) }),
      ).toBeVisible();
    }

    await main.getByRole("button", { name: "Edit user" }).click();
    const edit = page.getByRole("dialog", { name: "Edit user" });
    await edit.getByLabel(/^Display name/).fill(newName);
    await edit.getByLabel(/^Email address/).fill(newEmail);
    await edit.getByRole("button", { name: "Save changes" }).click();
    await expect(
      main.getByRole("heading", { name: newName, exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(main.getByText(newEmail, { exact: true })).toBeVisible();
    const member = kind === "admin" ? await browser.newPage() : null;
    try {
      if (member)
        await signIn(member, {
          origin: adminApp.origin,
          email: newEmail,
          password,
        });
      await main.getByRole("button", { name: "Delete user" }).click();
      const confirmation = page.getByRole("alertdialog", {
        name: "Delete user?",
      });
      await expect(confirmation).toContainText(newName);
      await confirmation.getByRole("button", { name: "Cancel" }).click();
      await expect(confirmation).toBeHidden();
      await main.getByRole("button", { name: "Delete user" }).click();
      await confirmation.getByRole("button", { name: "Delete user" }).click();
      await expect(page).toHaveURL(adminApp.origin + "/admin/users");
      await page.getByLabel("Search users", { exact: true }).fill(newEmail);
      await page.getByRole("button", { name: "Apply filters" }).click();
      await expect(
        page.getByRole("heading", { name: "No users found" }),
      ).toBeVisible();
      if (member) {
        await member.reload();
        await expect(member).toHaveURL(adminApp.origin + "/admin/sign-in");
      }
    } finally {
      await member?.close();
    }
  });
}
