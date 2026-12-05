import { expect, test as base, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { PREVIEW_CODE, PREVIEW_EMAIL } from "../lib/vendor-auth-types";

const test = base.extend<{ checkBrowserErrors: void }>({
  checkBrowserErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

async function chooseBusinessAndRole(page: Page, role: string) {
  const next = page.getByRole("button", { name: "Continue", exact: true });
  await next.click();
  await page.getByRole("radio", { name: role, exact: true }).check();
  await next.click();
}

async function enterCode(page: Page, code: string) {
  await page
    .getByRole("textbox", { name: "Verification code", exact: true })
    .fill(code);
  await page.getByRole("button", { name: "Verify and continue" }).click();
}

async function openAccountSettings(page: Page) {
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("link", { name: /Account settings/i }).click();
}

const greeting = /^Good (morning|afternoon|evening)\b/;

function workspaceButton(page: Page) {
  return page.getByRole("button", { name: /^Switch workspace,/ });
}

function statusFilter(page: Page, stage: string) {
  return page
    .getByRole("group", { name: "Filter orders by status" })
    .getByRole("button", { name: new RegExp(`^${stage}\\s+\\d+$`) });
}

async function expectSectionHeader(page: Page, title: string, section: string) {
  const header = page.getByRole("banner");
  await expect(header.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(header.getByRole("heading", { name: greeting })).toHaveCount(0);
  const breadcrumb = header.getByRole("navigation", { name: "Breadcrumb" });
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(section);
  await expect(
    breadcrumb.getByRole("link", { name: "Dashboard" }),
  ).toBeVisible();
}

async function checkLayoutAndAccessibility(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    scan.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map((node) => node.target),
    })),
  ).toEqual([]);
}

