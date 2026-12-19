// @vitest-environment jsdom
// T011 (TS-36; FR-001, FR-003, FR-004; CR-F014-03, threat T-16): a later feature registers its page with the shell.
// A registered item shows its page; an item whose registration owns its sub-paths routes `/stakeholders/people/<id>` and
// `/stakeholders/organisations/<id>` to that page; a built item with no registration still shows "not ready"; a
// sub-path of any other item is still not found; and a role that may not use an item never reaches a page under it.
import { readFileSync } from "node:fs";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { NAVIGATION_CATALOGUE, type HubRoleId, type NavigationSettingRow } from "../../../packages/navigation-catalogue";
import { catalogueWithNotReadyItem, NOT_READY_TEST_PATH, rowsWithNotReadyItem } from "../../helpers/not-ready-catalogue";
import { pageFor } from "../../../apps/web/src/features/shell/components/Shell";
import { featurePageOf, registerFeaturePage, subPathOwners } from "../../../apps/web/src/shared/shell/feature-pages";
import { decideRoute } from "../../../apps/web/src/shared/shell/route-decision";
import { SHELL_MESSAGES } from "../../../apps/web/src/shared/shell/shell-messages";

const rows = (JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")) as {
  shell: { navigation: NavigationSettingRow[] };
}).shell.navigation;

const unregisterAll: Array<() => void> = [];
afterEach(() => {
  while (unregisterAll.length > 0) unregisterAll.pop()?.();
  cleanup();
});

/** Registers a test page for the Stakeholders item that knows `/stakeholders` and the two record paths only. */
function registerStakeholdersPage(): void {
  unregisterAll.push(registerFeaturePage("stakeholders", {
    ownsSubPaths: true,
    render: (path) => {
      if (path === "/stakeholders") return { title: "Stakeholders", content: <p data-testid="test-register-list">List</p> };
      const record = /^\/stakeholders\/(people|organisations)\/([^/]+)$/.exec(path);
      return record ? { title: "Record", content: <p data-testid="test-register-record">{record[1]}</p> } : null;
    },
  }));
}

const decide = (path: string, roles: HubRoleId[]) => decideRoute(path, roles, NAVIGATION_CATALOGUE, rows, subPathOwners());

describe("TS-36 feature pages (CR-F014-03)", () => {
  it("fr_001 Stakeholders and Organisations are built in the catalogue", () => {
    const built = NAVIGATION_CATALOGUE.filter((item) => item.built).map((item) => item.itemKey);
    expect(built).toEqual(expect.arrayContaining(["home", "stakeholders", "organisations"]));
  });

  it("fr_001 registerFeaturePage makes featurePageOf return the registration, and its return value removes it again", () => {
    expect(featurePageOf("stakeholders")).toBeUndefined();
    registerStakeholdersPage();
    expect(featurePageOf("stakeholders")?.ownsSubPaths).toBe(true);
    expect(subPathOwners().has("stakeholders")).toBe(true);
    unregisterAll.pop()?.();
    expect(featurePageOf("stakeholders")).toBeUndefined();
    expect(subPathOwners().has("stakeholders")).toBe(false);
  });

  it("fr_001 a registered item shows its own page, not the not-ready-yet page", () => {
    registerStakeholdersPage();
    const decision = decide("/stakeholders", ["engager"]);
    expect(decision.kind).toBe("item_page");
    const page = pageFor(decision, "/stakeholders");
    render(<>{page.content}</>);
    expect(page.title).toBe("Stakeholders");
    expect(screen.getByTestId("test-register-list")).toBeTruthy();
  });

  it("fr_003 fr_004 /stakeholders/people/<id> and /stakeholders/organisations/<id> decide item_page and show the record page", () => {
    registerStakeholdersPage();
    for (const [path, kind] of [["/stakeholders/people/P-1", "people"], ["/stakeholders/organisations/O-1", "organisations"]]) {
      const decision = decide(path, ["engager"]);
      expect(decision, path).toMatchObject({ kind: "item_page", item: { itemKey: "stakeholders" } });
      render(<>{pageFor(decision, path).content}</>);
      expect(screen.getByTestId("test-register-record").textContent).toBe(kind);
      cleanup();
    }
  });

  it("fr_001 an address under the item that its page does not know shows the shell's not-found page", () => {
    registerStakeholdersPage();
    const page = pageFor(decide("/stakeholders/ABC", ["engager"]), "/stakeholders/ABC");
    expect(page.title).toBe("Page not found");
  });

  it("fr_001 a built item with no registration still shows the not-ready-yet page", () => {
    const decision = decide("/organisations", ["engager"]);
    expect(decision.kind).toBe("item_page");
    const page = pageFor(decision, "/organisations");
    render(<>{page.content}</>);
    expect(page.title).toBe("Organisations");
    expect(screen.getByText(SHELL_MESSAGES.notReadyYet.text)).toBeTruthy();
  });

  it("fr_001 an item that is not built still shows the not-ready-yet page", () => {
    // No real item is left without a screen, so the example is a test-only item that is not built (same roles as Briefings).
    const decision = decideRoute(NOT_READY_TEST_PATH, ["se_lead"], catalogueWithNotReadyItem(NAVIGATION_CATALOGUE), rowsWithNotReadyItem(rows), subPathOwners());
    expect(decision.kind).toBe("not_ready_yet");
  });

  it("fr_004 a sub-path of an item whose registration does not own sub-paths, or that has none, is still not found", () => {
    registerStakeholdersPage();
    unregisterAll.push(registerFeaturePage("organisations", { ownsSubPaths: false, render: () => ({ title: "Organisations", content: null }) }));
    expect(decide("/organisations/O-1", ["engager"]).kind).toBe("not_found");
    expect(decide("/briefings/X", ["engager"]).kind).toBe("not_found");
  });

  it("T-16 a role that may not use Stakeholders never reaches a page under it, and gets one answer whatever the id", () => {
    registerStakeholdersPage();
    const item = decide("/stakeholders", ["compliance_reviewer"]);
    expect(item.kind).not.toBe("item_page");
    for (const path of ["/stakeholders/people/P-1", "/stakeholders/organisations/O-1", "/stakeholders/people/ZZZ-999"]) {
      const decision = decide(path, ["compliance_reviewer"]);
      expect(decision.kind, path).not.toBe("item_page");
      // The same answer as the item itself, so the address tells nothing about the record (F-010 threat T-02).
      expect(decision, path).toEqual(item);
    }
  });

  it("fr_004 with no registration, sub-paths are decided exactly as F-010 decided them", () => {
    expect(decide("/stakeholders/people/P-1", ["engager"]).kind).toBe("not_found");
    expect(decideRoute("/stakeholders/ABC", ["engager"], NAVIGATION_CATALOGUE, rows).kind).toBe("not_found");
  });
});

