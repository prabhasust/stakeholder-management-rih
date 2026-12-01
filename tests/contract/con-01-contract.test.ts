// FR-006, FR-014, FR-018, FR-019, SIM-CON-03, SIM-CON-07, PV-04: CON-01 reads users, groups and members as the
// connector specification says, against the identity mock, read-only and across pages.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mapGraphUser } from "../../connectors/entra-directory/graph-mapping";
import { createRequestContext } from "../../connectors/shared/request-context";
import { buildCon01 } from "../helpers/con01-harness";
import { HUB_GROUP_ID, buildMiniIdentitySeed, miniAccountObjectId } from "../helpers/mini-identity-seed";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
afterAll(async () => { await identity.close(); });

const eightUserFields = "id,displayName,givenName,surname,userPrincipalName,mail,jobTitle,accountEnabled";

function selectOf(url: string): string | null {
  return new URL(url).searchParams.get("$select");
}

describe("CON-01 listings", () => {
  it("listUsers returns the seeded Evo-Sim users, across pages, each once", async () => {
    const { connector, requests, diagnostics } = buildCon01(identity);
    const result = await connector.listUsers(createRequestContext());
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.map((user) => user.objectId).sort()).toEqual([1, 2, 3].map(miniAccountObjectId).sort());
    // Two items to a page, three users: two page requests.
    expect(requests.filter((request) => request.url.includes("/graph/v1.0/users"))).toHaveLength(2);
    expect(diagnostics[0].pageCount).toBe(2);
  });

  it("listGroups returns the seeded groups", async () => {
    const result = await buildCon01(identity).connector.listGroups(createRequestContext());
    expect(result.status === "success" && result.value.map((group) => group.displayName).sort()).toEqual(
      ["SIM Fixture Hub Group", "SIM Fixture Others", "SIM Fixture Second Hub Group"],
    );
  });

  it("listGroupMembers returns the direct members of one group", async () => {
    const result = await buildCon01(identity).connector.listGroupMembers(HUB_GROUP_ID, createRequestContext());
    expect(result.status === "success" && result.value.map((member) => member.objectId).sort()).toEqual(
      [miniAccountObjectId(1), miniAccountObjectId(3)].sort(),
    );
  });

  it("asks for exactly the eight user fields in $select, and the fields of a group in the others", async () => {
    const { connector, requests } = buildCon01(identity);
    await connector.listUsers(createRequestContext());
    await connector.listGroups(createRequestContext());
    await connector.listGroupMembers(HUB_GROUP_ID, createRequestContext());
    const reads = requests.filter((request) => request.url.includes("/graph/v1.0/"));
    expect(reads.filter((request) => request.url.includes("/users")).every((request) => selectOf(request.url) === eightUserFields)).toBe(true);
    expect(reads.filter((request) => /\/groups(\?|$)/.test(request.url)).every((request) => selectOf(request.url) === "id,displayName")).toBe(true);
    expect(reads.filter((request) => request.url.includes("/members")).every((request) => selectOf(request.url) === "id,displayName")).toBe(true);
  });

  it("is read-only: the only call that is not a GET is the service token request", async () => {
    const { connector, requests } = buildCon01(identity);
    await connector.listUsers(createRequestContext());
    await connector.listGroupMembers(HUB_GROUP_ID, createRequestContext());
    const writes = requests.filter((request) => request.method !== "GET");
    expect(writes.map((request) => request.url)).toEqual([expect.stringContaining("/oauth2/v2.0/token")]);
  });

  it("a member page holding a user, a group and a service principal gives the user only; the others are counted, and it is not bad_data", async () => {
    const { connector, diagnostics } = buildCon01(identity, {
      rewrite: (url, body) => {
        if (!url.includes("/members")) return body;
        const page = JSON.parse(body) as { value: object[] };
        page.value.push(
          { "@odata.type": "#microsoft.graph.group", id: "0e5a1000-0000-5000-8000-0000000000c3", displayName: "A nested group" },
          { "@odata.type": "#microsoft.graph.servicePrincipal", id: "0e5a1000-0000-5000-8000-0000000009a1", displayName: "An application" },
        );
        return JSON.stringify(page);
      },
      settings: { pageSize: 100 },
    });
    const result = await connector.listGroupMembers(HUB_GROUP_ID, createRequestContext());
    expect(result.status === "success" && result.value.map((member) => member.objectId).sort()).toEqual(
      [miniAccountObjectId(1), miniAccountObjectId(3)].sort(),
    );
    expect(diagnostics[0].skippedMemberCount).toBe(2);
  });

  it("maps the Graph form to the same canonical value the connector returns", async () => {
    const seed = buildMiniIdentitySeed();
    const record = seed.records.find((item) => item.itemId === "DIR-USER-001") as { realInterfaceForm: unknown; mockSeedForm: Record<string, unknown> };
    const listed = await buildCon01(identity).connector.listUsers(createRequestContext());
    const canonical = listed.status === "success" ? listed.value.find((user) => user.objectId === miniAccountObjectId(1)) : undefined;
    expect(mapGraphUser(record.realInterfaceForm)).toEqual(canonical);
    expect(canonical?.userPrincipalName).toBe(record.mockSeedForm.userPrincipalName);
  });
});
