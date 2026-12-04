import { test as base, expect, type Page } from "@playwright/test";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PREVIEW_CODE } from "../lib/vendor-auth-types";

type TestAdmin = { origin: string; email: string; password: string };

function hasAdminBuild() {
  const manifest = ".next/app-path-routes-manifest.json";
  if (!existsSync(".next/BUILD_ID") || !existsSync(manifest)) return false;
  const routes = Object.values(JSON.parse(readFileSync(manifest, "utf8")));
  return [
    "/admin",
    "/admin/sign-in",
    "/admin/dashboard",
    "/admin/applications",
    "/admin/vendors",
    "/admin/activity",
  ].every((path) => routes.includes(path));
}

// Provision a real admin only in this worker's disposable database. Even when
// PLAYWRIGHT_BASE_URL points at a developer's app, all admin traffic stays here.
const test = base.extend<object, { adminApp: TestAdmin }>({
  adminApp: [
    async ({}, runTests) => {
      const directory = await mkdtemp(join(tmpdir(), "openbuka-admin-"));
      const env = {
        ...process.env,
        OPENBUKA_STOREFRONT_DB: join(directory, "test.sqlite"),
      };
      const email = "operations@example.test";
      const password = randomUUID();
      try {
        if (!hasAdminBuild()) {
          execFileSync("npm", ["run", "build"], {
            env: { ...env, NODE_ENV: "production" },
            stdio: "inherit",
          });
        }
        execFileSync("npm", ["run", "--silent", "admin:create", "--", email], {
          env: { ...env, OPENBUKA_ADMIN_PASSWORD: password },
        });
        const server = spawn(
          process.execPath,
          [
            "node_modules/next/dist/bin/next",
            "start",
            "--hostname",
            "127.0.0.1",
            "--port",
            "0",
          ],
          {
            env: { ...env, NODE_ENV: "production" },
            stdio: ["ignore", "pipe", "pipe"],
          },
        );
        const closed = once(server, "close");
        let diagnostics = "";
        server.stderr.on("data", (chunk) => {
          diagnostics += chunk;
        });
        try {
          const origin = await new Promise<string>((resolve, reject) => {
            let output = "";
            server.stdout.on("data", (chunk) => {
              output += chunk;
              const url = /http:\/\/127\.0\.0\.1:\d+/.exec(output);
              if (url && output.includes("Ready in")) resolve(url[0]);
            });
            server.once("error", reject);
            server.once("close", (code) =>
              reject(new Error(`Test server exited (${code}). ${diagnostics}`)),
            );
          });
          await runTests({ origin, email, password });
        } finally {
          server.kill();
          await closed;
        }
      } finally {
        await rm(directory, { recursive: true, force: true });
      }
    },
    { scope: "worker", timeout: 240_000 },
  ],
});

// Share the build and the temporary server when the rest of the suite runs in parallel.
test.describe.configure({ mode: "default" });

async function signIn(page: Page, admin: TestAdmin) {
  await page.goto(admin.origin + "/admin/sign-in");
  await page.getByRole("textbox", { name: "Work email" }).fill(admin.email);
  await page
    .getByLabel(/^Password/)
    .filter({ visible: true })
    .fill(admin.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(admin.origin + "/admin/dashboard");
}

test("admin pages require a separate session and sign-out revokes it", async ({
  page,
  adminApp,
  browser,
}) => {
  for (const path of ["dashboard", "applications", "vendors", "activity"]) {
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
    ["Activity", "Activity log"],
    ["Dashboard", "Admin dashboard"],
  ]) {
    const link = navigation.getByRole("link", { name: menu, exact: true });
    await link.click();
    await expect(
      page.getByRole("heading", { name: title, exact: true, level: 1 }),
    ).toBeVisible();
    await expect(link).toHaveAttribute("aria-current", "page");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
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
  await page.getByRole("radio", { name: new RegExp(businessName) }).check();
  await page.getByRole("button", { name: "Open dashboard" }).click();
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
  await nav.getByRole("link", { name: "Vendors", exact: true }).click();
  const outlet = page.getByRole("row", { name: new RegExp(businessName) });
  await expect(outlet).toContainText("Draft");
  const visibility = page.getByRole("combobox", { name: "Listing visibility" });
  await visibility.selectOption("published");
  await expect(outlet).toHaveCount(0);
  await visibility.selectOption("draft");
  await expect(outlet).toBeVisible();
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
