import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Resolve in an isolated process so the developer's deployment environment
// and any cached database connection cannot affect the result.
function databasePath(env: Record<string, string> = {}) {
  return execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      'import { vendorDatabasePath } from "./lib/vendor-database-path.mjs"; process.stdout.write(vendorDatabasePath());',
    ],
    {
      env: { TMPDIR: tmpdir(), NODE_ENV: "production", ...env },
      encoding: "utf8",
    },
  );
}

test("SQLite uses writable scratch space in Vercel and Lambda functions", () => {
  const expected = join(tmpdir(), ".openbuka", "storefronts.sqlite");
  expect(databasePath({ VERCEL: "1", VERCEL_ENV: "production" })).toBe(
    expected,
  );
  expect(databasePath({ AWS_LAMBDA_FUNCTION_NAME: "website" })).toBe(expected);
});

test("local hosting and Vercel development retain the project database", () => {
  const expected = join(process.cwd(), ".openbuka", "storefronts.sqlite");
  expect(databasePath()).toBe(expected);
  expect(
    databasePath({
      VERCEL: "1",
      VERCEL_ENV: "development",
      NODE_ENV: "development",
    }),
  ).toBe(expected);
});

test("an explicit SQLite database takes precedence on Vercel", () => {
  for (const file of ["/mnt/data/openbuka.sqlite", ":memory:"]) {
    expect(databasePath({ VERCEL: "1", OPENBUKA_STOREFRONT_DB: file })).toBe(
      file,
    );
  }
});
