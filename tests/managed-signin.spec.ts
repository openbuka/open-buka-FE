import { expect, type Page } from "@playwright/test";
import { randomInt, randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import {
  test as adminTest,
  signIn,
  type TestAdmin,
} from "./fixtures/admin-app";

type Mailbox = { origin: string; codeFor: (email: string) => string };
type Kind = "vendor" | "foodie";

const test = adminTest.extend<object, { mailbox: Mailbox }>({
  mailbox: [
    async ({}, runTests) => {
      const codes = new Map<string, string>();
      const users = new Map<string, { id: string; email: string }>();
      const tokens = new Map<string, string>();
      const server = createServer(async (req, res) => {
        res.setHeader("Content-Type", "application/json");
        if (req.headers.apikey !== "local-test-key") {
          res.writeHead(401).end("{}");
          return;
        }
        if (req.method === "GET" && req.url === "/auth/v1/user") {
          const token =
            req.headers.authorization?.replace(/^Bearer /, "") ?? "";
          const user = users.get(tokens.get(token) ?? "");
          res.writeHead(user ? 200 : 401).end(JSON.stringify(user ?? {}));
          return;
        }
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk);
        const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
        if (
          req.method !== "POST" ||
          typeof body.email !== "string" ||
          !body.email.endsWith("@example.test")
        ) {
          res.writeHead(400).end("{}");
          return;
        }
        if (req.url === "/auth/v1/otp") {
          codes.set(body.email, String(randomInt(100000, 1000000)));
          res.end("{}");
          return;
        }
        if (
          req.url === "/auth/v1/verify" &&
          body.type === "email" &&
          typeof body.token === "string" &&
          codes.get(body.email) === body.token
        ) {
          codes.delete(body.email);
          const user = users.get(body.email) ?? {
            id: randomUUID(),
            email: body.email,
          };
          users.set(body.email, user);
          const token = randomUUID();
          tokens.set(token, body.email);
          res.end(
            JSON.stringify({ access_token: token, expires_in: 3600, user }),
          );
          return;
        }
        res.writeHead(400).end("{}");
      });
      server.listen(0, "127.0.0.1");
      await once(server, "listening");
      try {
        const address = server.address();
        if (!address || typeof address === "string")
          throw new Error("No local OTP service address");
        await runTests({
          origin: "http://127.0.0.1:" + address.port,
          codeFor(email) {
            const code = codes.get(email);
            if (!code)
              throw new Error("No pending one-time code for the test user");
            return code;
          },
        });
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    },
    { scope: "worker" },
  ],
  authEnvironment: [
    async ({ mailbox }, runTests) => {
      await runTests({
        SUPABASE_URL: mailbox.origin,
        SUPABASE_PUBLISHABLE_KEY: "local-test-key",
      });
    },
    { scope: "worker" },
  ],
});

test.describe.configure({ mode: "default" });

async function requestCode(
  page: Page,
  origin: string,
  kind: Kind,
  email: string,
) {
  const vendor = kind === "vendor";
  await page.goto(origin + (vendor ? "/vendor/sign-in" : "/sign-in"));
  await page
    .getByLabel(vendor ? "Work email address" : "Email address")
    .fill(email);
  await page
    .getByRole("button", {
      name: vendor ? "Continue with email" : "Send sign-in code",
    })
    .click();
}

async function verifyCode(
  page: Page,
  kind: Kind,
  email: string,
  mailbox: Mailbox,
) {
  const vendor = kind === "vendor";
  const code = page.getByLabel(vendor ? "Verification code" : "Sign-in code", {
    exact: true,
  });
  await expect(code).toBeVisible();
  await code.fill(mailbox.codeFor(email));
  await page
    .getByRole("button", {
      name: vendor ? "Verify and continue" : "Verify and sign in",
    })
    .click();
}

async function signInWithCode(
  page: Page,
  origin: string,
  kind: Kind,
  email: string,
  mailbox: Mailbox,
) {
  await requestCode(page, origin, kind, email);
  await verifyCode(page, kind, email, mailbox);
  await expect(page).toHaveURL(
    origin + (kind === "vendor" ? "/vendor/dashboard" : "/saved"),
  );
}

async function expectEmailBlocked(
  page: Page,
  origin: string,
  kind: Kind,
  email: string,
  mailbox: Mailbox,
) {
  await requestCode(page, origin, kind, email);
  if (kind === "vendor") {
    await expect(page.getByLabel("Work email address")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    return;
  }
  const code = page.getByLabel("Sign-in code", { exact: true });
  const error = page
    .getByRole("alert")
    .filter({ hasText: /account|sign.in|access/i });
  await expect(code.or(error)).toBeVisible();
  if (await code.isVisible()) await verifyCode(page, kind, email, mailbox);
  await expect(error).toBeVisible();
  await expect(page).toHaveURL(origin + "/sign-in");
}

async function expectSignedOut(page: Page, origin: string, kind: Kind) {
  if (kind === "vendor") {
    await page.goto(origin + "/vendor/dashboard");
    await expect(page).toHaveURL(origin + "/vendor/sign-in");
  } else {
    await page.goto(origin + "/sign-in");
    await expect(
      page.getByRole("heading", { name: "Sign in with email" }),
    ).toBeVisible();
  }
}

async function addAccount(
  page: Page,
  admin: TestAdmin,
  kind: Kind,
  name: string,
  email: string,
) {
  await page.goto(admin.origin + "/admin/users");
  await page.getByRole("button", { name: "Add user" }).click();
  const create = page.getByRole("dialog", { name: "Add user" });
  await create.getByLabel("Account type").selectOption(kind);
  await create.getByLabel("Display name").fill(name);
  await create.getByLabel("Email address").fill(email);
  if (kind === "vendor")
    await create.getByLabel("Business name").fill(name + " Kitchen");
  await create.getByRole("button", { name: "Add user" }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
}

for (const kind of ["vendor", "foodie"] as const) {
  test(
    "managed " +
      kind +
      " signs in with OTP and loses access on account changes",
    async ({ page, browser, adminApp, mailbox }) => {
      const member = await browser.newPage();
      const fresh = await browser.newPage();
      const name = "Managed " + kind;
      const email = randomUUID() + "@example.test";
      const nextEmail = randomUUID() + "@example.test";
      try {
        await signIn(page, adminApp);
        await addAccount(page, adminApp, kind, name, email);
        await signInWithCode(member, adminApp.origin, kind, email, mailbox);
        if (kind === "vendor") {
          await expect(
            member.getByRole("button", { name: /switch workspace/i }),
          ).toContainText(name + " Kitchen");
        } else {
          await member.goto(adminApp.origin + "/sign-in");
          await expect(
            member.getByRole("heading", { name: "Your foodie account" }),
          ).toBeVisible();
          await expect(member.getByText(email, { exact: true })).toBeVisible();
        }

        await page.getByRole("button", { name: "Edit user" }).click();
        const edit = page.getByRole("dialog", { name: "Edit user" });
        await edit.getByLabel("Email address").fill(nextEmail);
        await edit.getByRole("button", { name: "Save changes" }).click();
        await expect(edit).toBeHidden();
        await expectSignedOut(member, adminApp.origin, kind);
        await expectEmailBlocked(fresh, adminApp.origin, kind, email, mailbox);
        await signInWithCode(member, adminApp.origin, kind, nextEmail, mailbox);

        await page.getByRole("button", { name: "Delete user" }).click();
        await page
          .getByRole("alertdialog")
          .getByRole("button", { name: "Delete user" })
          .click();
        await expect(page).toHaveURL(adminApp.origin + "/admin/users");
        await expectSignedOut(member, adminApp.origin, kind);
        await fresh.context().clearCookies();
        await expectEmailBlocked(
          fresh,
          adminApp.origin,
          kind,
          nextEmail,
          mailbox,
        );
        await page.getByLabel("Search users").fill(nextEmail);
        await page.getByRole("button", { name: "Apply filters" }).click();
        await expect(
          page.getByRole("heading", { name: "No users found" }),
        ).toBeVisible();
        if (kind === "foodie") {
          await addAccount(page, adminApp, kind, name, nextEmail);
          await expectSignedOut(member, adminApp.origin, kind);
          await signInWithCode(
            member,
            adminApp.origin,
            kind,
            nextEmail,
            mailbox,
          );
        }
      } finally {
        await member.close();
        await fresh.close();
      }
    },
  );
}
