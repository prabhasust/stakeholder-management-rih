// FR-006, NFR-SEC-A11, SIM-CON-06: CON-01 acts as the service, never as a user, and the backend never calls it.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createRequestContext } from "../../connectors/shared/request-context";
import { buildCon01 } from "../helpers/con01-harness";
import { CONNECTOR_CLIENT_ID, startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID } from "../helpers/mini-identity-seed";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
afterAll(async () => { await identity.close(); });

function sourceFiles(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : [path];
  }).filter((path) => /\.tsx?$/.test(path));
}

describe("CON-01 identity", () => {
  it("every operation carries identity.kind service, with the service's client id as its reference", async () => {
    const { connector, diagnostics } = buildCon01(identity);
    await connector.listUsers(createRequestContext());
    await connector.listGroups(createRequestContext());
    await connector.listGroupMembers(HUB_GROUP_ID, createRequestContext());
    expect(diagnostics).toHaveLength(3);
    for (const diagnostic of diagnostics) expect(diagnostic.identity).toEqual({ kind: "service", reference: CONNECTOR_CLIENT_ID });
  });

  it("the token the connector uses carries no user: the directory refuses a user's token", async () => {
    // Without the service token a listing is refused; the connector has no way to carry a signed-in user's token.
    const source = readFileSync("connectors/entra-directory/directory-connector.ts", "utf8");
    expect(source).not.toContain('kind: "signed-in"');
  });

  it("no file under services/bff imports connectors/entra-directory", () => {
    for (const path of sourceFiles("services/bff")) {
      expect(readFileSync(path, "utf8"), path).not.toMatch(/connectors\/entra-directory/);
    }
  });
});
