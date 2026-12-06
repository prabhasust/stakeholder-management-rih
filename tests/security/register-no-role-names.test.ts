// F-014 T032 (TS-28 scan part; FR-025, constitution: access is decided in one place): no file of the register names a
// role. Who may confirm, archive or change an owner is F-006's decision (`decideAction`, grants), so no register code
// holds a role id or compares a role. The scan covers every file under services/bff/src/register/ and every register
// door file, `services/bff/src/api/register-*.ts`, in code and in comments (a comment that names a role is a rule
// someone may copy).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROLE_IDS } from "../../packages/access-model/vocabulary";

const REGISTER_FOLDER = "services/bff/src/register";
const API_FOLDER = "services/bff/src/api";

/** Every register source file: the folder's, and the api folder's `register-*.ts`. */
function registerFiles(): string[] {
  const files = (folder: string, keep: (name: string) => boolean) => readdirSync(folder).filter((name) => name.endsWith(".ts") && keep(name)).map((name) => join(folder, name));
  return [...files(REGISTER_FOLDER, () => true), ...files(API_FOLDER, (name) => name.startsWith("register-"))];
}

describe("TS-28 the register names no role (FR-025)", () => {
  it("fr_025 the scan covers the register's files", () => {
    const files = registerFiles();
    expect(files.length).toBeGreaterThan(10);
    expect(files.some((file) => file.endsWith("register-status-doors.ts"))).toBe(true);
  });

  it("fr_025 no register file names or imports a role id", () => {
    const found: string[] = [];
    for (const file of registerFiles()) {
      const text = readFileSync(file, "utf8");
      // F-006's grant table may be read (`owners.ts` asks it for an "edit by scope" grant); a role's id may not be named.
      for (const role of ROLE_IDS) if (text.includes(role)) found.push(`${file}: ${role}`);
    }
    expect(found).toEqual([]);
  });
});
