// Foundation build validation for FR-002 and SC-001.
import { existsSync, readFileSync } from "node:fs";
import { checkRepositoryLayout } from "./check-repository-layout";

const requiredPlaceholders = [
  "apps/web/index.html", // replaced the F-001 placeholder apps/web/index.ts (F-004, T070)
  "services/bff/index.ts",
  "services/background/index.ts",
  "connectors/index.ts",
  "mocks/index.ts",
  "contracts/README.md",
  "infra/main.bicep",
  "data/README.md",
];

/** Validates all foundation placeholders without starting infrastructure. */
export function validateFoundation(): number {
  const layoutStatus = checkRepositoryLayout();
  if (layoutStatus !== 0) {
    return layoutStatus;
  }

  const missingPlaceholders = requiredPlaceholders.filter((file) => !existsSync(file));
  if (missingPlaceholders.length > 0) {
    process.stderr.write(`foundation: missing=${missingPlaceholders.join(",")}\n`);
    return 1;
  }

  for (const file of requiredPlaceholders) {
    readFileSync(file, "utf8");
  }
  process.stdout.write("foundation: all placeholders build-accepted\n");
  return 0;
}

if (process.argv[1]?.endsWith("validate-foundation.ts")) {
  process.exit(validateFoundation());
}
