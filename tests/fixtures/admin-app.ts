import { test as base, expect, type Page } from "@playwright/test";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export type TestAdmin = { origin: string; email: string; password: string };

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
    "/admin/vendors/[slug]",
    "/admin/users",
    "/admin/users/[kind]/[id]",
    "/admin/activity",
    "/admin/settings",
  ].every((path) => routes.includes(path));
}

// Provision a real admin only in this worker's disposable database. Even when
// PLAYWRIGHT_BASE_URL points at a developer's app, all admin traffic stays here.
export const test = base.extend<
  object,
  {
    authEnvironment: Record<string, string>;
    adminApp: TestAdmin & { createAccount: () => TestAdmin };
  }
>({
  authEnvironment: [{}, { scope: "worker", option: true }],
  adminApp: [
    async ({ authEnvironment }, runTests) => {
      const directory = await mkdtemp(join(tmpdir(), "openbuka-admin-"));
      const env = {
        ...process.env,
        ...authEnvironment,
        OPENBUKA_STOREFRONT_DB: join(directory, "test.sqlite"),
      };
      function provision(email: string) {
        const password = randomUUID();
        execFileSync("npm", ["run", "--silent", "admin:create", "--", email], {
          env: { ...env, OPENBUKA_ADMIN_PASSWORD: password },
        });
        return { email, password };
      }
      try {
        if (!hasAdminBuild()) {
          execFileSync("npm", ["run", "build"], {
            env: { ...env, NODE_ENV: "production" },
            stdio: "inherit",
          });
        }
        const primaryAccount = provision("operations@example.test");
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
          await runTests({
            origin,
            ...primaryAccount,
            createAccount: () => ({
              origin,
              ...provision(randomUUID() + "@example.test"),
            }),
          });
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

export async function submitCredentials(page: Page, admin: TestAdmin) {
  await page.goto(admin.origin + "/admin/sign-in");
  await page.getByRole("textbox", { name: "Work email" }).fill(admin.email);
  await page
    .getByLabel(/^Password/)
    .filter({ visible: true })
    .fill(admin.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

export async function signIn(page: Page, admin: TestAdmin) {
  await submitCredentials(page, admin);
  await expect(page).toHaveURL(admin.origin + "/admin/dashboard");
}
