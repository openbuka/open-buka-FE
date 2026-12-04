import { tmpdir } from "node:os";
import { join } from "node:path";

export function vendorDatabasePath() {
  const configured = process.env.OPENBUKA_STOREFRONT_DB;
  if (configured) return configured;

  const deployedOnVercel =
    process.env.VERCEL === "1" && process.env.VERCEL_ENV !== "development";
  const inFunction =
    deployedOnVercel || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
  const root = inFunction ? tmpdir() : process.cwd();
  return join(root, ".openbuka", "storefronts.sqlite");
}
