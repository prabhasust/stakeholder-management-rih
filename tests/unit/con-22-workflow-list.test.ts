// No environment may enable a workflow that is not on the approved list (F-040 FR-017; ADR-F040-03). Test: T-WFL-02.
import "../support/offline-setup";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readMessagingSettings } from "../../connectors/azure-integration/settings";

const ADR = "specs/040-azure-integration-services-connector/architecture/ADR-F040-03-enabled-workflow-list.md";

/** The workflow names of the ADR's table rows approved for an environment other than the mock. */
function approvedNames(): string[] {
  return readFileSync(ADR, "utf8").split("\n")
    .map((line) => line.split("|").map((cell) => cell.trim()))
    .filter((cells) => cells[1]?.startsWith("`") && !cells[2].startsWith("simulated only"))
    .map((cells) => cells[1].replaceAll("`", ""));
}

/** Every value of CON22_ENABLED_WORKFLOWS anywhere in a profile. */
function enabledIn(node: unknown): string[] {
  if (node === null || typeof node !== "object") return [];
  return Object.entries(node).flatMap(([key, value]) =>
    key === "CON22_ENABLED_WORKFLOWS" ? String(value).split(",").map((name) => name.trim()).filter(Boolean) : enabledIn(value));
}

/** The names a non-simulated profile enables that the list does not hold. */
function unlisted(profiles: unknown[]): string[] {
  const hosted = profiles.filter((profile) => !JSON.stringify(profile).includes('"CON22_MODE":"simulated"'));
  return hosted.flatMap(enabledIn).filter((name) => !approvedNames().includes(name));
}

const profilesIn = (folder: string) => readdirSync(folder).filter((name) => name.endsWith(".json"))
  .map((name) => JSON.parse(readFileSync(join(folder, name), "utf8")) as unknown);

describe("t_wfl_02 enabled workflows", () => {
  it("are all on the approved list in every environment profile", () => {
    const profiles = [...profilesIn("infra/profiles"), ...profilesIn("tests/fixtures/environment-profiles")];
    expect(profiles.length).toBeGreaterThan(0);
    expect(unlisted(profiles)).toEqual([]);
  });

  it("a name that is not on the list is caught, the mock's own included", () => {
    const planted = [{ connectors: { CON22_ENABLED_WORKFLOWS: "an-unapproved-workflow,srih-sim-event-relay" } }];
    expect(unlisted(planted)).toEqual(["an-unapproved-workflow", "srih-sim-event-relay"]);
  });

  it("sandbox starts with none", () => {
    expect(approvedNames()).toEqual([]);
    const sandbox = readMessagingSettings({
      CON22_MODE: "sandbox", CON22_SANDBOX_MESSAGING_URL: "https://a.servicebus.windows.net", CON22_SANDBOX_WORKFLOW_URL: "https://a.azurewebsites.net",
      CON22_PROCESSING_LOCATION: "australiaeast", CON22_PERMISSION_APPROVED: "true", CON22_LIMITS_APPROVED: "true",
      CON22_QUEUE: "q", CON22_TOPIC: "t", CON22_SUBSCRIPTION: "s", CON22_HELD_ASIDE_QUEUE: "h",
    }, { hasTokenSource: true, hasTestOnlyClasses: false });
    expect(sandbox.enabledWorkflows).toEqual([]);
  });
});
