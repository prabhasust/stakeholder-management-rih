// @vitest-environment jsdom
// F-033 T055 and T087 (FR-011, FR-027; UI-01, UI-03, UI-07, UI-08): the addresses of the migration and session screens, and the pages the
// shell is given for them. An address that names no screen has no page, so the shell shows its own "not found". Synthetic ids only.
import { afterEach, describe, expect, it } from "vitest";
import { featurePageOf, subPathOwners } from "../../apps/web/src/shared/shell/feature-pages";
import { knowledgePageOf, migrationPageOf } from "../../apps/web/src/features/migration/migration-paths";
import { registerMigrationPages } from "../../apps/web/src/features/migration/migration-registrations";
import { NAVIGATION_CATALOGUE } from "../../packages/navigation-catalogue";

const AN_ID = "3f1c0a52-9d4e-4b7a-8c11-2f6d7e9a1b34";
const removers: Array<() => void> = [];
afterEach(() => removers.splice(0).forEach((remove) => remove()));

describe("migration and knowledge addresses", () => {
  it("fr_011 /migration is the batch list and /migration/<id> is one batch", () => {
    expect(migrationPageOf("/migration")).toEqual({ page: "list" });
    expect(migrationPageOf(`/migration/${AN_ID}`)).toEqual({ page: "batch", batchId: AN_ID });
  });

  it("fr_011 any other address under /migration has no page", () => {
    for (const path of ["/migration/not-an-id", `/migration/${AN_ID}/rows`, "/migration/", "/other"]) expect(migrationPageOf(path), path).toBeUndefined();
  });

  it("fr_027 /knowledge-sessions is the session list and /knowledge-sessions/<id> is one session", () => {
    expect(knowledgePageOf("/knowledge-sessions")).toEqual({ page: "list" });
    expect(knowledgePageOf(`/knowledge-sessions/${AN_ID}`)).toEqual({ page: "session", sessionId: AN_ID });
    expect(knowledgePageOf("/knowledge-sessions/x")).toBeUndefined();
  });
});

describe("the pages the shell is given", () => {
  it("fr_011 registering gives each item a page that owns its sub-paths, with the item's own title", () => {
    removers.push(registerMigrationPages());
    expect(subPathOwners().has("migration")).toBe(true);
    expect(subPathOwners().has("knowledge-sessions")).toBe(true);
    expect(featurePageOf("migration")!.render("/migration")?.title).toBe("Migration review");
    expect(featurePageOf("migration")!.render(`/migration/${AN_ID}`)?.title).toBe("Migration batch");
    expect(featurePageOf("knowledge-sessions")!.render("/knowledge-sessions")?.title).toBe("Knowledge sessions");
    expect(featurePageOf("knowledge-sessions")!.render(`/knowledge-sessions/${AN_ID}`)?.title).toBe("Knowledge session");
    expect(featurePageOf("migration")!.render("/migration/nope")).toBeNull();
  });

  it("fr_011 removing the registration takes both pages away again", () => {
    registerMigrationPages()();
    expect(featurePageOf("migration")).toBeUndefined();
    expect(featurePageOf("knowledge-sessions")).toBeUndefined();
  });

  it("fr_011 both items are marked built, so the shell asks the registered page and not 'not ready yet'", () => {
    for (const key of ["migration", "knowledge-sessions"]) expect(NAVIGATION_CATALOGUE.find((item) => item.itemKey === key)!.built, key).toBe(true);
  });
});