test("management signs in, works with outlet data, switches to the order desk and signs out", async ({
  page,
}) => {
  await page.goto("/vendor/team");
  await expect(page).toHaveURL(/\/vendor\/sign-in$/);
  const email = page.getByRole("textbox", {
    name: "Work email address",
    exact: true,
  });
  await expect(email).toHaveValue(PREVIEW_EMAIL);
  await expect(
    page.getByRole("main").getByText("Step 01 of 02", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);
  await expect(
    page.getByRole("textbox", { name: "Business name", exact: true }),
  ).toHaveCount(0);
  await checkLayoutAndAccessibility(page);
  await email.fill("someone@example.test");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await email.fill(PREVIEW_EMAIL);
  await page.getByRole("button", { name: "Continue with email" }).click();
  await enterCode(page, "000000");
  await expect(
    page.getByRole("textbox", { name: "Verification code", exact: true }),
  ).toHaveAttribute("aria-invalid", "true");
  await enterCode(page, PREVIEW_CODE);
  await expect(page).toHaveURL("/vendor/dashboard");
  const header = page.getByRole("banner");
  await expect(header.getByRole("heading", { level: 1 })).toHaveAccessibleName(
    /Good (morning|afternoon|evening), Amina/,
  );
  await expect(
    header.getByRole("navigation", { name: "Breadcrumb" }),
  ).toHaveCount(0);
  await expect(header.locator("time")).toBeVisible();
  await expect(workspaceButton(page)).toHaveAccessibleName(/Wuse 2/);
  const accountMenu = page.getByRole("dialog", { name: "Account menu" });
  const accountButton = page.getByRole("button", { name: "Account menu" });
  const rail = page.getByRole("complementary", { name: "Vendor workspace" });
  await expect(rail.getByText("Management", { exact: true })).toHaveCount(0);
  await rail.getByRole("link", { name: "OpenBuka vendor workspace" }).focus();
  await page.keyboard.press("Tab");
  const dashboardLink = rail.getByRole("link", {
    name: "Dashboard",
    exact: true,
  });
  await expect(dashboardLink).toBeFocused();
  await expect(dashboardLink).toHaveCSS("outline-color", "rgb(200, 205, 212)");
  await accountButton.focus();
  await page.keyboard.press("Enter");
  await expect(
    accountMenu.getByText("Management", { exact: true }),
  ).toBeVisible();
  const settingsLink = accountMenu.getByRole("link", {
    name: /Account settings/,
  });
  await settingsLink.focus();
  await expect(settingsLink).toHaveCSS("outline-color", "rgb(112, 119, 130)");
  await page.keyboard.press("Escape");
  await checkLayoutAndAccessibility(page);
  const nav = page.getByRole("navigation", { name: "Vendor navigation" });
  for (const [section, title] of [
    ["Menu", "Your menu"],
    ["Inventory", "Kitchen inventory"],
    ["Suppliers", "Your suppliers"],
    ["Analytics", "Sales analytics"],
    ["Team", "Your team"],
  ]) {
    const link = nav.getByRole("link", { name: section, exact: true });
    const path = "/vendor/" + section.toLowerCase();
    await expect(link).toHaveAttribute("href", path);
    await link.click();
    await expect(page).toHaveURL(path);
    await expectSectionHeader(page, title, section);
  }
  await page.goBack();
  await expect(page).toHaveURL("/vendor/analytics");
  await expectSectionHeader(page, "Sales analytics", "Analytics");
  await page.goForward();
  await expect(page).toHaveURL("/vendor/team");
  await expectSectionHeader(page, "Your team", "Team");
  const popup = page.getByRole("dialog", { name: "Switch workspace" });
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .click();
  await expect(popup).toBeVisible();
  await expect(page).toHaveURL("/vendor/team");
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await header
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "Dashboard" })
    .click();
  await expect(page).toHaveURL("/vendor/dashboard");
  await expect(
    page.getByRole("heading", { name: "3 orders need attention" }),
  ).toBeVisible();
  const periods = page.getByRole("group", { name: "Sales period" });
  await periods.getByRole("button", { name: "This month" }).click();
  await expect(
    page.getByRole("list", { name: "Weekly order value, this month" }),
  ).toBeVisible();
  await periods.getByRole("button", { name: "This year" }).click();
  await expect(
    page.getByRole("list", { name: "Monthly order value, this year" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Review ticket #1087/ }).click();
  await expect(
    page.getByRole("heading", { name: "Order #1087" }),
  ).toBeFocused();
  await expectSectionHeader(page, "Orders", "Orders");
  const markReady = page.getByRole("button", {
    name: "Mark ready #1087",
    exact: true,
  });
  await markReady.press("Enter");
  const confirmation = page.getByRole("alertdialog", { name: /#1087/ });
  const cancel = confirmation.getByRole("button", {
    name: "Cancel",
    exact: true,
  });
  await expect(cancel).toBeFocused();
  await expect(confirmation).toHaveAccessibleDescription(/\S/);
  await cancel.click();
  await expect(confirmation).toBeHidden();
  await expect(markReady).toBeFocused();
  await expect(page.getByRole("row", { name: /#1087/ })).toContainText(
    "Preparing",
  );
  await openAccountSettings(page);
  await expectSectionHeader(page, "Account settings", "Settings");
  await page.getByRole("button", { name: "Pause outlet" }).click();
  await expect(page.getByRole("button", { name: "Open outlet" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Open outlet" })).toBeVisible();
  await page
    .getByRole("navigation", { name: "Vendor navigation" })
    .getByRole("link", { name: "Dashboard", exact: true })
    .click();
  await page.getByRole("link", { name: "View all orders" }).click();
  await statusFilter(page, "Ready").click();
  await expect(page.getByRole("button", { name: /^Open ticket / })).toHaveCount(
    1,
  );
  await expect(
    page.getByRole("button", { name: "Open ticket #1091", exact: true }),
  ).toBeVisible();
  await workspaceButton(page).focus();
  await page.keyboard.press("Enter");
  await expect(popup.getByRole("button", { name: /Wuse 2/ })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(page).toHaveURL("/vendor/orders");
  await page.keyboard.press("Escape");
  await expect(workspaceButton(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await popup.getByRole("button", { name: /Gwarinpa/ }).press("Enter");
  await expect(popup).toHaveCount(0);
  await expect(workspaceButton(page)).toHaveAccessibleName(/Gwarinpa/);
  await expect(workspaceButton(page)).toBeFocused();
  await expect(page).toHaveURL("/vendor/orders");
  await expectSectionHeader(page, "Orders", "Orders");
  await accountButton.click();
  await expect(
    accountMenu.getByText("Order desk", { exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("heading", { name: "Sales overview" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /^(Open|Pause) outlet$/ }),
  ).toHaveCount(0);
  await expect(
    page
      .getByRole("navigation", { name: "Vendor navigation" })
      .getByRole("link", {
        name: /^(Analytics|Team|Menu|Inventory|Suppliers)$/,
      }),
  ).toHaveCount(0);
  await page.goto("/vendor/team");
  await expect(page).toHaveURL("/vendor/dashboard");
  await expect(header.getByRole("heading", { name: greeting })).toBeVisible();
  await openAccountSettings(page);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/vendor\/sign-in$/);
  await expect(email).toBeVisible();
  await page.goto("/vendor/workspaces");
  await expect(page).toHaveURL(/\/vendor\/sign-in$/);
});

test("managers add, edit and remove members in the selected outlet", async ({
  page,
}) => {
  await page.goto("/vendor/sign-in");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await enterCode(page, PREVIEW_CODE);
  await page.getByRole("link", { name: "Team", exact: true }).click();

  const roster = page.getByRole("table");
  const self = roster.getByRole("row").filter({ hasText: PREVIEW_EMAIL });
  await expect(self).toContainText("Management");
  await expect(
    self.getByRole("button", { name: /^(Edit|Remove)/ }),
  ).toHaveCount(0);
  const add = page.getByRole("button", {
    name: "Add team member",
    exact: true,
  });
  await add.click();
  const editor = page.getByRole("dialog");
  const name = editor.getByLabel(/^Full name/);
  const email = editor.getByLabel(/^Email address/);
  const role = editor.getByLabel(/^Workspace role/);
  await expect(name).toBeFocused();
  await name.fill("Bisi Ade");
  await role.selectOption({ label: "Kitchen" });
  await email.fill(PREVIEW_EMAIL.toUpperCase());
  await editor.getByRole("button", { name: "Add member", exact: true }).click();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await email.fill("bisi@example.test");
  await editor.getByRole("button", { name: "Add member", exact: true }).click();
  await expect(editor).toBeHidden();
  const member = roster
    .getByRole("row")
    .filter({ hasText: "bisi@example.test" });
  await expect(member).toContainText("Bisi Ade");
  await expect(member).toContainText("Kitchen");
  await page.reload();
  await expect(member).toBeVisible();

  const search = page.getByRole("searchbox", { name: "Search team members" });
  await search.fill("BISI");
  await expect(member).toBeVisible();
  await expect(self).toHaveCount(0);
  await page
    .getByRole("combobox", { name: "Filter by workspace role" })
    .selectOption({ label: "Management" });
  await expect(page.getByText("No members match these filters.")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(search).toHaveValue("");
  await expect(member).toBeVisible();
  await expect(self).toBeVisible();
  await page.setViewportSize({ width: 320, height: 800 });
  await checkLayoutAndAccessibility(page);
  await member
    .getByRole("button", { name: "Edit Bisi Ade", exact: true })
    .click();
  await expect(editor).toHaveAccessibleName("Edit team member");
  await checkLayoutAndAccessibility(page);
  await expect(email).toHaveValue("bisi@example.test");
  await name.fill("Bisi Adeleke");
  await role.selectOption({ label: "Finance" });
  await editor.getByRole("button", { name: "Save changes" }).click();
  await expect(member).toContainText("Bisi Adeleke");
  await expect(member).toContainText("Finance");

  await page.goto("/vendor/sign-up");
  await chooseBusinessAndRole(page, "Management");
  await page
    .getByRole("textbox", { name: "Business name", exact: true })
    .fill("Palm Kitchen");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await enterCode(page, PREVIEW_CODE);
  await expect(workspaceButton(page)).toHaveAccessibleName(/Palm Kitchen/);
  await page.goto("/vendor/team");
  await expect(page).toHaveURL("/vendor/team");
  await expect(
    page.getByRole("heading", { name: "Team members", exact: true }),
  ).toBeVisible();
  await expect(self).toBeVisible();
  await expect(member).toHaveCount(0);
  await workspaceButton(page).click();
  const switcher = page.getByRole("dialog", { name: "Switch workspace" });
  await switcher.getByRole("button", { name: /Wuse 2/ }).click();
  await expect(member).toContainText("Finance");

  const remove = member.getByRole("button", {
    name: "Remove Bisi Adeleke",
    exact: true,
  });
  await remove.click();
  const confirmation = page.getByRole("alertdialog", { name: /Bisi Adeleke/ });
  const cancel = confirmation.getByRole("button", { name: "Cancel" });
  await expect(cancel).toBeFocused();
  await cancel.click();
  await expect(confirmation).toBeHidden();
  await expect(remove).toBeFocused();
  await remove.click();
  await confirmation
    .getByRole("button", { name: "Remove member", exact: true })
    .click();
  await expect(confirmation).toBeHidden();
  await expect(member).toHaveCount(0);
  await page.reload();
  await expect(self).toBeVisible();
  await expect(member).toHaveCount(0);
});

test("the order desk moves a Gwarinpa order through handoff and keeps Wuse orders separate", async ({
  page,
}) => {
  await page.goto("/vendor/sign-in");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await enterCode(page, PREVIEW_CODE);
  await workspaceButton(page).click();
  await page
    .getByRole("dialog", { name: "Switch workspace" })
    .getByRole("button", { name: /Gwarinpa/ })
    .click();
  await expect(workspaceButton(page)).toHaveAccessibleName(/Gwarinpa/);
  const desk = page.getByRole("region", { name: "Outlet orders", exact: true });
  const summary = desk.getByRole("list", { name: "Service queue summary" });
  const count = (status: string) =>
    summary.getByRole("listitem").filter({ hasText: status });
  await expect(count("New")).toContainText("1");
  await expect(count("Completed")).toContainText("0");
  const ticket = desk.getByRole("button", {
    name: "Open ticket #2041",
    exact: true,
  });
  await ticket.click();
  await expect(ticket).toHaveAttribute("aria-pressed", "true");
  await expect(desk.getByText(/Ofada rice/).first()).toBeVisible();
  const confirmation = page.getByRole("alertdialog", { name: /#2041/ });
  const accept = desk.getByRole("button", {
    name: "Accept order #2041",
    exact: true,
  });
  await accept.click();
  await expect(
    confirmation.getByRole("button", { name: "Cancel", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(confirmation).toBeHidden();
  await expect(accept).toBeFocused();
  await expect(count("New")).toContainText("1");
  await accept.click();
  await confirmation
    .getByRole("button", { name: "Accept order", exact: true })
    .click();
  await expect(confirmation).toBeHidden();
  await expect(count("New")).toContainText("0");
  await expect(count("Preparing")).toContainText("2");
  await page.reload();
  await expect(count("Preparing")).toContainText("2");
  await ticket.click();
  await desk
    .getByRole("button", { name: "Mark ready #2041", exact: true })
    .click();
  await confirmation
    .getByRole("button", { name: "Mark ready", exact: true })
    .click();
  await expect(confirmation).toBeHidden();
  await expect(count("Ready")).toContainText("2");
  await desk
    .getByRole("button", { name: "Complete handoff #2041", exact: true })
    .click();
  await confirmation
    .getByRole("button", { name: "Complete handoff", exact: true })
    .click();
  await expect(confirmation).toBeHidden();
  await expect(count("Ready")).toContainText("1");
  await expect(count("Completed")).toContainText("1");
  await expect(ticket).toHaveCount(0);
  await expect(
    desk.getByRole("heading", { name: "Order #2044", exact: true }),
  ).toBeFocused();
  await desk.getByRole("link", { name: "View all orders" }).click();
  await statusFilter(page, "Delivered").click();
  await expect(desk.getByRole("row", { name: /#2041/ })).toContainText(
    "Delivered",
  );
  await ticket.click();
  await expect(desk.getByText(/Ofada rice/).first()).toBeVisible();
  await page
    .getByRole("navigation", { name: "Vendor navigation" })
    .getByRole("link", { name: "Dashboard", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Open Wuse 2 management overview",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "Sales overview" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "View all orders" }).click();
  await statusFilter(page, "In queue").click();
  await expect(desk.getByRole("row", { name: /#1084/ })).toContainText(
    "In queue",
  );
  await desk
    .getByRole("button", { name: "Accept order #1084", exact: true })
    .click();
  await page
    .getByRole("alertdialog", { name: /#1084/ })
    .getByRole("button", { name: "Accept order", exact: true })
    .click();
  await expect(
    desk.getByText("No matching orders", { exact: true }),
  ).toBeVisible();
  await expect(
    desk.getByRole("heading", { name: "Orders", exact: true }),
  ).toBeFocused();
  await statusFilter(page, "Delivered").click();
  await expect(desk.getByRole("row", { name: /#2041/ })).toHaveCount(0);
  await page
    .getByRole("navigation", { name: "Vendor navigation" })
    .getByRole("link", { name: "Team" })
    .click();
  await workspaceButton(page).click();
  await page
    .getByRole("dialog", { name: "Switch workspace" })
    .getByRole("button", { name: /Gwarinpa/ })
    .click();
  await expect(workspaceButton(page)).toHaveAccessibleName(/Gwarinpa/);
  await expect(
    page.getByRole("heading", { level: 1, name: greeting }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Team", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Add team member" }),
  ).toHaveCount(0);
});

test("orders filter by date and status, then select and retain a new itemized order", async ({
  page,
}) => {
  await page.goto("/vendor/sign-in");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await enterCode(page, PREVIEW_CODE);
  await page.getByRole("link", { name: "View all orders" }).click();
  const desk = page.getByRole("region", { name: "Outlet orders", exact: true });
  await expect(
    desk.getByRole("heading", { name: "Today’s orders" }),
  ).toBeVisible();
  await expect(statusFilter(page, "All")).toHaveAccessibleName("All 6");
  await expect(statusFilter(page, "Delivered")).toHaveAccessibleName(
    "Delivered 3",
  );
  await desk.getByRole("button", { name: "Open ticket #1084" }).press("Enter");
  await expect(
    desk.getByRole("heading", { name: "Order #1084" }),
  ).toBeFocused();
  await expect(desk.getByText(/1 × Grilled chicken/i)).toBeVisible();
  await expect(desk.getByText("₦3,000", { exact: true })).toBeVisible();

  await page.setViewportSize({ width: 320, height: 800 });
  await checkLayoutAndAccessibility(page);
  const dateFilter = desk.getByRole("button", { name: /^Order date/i });
  await dateFilter.press("Enter");
  const calendar = page.getByRole("dialog", { name: "Order date" });
  const today = await page
    .getByRole("banner")
    .locator("time")
    .getAttribute("datetime");
  await calendar.locator(`button[data-day="${today}"]`).press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(calendar).toBeHidden();
  await expect(statusFilter(page, "All")).toHaveAccessibleName("All 1");
  await expect(desk.getByRole("row", { name: /#1078/ })).toContainText(
    "Delivered",
  );
  await statusFilter(page, "In queue").click();
  await expect(
    desk.getByRole("button", { name: "Open ticket #1078" }),
  ).toHaveCount(0);
  const search = desk.getByRole("searchbox", { name: "Search orders" });
  await search.fill("unused");

  const create = desk.getByRole("button", { name: "Create new order" });
  await create.click();
  const dialog = page.getByRole("dialog", { name: "Create new order" });
  await checkLayoutAndAccessibility(page);
  await dialog.getByLabel(/^Customer name/).fill("Ireti Ola");
  await dialog.getByLabel(/^Order type/).selectOption({ label: "Delivery" });
  await dialog.getByLabel(/^Item name/).fill("Jollof bowl");
  await dialog.getByLabel(/^Quantity/).fill("2");
  await dialog.getByLabel(/^Unit price/).fill("3000");
  await dialog.getByRole("button", { name: "Add item" }).click();
  await dialog
    .getByLabel(/^Item name/)
    .last()
    .fill("Zobo");
  await dialog
    .getByLabel(/^Unit price/)
    .last()
    .fill("1000");
  await dialog.getByLabel(/^Order note/).fill("Call at the gate.");
  await dialog
    .getByRole("button", { name: "Create order", exact: true })
    .click();
  await expect(dialog).toBeHidden();
  await expect(search).toHaveValue("");
  await expect(statusFilter(page, "All")).toHaveAccessibleName("All 7");
  await expect(statusFilter(page, "All")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const newRow = desk.getByRole("row", { name: /Ireti Ola/ });
  await expect(newRow).toContainText("₦7,000");
  const newTicket = newRow.getByRole("button", { name: /^Open ticket / });
  await expect(newTicket).toHaveAttribute("aria-pressed", "true");
  const receipt = desk.getByRole("heading", {
    name: `Order ${await newTicket.innerText()}`,
    exact: true,
  });
  await expect(receipt).toBeFocused();
  await expect(
    desk.getByText("Call at the gate.", { exact: true }),
  ).toBeVisible();
  await desk.getByRole("button", { name: "Next page" }).click();
  await expect(desk.getByRole("button", { name: /^Open ticket / })).toHaveCount(
    1,
  );
  await expect(newRow).toHaveCount(0);
  await desk.getByRole("button", { name: "Previous page" }).click();
  await expect(newRow).toBeVisible();

  await page.reload();
  await search.fill("Ireti");
  await expect(newRow).toBeVisible();
  await expect(desk.getByRole("button", { name: /^Open ticket / })).toHaveCount(
    1,
  );
  await newTicket.press("Enter");
  await expect(desk.getByText(/2 × Jollof bowl/)).toBeVisible();
  await expect(desk.getByText(/1 × Zobo/)).toBeVisible();
});

test("mobile sign-up offers all six roles and opens an empty order desk", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/vendor");
  await expect(page).toHaveURL(/\/vendor\/sign-up$/);
  await expect(
    page.getByRole("link", { name: "Sign in", exact: true }),
  ).toHaveAttribute("href", "/vendor/sign-in");
  await checkLayoutAndAccessibility(page);
  await page.getByRole("radio", { name: "Home cooks" }).check();
  const next = page.getByRole("button", { name: "Continue", exact: true });
  await next.click();
  await expect(
    page.getByRole("main").getByText("Step 02 of 04", { exact: true }),
  ).toBeVisible();
  const roles = [
    "Management",
    "Waiter",
    "Order desk",
    "Kitchen",
    "Catalogue",
    "Finance",
  ];
  await expect(page.getByRole("radio")).toHaveCount(roles.length);
  for (const name of roles) {
    await expect(page.getByRole("radio", { name, exact: true })).toBeVisible();
  }
  await page.getByRole("radio", { name: "Order desk", exact: true }).check();
  await next.click();
  await page
    .getByRole("textbox", { name: "Business name", exact: true })
    .fill("Palm Kitchen");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await checkLayoutAndAccessibility(page);
  await enterCode(page, PREVIEW_CODE);
  await expect(page).toHaveURL("/vendor/dashboard");
  await expect(workspaceButton(page)).toHaveAccessibleName(
    /Palm Kitchen, Main outlet/,
  );
  const header = page.getByRole("banner");
  await expect(
    header.getByRole("heading", { level: 1, name: greeting }),
  ).toBeVisible();
  await expect(header.locator("time")).toBeInViewport();
  const main = page.getByRole("main");
  await expect(main.getByRole("button", { name: /^Open ticket / })).toHaveCount(
    0,
  );
  const summary = main.getByRole("list", { name: "Service queue summary" });
  for (const status of ["New", "Preparing", "Ready", "Completed"]) {
    await expect(
      summary.getByRole("listitem").filter({ hasText: status }),
    ).toContainText("0");
  }
  await expect(
    page.getByRole("button", { name: /^(Open|Pause) outlet$/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /management overview/i }),
  ).toHaveCount(0);
  await checkLayoutAndAccessibility(page);
  await page
    .getByRole("combobox", { name: "Vendor navigation" })
    .selectOption("orders");
  await expect(page).toHaveURL("/vendor/orders");
  await expectSectionHeader(page, "Orders", "Orders");
});

test("adding a business from the signed-in workspace retains earlier memberships", async ({
  page,
}) => {
  await page.goto("/sign-in?role=business");
  await expect(
    page.getByRole("textbox", { name: "Work email address", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue with email" }).click();
  await enterCode(page, PREVIEW_CODE);
  await expect(workspaceButton(page)).toHaveAccessibleName(/Wuse 2/);
  await workspaceButton(page).click();
  await page.getByRole("link", { name: "Register a new business" }).click();
  await expect(page).toHaveURL(/\/vendor\/sign-up$/);
  await chooseBusinessAndRole(page, "Management");
  await page
    .getByRole("textbox", { name: "Business name", exact: true })
    .fill("Palm Bakery");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await enterCode(page, PREVIEW_CODE);
  await expect(workspaceButton(page)).toHaveAccessibleName(/Palm Bakery/);
  await page.setViewportSize({ width: 320, height: 780 });
  await expect(
    page.getByRole("heading", { name: "No active orders" }),
  ).toBeVisible();
  await expect(page.getByText("₦184,000", { exact: true })).toHaveCount(0);
  await checkLayoutAndAccessibility(page);
  await workspaceButton(page).click();
  const popup = page.getByRole("dialog", { name: "Switch workspace" });
  await expect(
    popup.getByRole("button", { name: /Palm Bakery/ }),
  ).toHaveAttribute("aria-current", "true");
  await expect(popup.getByRole("button", { name: /Gwarinpa/ })).toBeVisible();
  await checkLayoutAndAccessibility(page);
  await popup.getByRole("button", { name: /Wuse 2/ }).click();
  await expect(workspaceButton(page)).toHaveAccessibleName(/Wuse 2/);
  await expect(
    page.getByRole("heading", { name: "Sales overview" }),
  ).toBeVisible();
  await checkLayoutAndAccessibility(page);
  await page.getByRole("button", { name: "Order notifications" }).click();
  await page.getByRole("button", { name: "Open ready order #1091" }).click();
  await expect(
    page.getByRole("heading", { name: "Order #1091" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Account menu" }).click();
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .click();
  await popup.getByRole("link", { name: "Register a new business" }).click();
  await expect(
    page.getByRole("heading", { name: "What kind of vendor are you?" }),
  ).toBeVisible();
});

test("existing vendor bookmarks resolve to the corresponding standalone pages", async ({
  page,
}) => {
  await page.goto("/vendor/dashboard");
  await expect(page).toHaveURL("/vendor/sign-in");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await enterCode(page, PREVIEW_CODE);
  await expect(page).toHaveURL("/vendor/dashboard");
  await page.reload();
  const dashboardHeading = page.getByRole("heading", { name: greeting });
  await expect(dashboardHeading).toBeVisible();
  await expect(workspaceButton(page)).toHaveAccessibleName(/Wuse 2/);

  await page.goto("/vendor/dashboard#dashboard");
  await expect(page).toHaveURL("/vendor/dashboard");
  await page.goto("/vendor/dashboard#team");
  await expect(page).toHaveURL("/vendor/team");
  await expectSectionHeader(page, "Your team", "Team");
  await page
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "Dashboard" })
    .click();
  await expect(page).toHaveURL("/vendor/dashboard");
  await expect(dashboardHeading).toBeVisible();

  await page.goto("/vendor/dashboard#settings/reviews");
  await expect(page).toHaveURL("/vendor/settings/reviews");
  await page.reload();
  await expect(page.getByRole("tab", { name: "Reviews" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(
    page.getByRole("heading", { name: "Customer reviews" }),
  ).toBeVisible();
});

test("sign-in restores the last business and honours a pinned default after switching", async ({
  page,
}) => {
  const first = "Cedar Bakery";
  const second = "Acacia Kitchen";
  const switcher = page.getByRole("dialog", { name: "Switch workspace" });

  async function register(name: string) {
    await chooseBusinessAndRole(page, "Management");
    await page
      .getByRole("textbox", { name: "Business name", exact: true })
      .fill(name);
    await page.getByRole("button", { name: "Continue with email" }).click();
    await enterCode(page, PREVIEW_CODE);
    await expect(page).toHaveURL("/vendor/dashboard");
    await expect(workspaceButton(page)).toHaveAccessibleName(new RegExp(name));
  }

  async function changeTo(name: string) {
    await workspaceButton(page).click();
    await switcher
      .getByRole("button", {
        name: new RegExp(name + ", Main outlet, Management"),
      })
      .click();
    await expect(workspaceButton(page)).toHaveAccessibleName(new RegExp(name));
    await expect(switcher).toBeHidden();
  }

  async function signInAgain(expectBusiness: string) {
    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL("/vendor/sign-in");
    await page.getByRole("button", { name: "Continue with email" }).click();
    await enterCode(page, PREVIEW_CODE);
    await expect(page).toHaveURL("/vendor/dashboard");
    await expect(workspaceButton(page)).toHaveAccessibleName(
      new RegExp(expectBusiness),
    );
  }

  await page.goto("/vendor/sign-up");
  await register(first);
  await workspaceButton(page).click();
  await switcher.getByRole("link", { name: "Register a new business" }).click();
  await register(second);

  await changeTo(first);
  await signInAgain(first);
  await workspaceButton(page).click();
  await switcher
    .getByRole("button", { name: "Set as sign-in default" })
    .click();
  await expect(
    switcher.getByRole("button", { name: "Use last opened workspace" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await changeTo(second);
  await signInAgain(first);

  await workspaceButton(page).click();
  await switcher
    .getByRole("button", { name: "Use last opened workspace" })
    .click();
  await expect(
    switcher.getByRole("button", { name: "Set as sign-in default" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await changeTo(second);
  await signInAgain(second);
});

test("legacy registration and business login links reach the correct forms", async ({
  page,
}) => {
  await page.goto("/vendor/register");
  await expect(page).toHaveURL(/\/vendor\/sign-up$/);
  await expect(
    page.getByRole("radio", { name: "Restaurants", exact: true }),
  ).toBeChecked();
  await page.goto("/business");
  await expect(
    page
      .getByRole("main")
      .getByRole("link", { name: "Join OpenBuka", exact: true })
      .first(),
  ).toHaveAttribute("href", "/vendor/sign-up");
  await page.getByRole("link", { name: "Vendor sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/vendor\/sign-in$/);
  await expect(
    page.getByRole("textbox", { name: "Work email address", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Sign up", exact: true }).click();
  await expect(
    page.getByRole("radio", { name: "Restaurants", exact: true }),
  ).toBeChecked();
});
