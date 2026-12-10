// A confirmed interaction for the F-005 tests. RS-20 (F-016) hides a draft from every user but its owner, so a test
// whose point is scope, access or search (not draft visibility) plants a confirmed interaction instead. RS-05 lets an
// interaction be confirmed only when it has an internal and an external person link, so the helper adds both, then
// confirms. All values are synthetic.
import { ok, seedPersonId, seedRoleId } from "./records-model-fixtures";
import { sample } from "./records-samples";
import type { ConnectorHarness } from "./records-connector-harness";
import type { CallContext } from "../../connectors/record-store/record-store-connector";

type Fields = Record<string, unknown>;

/**
 * Creates the interaction as a draft, links an internal and an external person, then confirms it. A test that lists
 * the interaction's links passes "retail-facing", so the two helper links span both scopes and are hidden from a
 * network-only user (T-SCP-05).
 */
export async function createConfirmedInteraction(
  harness: ConnectorHarness, context: CallContext, fields: Fields = {}, personScope: "network" | "retail-facing" = "network",
): Promise<{ id: string; version: string }> {
  const connector = harness.connector;
  const draft = ok(await connector.createRecord(context, "interaction", sample.interaction({ ...fields, status: "draft" })));
  // Seeded network people, so the links match the interaction's scope. An external person holds a stakeholder-side
  // role; an internal person holds a client-side role.
  for (const [person, side] of [[seedPersonId("internal", personScope), "client"], [seedPersonId("external", personScope), "stakeholder"]] as const) {
    ok(await connector.createRecord(context, "link", {
      person, artefact: `interaction:${draft.id}`, role: seedRoleId(side), roleSource: "user",
    }));
  }
  const confirmed = ok(await connector.updateRecord(context, "interaction", draft.id, draft.version, { status: "confirmed" }));
  return { id: draft.id, version: confirmed.version };
}
