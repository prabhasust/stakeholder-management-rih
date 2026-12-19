// F-031 T080, T087 (FR-016, FR-017, FR-019, FR-021; contract `getWeeklyDigest`, `getDigestChoice`, `changeDigestChoice`):
//   GET /api/v1/digest                the signed-in user's weekly digest, built now as that user and never stored
//   GET /api/v1/me/digest-choice      the user's own channel and day, or the defaults
//   PUT /api/v1/me/digest-choice      save the user's own channel and day (last write wins)
// The role step is first on all three, before any record is read: a user without `view` on business records with no further condition
// (the hub administrator, compliance reviewer and support administrator alone) gets 403 and nothing about a record, a name or a count. The
// refusal is logged with a receipt as F-006 does. A setting that cannot be read gives 503; nothing is guessed (A-10).
import { refusal } from "../../../../packages/access-model";
import { refuse } from "../access/access-logging-steps";
import { digestChoiceOf, readChoiceView, saveChoice } from "../digest/digest-choice";
import { mayViewAnyBusiness, readWeeklyDigest } from "../digest/digest-views";
import type { RegisterReader } from "../register/register-reads";
import { badRequest, readerOf, readFailure, unavailable, type DataQualityDoor, type DataQualityDoorOutcome } from "./data-quality-door-call";
import { clock, keyOf, once, problem as problemOf, problemOfWrite } from "./register-write-doors";

/** The role step shared by the three doors: undefined when the user may go on, else the refusal (403, or 503 when it cannot be logged). */
async function roleStepRefusal(reader: RegisterReader, operation: string): Promise<DataQualityDoorOutcome | undefined> {
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return readFailure(reader, storeFailure);
  if (mayViewAnyBusiness(user)) return undefined;
  const logged = await refuse(reader.request, operation, "view", "person", refusal("action_not_allowed"));
  return problemOf(logged.error.category === "log_unavailable" ? "log_unavailable" : "not_allowed");
}

export const getWeeklyDigestDoor: DataQualityDoor = async (services, call) => {
  const reader = readerOf(services, call);
  if (reader === undefined) return unavailable;
  const refused = await roleStepRefusal(reader, "getWeeklyDigest");
  if (refused) return refused;

  const read = await readWeeklyDigest(reader, clock(services));
  if (!read.ok) return readFailure(reader, read.failure, "many");
  return read.value.kind === "digest" ? { kind: "ok", body: read.value.body } : unavailable;
};

async function choiceReply(reader: RegisterReader): Promise<DataQualityDoorOutcome> {
  const read = await readChoiceView(reader);
  if (!read.ok) return readFailure(reader, read.failure);
  return read.value === null ? unavailable : { kind: "ok", body: read.value };
}

export const getDigestChoiceDoor: DataQualityDoor = async (services, call) => {
  const reader = readerOf(services, call);
  if (reader === undefined) return unavailable;
  const refused = await roleStepRefusal(reader, "getDigestChoice");
  return refused ?? choiceReply(reader);
};

export const changeDigestChoiceDoor: DataQualityDoor = async (services, call) => {
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const choice = digestChoiceOf(call.body);
  if ("field" in choice) return badRequest(choice.field);
  const reader = readerOf(services, call);
  if (reader === undefined) return unavailable;
  const refused = await roleStepRefusal(reader, "changeDigestChoice");
  if (refused) return refused;

  // A repeated key is given the kept reply only now that the role step has decided again (P7).
  return once(services, call, key.key, async () => {
    const written = await saveChoice(reader, choice);
    if (written.status !== "success") return problemOfWrite(reader, written);
    const read = await choiceReply(reader);
    return read.kind === "ok" ? read : problemOf("outcome_unknown");
  });
};
