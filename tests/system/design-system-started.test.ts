// F-050 T013 (TS-07; FR-016, FR-017, FR-044, P10): what `npm run start:local` serves is what a person sees, not what a test
// wires by hand. The system is started through the same start path the command uses; then the card read and the `trust`
// field answer for a seeded user, and the web app answers `/design-system`. The page's own content is checked by the
// style-guide spec (T031); here only that the route is served by the started web app and is not a 404.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendRequest } from "../helpers/identity-mock-harness";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { designSystemKey } from "../helpers/design-system-key";
import { registerDoors } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-07 the started system serves the card view, trust and the style-guide page", () => {
  const entry = () => designSystemKey().trust.find((candidate) => candidate.caseId === "DS-UNV-1")!;

  it("fr_016 the card read answers for a seeded user", async () => {
    const token = await system.tokenFor(entry().seededUser);
    const reply = await callBackend(system, token, "GET", `/api/v1/register/people/${entry().record}?view=card`);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.view).toBe("card");
  });

  it("fr_017 the trust field answers on the person view", async () => {
    const token = await system.tokenFor(entry().seededUser);
    const reply = await registerDoors.getPersonRecord(system, token, entry().record);
    expect(reply.status).toBe(200);
    expect(reply.body.trust).toMatchObject({ checked: "not-checked", unverified: true, whoCanSee: entry().trustStrip.whoCanSee });
  });

  it("fr_044 the web app answers /design-system with its page", async () => {
    const reply = await sendRequest(system.certificate, `${system.addresses["web-app"]}/design-system`, { method: "GET", headers: {} });
    expect(reply.status).toBe(200);
    expect(reply.text).toContain("<div id=\"root\">");
  });
});
