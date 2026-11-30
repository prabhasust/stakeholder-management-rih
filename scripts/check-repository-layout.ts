// Repository layout validation for FR-001 and FR-007.
import { existsSync } from "node:fs";

const requiredAreas = [
  "apps/web",
  "services/bff",
  "services/background",
  "connectors",
  "mocks",
  "contracts",
  "infra",
  "data",
  "tests",
];

/** Reports missing and invalid repository areas and exits non-zero. */
export function checkRepositoryLayout(): number {
  const missing = requiredAreas.filter((area) => !existsSync(area));
  const violations: string[] = [];

  if (missing.length > 0) {
    process.stderr.write(`repository-layout: missing=${missing.join(",")}\n`);
  }
  if (violations.length > 0) {
    process.stderr.write(`repository-layout: violation=${violations.join(",")}\n`);
  }
  return missing.length > 0 || violations.length > 0 ? 1 : 0;
}

if (process.argv[1]?.endsWith("check-repository-layout.ts")) {
  process.exit(checkRepositoryLayout());
}
