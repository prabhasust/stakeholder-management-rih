// @vitest-environment jsdom
// F-016 with F-051 FR-040: building the Interactions pages switches on Home's "Log an interaction" tile and button.
// - They open the log form: `/interactions` holds only restore links, and shows most roles "not ready yet" (UI-05).
// - They are shown only to a user who may create: for anyone else the action behind them does not exist.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { registerInteractionPages } from "../../apps/web/src/features/interactions/interaction-registrations";
import { HomePage } from "../../apps/web/src/features/shell/components/pages/HomePage";
import type { RecordsClient } from "../../apps/web/src/shared/records/records-client";
import { RecordsSessionProvider } from "../../apps/web/src/shared/records/records-context";

let remove: () => void;
beforeEach(() => { remove = registerInteractionPages(); });
afterEach(() => { cleanup(); remove(); });

async function renderHomeFor(businessActions: readonly string[]) {
  const client = { getMyAccess: async () => ({ roles: [], actions: { business: businessActions } }) } as unknown as RecordsClient;
  render(
    <RecordsSessionProvider session={{ client, userId: "u" }}>
      <HomePage allowedKeys={["interactions"]} appName="Stakeholder hub" />
    </RecordsSessionProvider>,
  );
  await screen.findByRole("region", { name: "Open risks" });
}

describe("Home's way in to logging", () => {
  it("fr_040 a user who may create gets the tile and the button, and the tile opens the log form", async () => {
    await renderHomeFor(["view", "create"]);
    expect((await screen.findByRole("link", { name: "Log an interaction" })).getAttribute("href")).toBe("/interactions/new");
    expect(screen.getByRole("button", { name: "Log an interaction" })).toBeTruthy();
  });

  it("fr_040 a user who may not create gets neither", async () => {
    await renderHomeFor(["view"]);
    expect(screen.queryByTestId("home-tile-log-an-interaction")).toBeNull();
    expect(screen.queryByRole("button", { name: "Log an interaction" })).toBeNull();
  });
});