// T005 (TS-05 route part; FR-025, FR-026; CR-F016-04 part A): F-016 builds the Interactions item. Written first: it
// fails until T009 makes `interactions` built in the catalogue. The page's own routes are decided the same way
// F-014's are: an item that declares `ownsSubPaths` gets its sub-paths, and an item that is hidden does not.
describe("TS-05 the Interactions item and its routes (CR-F016-04 A)", () => {
  const INTERACTION_ID = "5eed0003-0000-4000-8000-000000000101";
  const ROUTES = ["/interactions", `/interactions/${INTERACTION_ID}`, `/interactions/${INTERACTION_ID}/edit`, "/interactions/new", "/interactions/removed"];

  /** Registers a test page for the Interactions item that owns every address under it. */
  function registerInteractionsPage(ownsSubPaths = true): void {
    unregisterAll.push(registerFeaturePage("interactions", {
      ownsSubPaths,
      render: (path) => ({ title: "Interactions", content: <p data-testid="test-interaction-page">{path}</p> }),
    }));
  }

  it("fr_025 Interactions is built in the catalogue, and the items F-014 built still are", () => {
    const built = NAVIGATION_CATALOGUE.filter((item) => item.built).map((item) => item.itemKey);
    expect(built).toEqual(expect.arrayContaining(["home", "stakeholders", "organisations", "interactions"]));
  });

  it("fr_025 a registered interactions item shows its page, not the not-ready-yet page", () => {
    registerInteractionsPage();
    const decision = decide("/interactions", ["engager"]);
    expect(decision).toMatchObject({ kind: "item_page", item: { itemKey: "interactions" } });
    render(<>{pageFor(decision, "/interactions").content}</>);
    expect(screen.getByTestId("test-interaction-page").textContent).toBe("/interactions");
  });

  it("fr_025 each of the five interaction addresses is decided item_page for an item that declares ownsSubPaths, and reaches the page", () => {
    registerInteractionsPage();
    for (const path of ROUTES) {
      const decision = decide(path, ["engager"]);
      expect(decision, path).toMatchObject({ kind: "item_page", item: { itemKey: "interactions" } });
      render(<>{pageFor(decision, path).content}</>);
      expect(screen.getByTestId("test-interaction-page").textContent, path).toBe(path);
      cleanup();
    }
  });

  it("fr_025 a sub-path of an interactions page that does not own sub-paths is not found", () => {
    registerInteractionsPage(false);
    for (const path of ROUTES.slice(1)) expect(decide(path, ["engager"]).kind, path).toBe("not_found");
  });

  it("fr_025 a sub-path for an item the role may not use is not found: the same refusal as the item, naming no interaction", () => {
    registerInteractionsPage();
    const item = decide("/interactions", ["compliance_reviewer"]);
    expect(item.kind).toBe("refused");
    for (const path of ROUTES.slice(1)) expect(decide(path, ["compliance_reviewer"]), path).toEqual(item);
  });

  it("fr_025 an address under an unrelated item is still not found", () => {
    registerInteractionsPage();
    expect(decide("/interactions-archive/1", ["engager"]).kind).toBe("not_found");
    expect(decide("/briefings/1", ["engager"]).kind).toBe("not_found");
  });
});
