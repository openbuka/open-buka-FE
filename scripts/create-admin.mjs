import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import nextEnv from "@next/env";
import { provisionAdmin } from "../lib/admin-credentials.mjs";
import { vendorDatabasePath } from "../lib/vendor-database-path.mjs";

async function readPassword(prompt) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error(
      "Use an interactive terminal or set OPENBUKA_ADMIN_PASSWORD.",
    );
  }
  // readline handles backspace, paste, and line editing. Its echo is discarded.
  const muted = new Writable({
    write(_text, _encoding, done) {
      done();
    },
  });
  const reader = createInterface({
    input: process.stdin,
    output: muted,
    terminal: true,
  });
  const cancelled = new AbortController();
  reader.on("SIGINT", () => cancelled.abort());
  process.stdout.write(prompt);
  try {
    return await reader.question("", { signal: cancelled.signal });
  } finally {
    reader.close();
    process.stdout.write("\n");
  }
}

async function choosePassword() {
  for (;;) {
    const password = await readPassword("Password (6–128 characters): ");
    if (password === (await readPassword("Confirm password: ")))
      return password;
    console.error(
      "The entries differ. Enter your password again, then confirm it.",
    );
  }
}

async function main() {
  if (process.argv.length !== 3)
    throw new Error("Usage: npm run admin:create -- email@example.com");
  nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
  const password =
    process.env.OPENBUKA_ADMIN_PASSWORD ?? (await choosePassword());
  const { DatabaseSync } = await import("node:sqlite");
  const file = vendorDatabasePath();
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  try {
    db.exec("PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;");
    const email = await provisionAdmin(db, process.argv[2], password);
    console.log(
      `Created admin account for ${email}. Sign in at /admin/sign-in.`,
    );
  } finally {
    db.close();
  }
}

main().catch((error) => {
  console.error(error.name === "AbortError" ? "Cancelled." : error.message);
  process.exitCode = 1;
});
