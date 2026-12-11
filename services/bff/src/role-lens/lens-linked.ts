// F-015 T024 (FR-001, FR-004, FR-006, FR-010; CR-F015-02 part B): `listLinkedRecords`, a person's or an organisation's linked
// commitments, issues, risks and documents under a role lens.
// The lists are F-014's own (the person's, or the organisation's people and units, the first 300 people by id), read as the
// signed-in user. The lens is a keep rule applied to each list before it is cut at 100, so `more` counts only matching records:
// a record is kept when, for each chosen role, some link the user may open on that record holds the role. The link may be any
// person's (W-07: "records where anyone held the chosen role"), but its person must be one the user may open (RS-03).
// Reads: the matching links are asked for by the record ids the page already holds, so the 5,000-link limit of a whole-table
// lens read does not apply here and the answer is never short.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { PAGE_ROLL_UP_UNIT_PAGES } from "../api/register-doors";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "../api/register-door-call";
import { problemOfStoreFailure } from "../api/register-problems";
import { artefactsOf, contactOf } from "../register/register-facts";
import { linkedListsOf } from "../register/linked-records";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import { rollUpOf } from "../register/roll-up";
import { readLensInput, type RoleLensChoice } from "./lens-input";
import { readRoles } from "./lens-choices";
import { openablePeople } from "./lens-records";
import { TimelineReadFailure } from "../timeline/entry-kinds";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const refused = (field: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
const notFound: RegisterDoorOutcome = { kind: "problem", problem: { kind: "not_found" } };
const unavailable: RegisterDoorOutcome = { kind: "problem", problem: { kind: "unavailable" } };

/** The query as one value per name, or the name at fault (a name sent twice is refused, as the register's doors do). */
function singleValues(query: URLSearchParams): Record<string, string> | { field: string } {
  const values: Record<string, string> = {};
  for (const name of new Set(query.keys())) {
    if (query.getAll(name).length > 1) return { field: name.slice(0, 60) };
    values[name] = query.get(name)!;
  }
  return values;
}

/** The ids of the records, among `artefactIds`, that hold each chosen role on a link the user may open (both roles: both). */
async function recordsMatching(reader: RegisterReader, artefactIds: readonly string[], lens: RoleLensChoice): Promise<{ ok: true; ids: Set<string> } | { ok: false; failure: ConnectorFailureResult }> {
  let kept = new Set(artefactIds);
  for (const role of [lens.internalRole, lens.externalRole]) {
    if (role === null || kept.size === 0) continue;
    const links = await reader.listIn("link", "artefact", [...kept], { where: { role }, fields: ["artefact", "person", "role"] });
    if (!links.ok) return links;
    const people = await openablePeople(reader.request, links.value.map((link) => String(link.person ?? "")).filter((id) => id !== ""));
    if (!people.ok) return people;
    const holding = new Set<string>();
    for (const link of links.value) {
      if (typeof link.artefact === "string" && people.value.has(String(link.person))) holding.add(link.artefact);
    }
    kept = new Set([...kept].filter((id) => holding.has(id)));
  }
  return { ok: true, ids: kept };
}

export async function listLinkedRecordsDoor(services: RegisterDoorServices, call: RegisterDoorCall & { route: { kind?: string; id?: string } }): Promise<RegisterDoorOutcome> {
  const { kind, id } = call.route;
  if (kind !== "people" && kind !== "organisations") return refused("kind");
  if (id === undefined || !UUID.test(id)) return refused("id");
  const values = singleValues(call.query);
  if ("field" in values) return refused(values.field);
  const unknown = Object.keys(values).find((name) => name !== "internalRole" && name !== "externalRole");
  if (unknown !== undefined) return refused(unknown.slice(0, 60));
  // The page's own read is the All contexts read: this door needs a role.
  if (values.internalRole === undefined && values.externalRole === undefined) return refused("internalRole");

  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  const problemOf = (failure: ConnectorFailureResult): RegisterDoorOutcome => ({ kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, "one") });
  try {
    const input = readLensInput(values, await readRoles(reader));
    if (!input.ok) return refused(input.field);

    // The record itself must be one the user may open: a hidden one is the same 404 as a missing one.
    const table = kind === "people" ? "person" : "organisation";
    const read = await reader.readOne(table, id, [kind === "people" ? "fullName" : "name"]);
    if (!read.ok) return problemOf(read.failure);
    if (read.value === undefined) return notFound;

    let people = [id.toLowerCase()];
    let rollUpComplete = true;
    if (kind === "organisations") {
      // As F-014's page: with no hierarchy queries the roll-up cannot be told, so the page does not guess.
      if (services.access.registerStore === undefined) return unavailable;
      const rollUp = await rollUpOf(reader, read.value.id, PAGE_ROLL_UP_UNIT_PAGES);
      if (!rollUp.ok) return rollUp.failure.error.category === "unavailable" ? unavailable : problemOf(rollUp.failure);
      people = rollUp.value.people;
      rollUpComplete = rollUp.value.complete;
    }
    const contact = await contactOf(reader, people);
    if (!contact.ok) return problemOf(contact.failure);
    const artefacts = await artefactsOf(reader, contact.value);
    if (!artefacts.ok) return problemOf(artefacts.failure);

    const everyRecord = [...artefacts.value.commitments, ...artefacts.value.issues, ...artefacts.value.risks, ...artefacts.value.documents].map((row) => row.id);
    const matching = await recordsMatching(reader, everyRecord, input.lens);
    if (!matching.ok) return problemOf(matching.failure);
    return { kind: "ok", body: { linked: linkedListsOf(contact.value.links, artefacts.value, (artefactId) => matching.ids.has(artefactId)), rollUpComplete } };
  } catch (error) {
    // A failed settings read is told as the store failure it was, never as a refusal of the user.
    if (error instanceof TimelineReadFailure) return { kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? error.failure, "many") };
    throw error;
  }
}
