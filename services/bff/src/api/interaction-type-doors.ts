// F-016 T043 (FR-026, SC-009; contracts/interaction-bff.openapi.yaml listInteractionTypes; CR-F016-07):
// GET /api/v1/interactions/types. It gives the active types a user may pick, so a type the hub administrator has just
// added is offered with no release. A user who may change configuration also gets the whole stored list and its version,
// which F-006's setting-change door needs back. F-006 decides both; no role is named here.
import { decideAction, INTERACTION_TYPES_KEY, type UserAccess } from "../../../../packages/access-model";
import { refuse } from "../access/access-logging-steps";
import { factsOf, hiddenFieldsOf, storeTableOf } from "../access/record-facts";
import { interactionTypesOf, typesOfSettingText } from "../interactions/interaction-types";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import { TimelineReadFailure } from "../timeline/entry-kinds";
import type { InteractionDoorCall } from "./interaction-doors";
import type { RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfStoreFailure } from "./register-problems";

/** The stored list with its version, or nothing when no usable list is stored. */
async function storedListOf(reader: RegisterReader) {
  const listed = await reader.request.store.listRecords("setting", { where: { key: INTERACTION_TYPES_KEY }, fields: ["key", "value"], pageSize: 1 });
  if (listed.status === "failure") throw new TimelineReadFailure(listed);
  const row = listed.value.records[0];
  const types = typesOfSettingText(row?.value);
  if (row === undefined || types === undefined) return undefined;
  return {
    version: String(row.version),
    types: types.map(({ code, name, internalOnly, retired }) => ({ code, name, internalOnly, active: !retired })),
  };
}

const TEAMS = ["network", "retail-facing"] as const;
const LEVELS = ["general", "sensitive", "restricted"] as const;
const TEXT_FIELDS = ["summary", "notes", "decisions", "outcomes", "stakeholderViews"];

/**
 * CR-F016-08: the teams and levels F-006 would let this user create an interaction in. It only shapes the form; the
 * create door decides every create again.
 */
function creationChoicesOf(user: UserAccess) {
  const mayCreate = (team: string, sensitivity: string) =>
    decideAction(user, "create", factsOf("interaction", { scope: team, sensitivity, responsiblePerson: user.hubUserId, status: "draft" })).allowed;
  return TEAMS.map((team) => ({ team, sensitivities: LEVELS.filter((level) => mayCreate(team, level)) }))
    .filter((choice) => choice.sensitivities.length > 0);
}

/** The types, or the 403 or 503 to send in their place. */
export async function listInteractionTypesDoor(services: RegisterDoorServices, call: Omit<InteractionDoorCall, "body">): Promise<RegisterDoorOutcome> {
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return { kind: "problem", problem: { kind: "unavailable" } };
  const user = await reader.user();
  const settingsFailure = reader.settingsStoreFailure();
  if (settingsFailure !== undefined) return { kind: "problem", problem: problemOfStoreFailure(settingsFailure, "many") };
  const facts = factsOf("setting", {});
  const decision = decideAction(user, "view", facts);
  if (!decision.allowed) {
    const logged = await refuse(reader.request, "listInteractionTypes", "view", storeTableOf("setting"), decision);
    return { kind: "problem", problem: { kind: logged.error.category === "log_unavailable" ? "log_unavailable" : "not_allowed" } };
  }

  try {
    const types = [...(await interactionTypesOf(reader)).values()].filter((type) => !type.retired).map(({ code, name }) => ({ code, name }));
    const setting = decideAction(user, "edit", facts).allowed ? await storedListOf(reader) : undefined;
    // The text fields the form must not offer: the create door refuses them (F-006 FR-003).
    const hiddenFields = hiddenFieldsOf(user, "interaction").filter((field) => TEXT_FIELDS.includes(field));
    return { kind: "ok", body: { types, creationChoices: creationChoicesOf(user), hiddenFields, ...(setting === undefined ? {} : { setting }) } };
  } catch (error) {
    if (error instanceof TimelineReadFailure) return { kind: "problem", problem: problemOfStoreFailure(error.failure, "many") };
    throw error;
  }
}
