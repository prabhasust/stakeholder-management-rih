// F-033 T086 (FR-024, FR-029; US5-s4 to US5-s7; contracts/migration-bff.openapi.yaml decideSessionProposal): the participant's decision on
// one proposal. Accept or edit creates exactly one record through the owning feature's write path, as the participant: a person as
// F-014 writes one (the row and its primary-owner assignment), an interaction as F-016 saves one (a draft). Reject creates nothing.
// An issue or a state of play cannot be added from a session until F-022 is merged (DEC-F033-02). The proposal, the record and the
// session's counts are written in ONE change set, so a decision is all or nothing, and the outcome is logged before it is written.
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import { createSuccessResult } from "../../../../connectors/shared/result";
import { decideAction } from "../../../../packages/access-model";
import type { SensitivityLevel } from "../../../../packages/security-domain/src/ports";
import { refuse } from "../access/access-logging-steps";
import { factsOf, hiddenFieldsOf, storeTableOf } from "../access/record-facts";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { problem, problemOfWrite } from "../api/register-write-doors";
import { withMigrationChangeRecorded, type MigrationRecording } from "../migration/audit";
import { interactionTypesOf } from "../interactions/interaction-types";
import { newInteractionWrites } from "../interactions/confirmed-write";
import type { InteractionInput } from "../interactions/interaction-write-input";
import { newAssignment } from "../register/owners";
import type { ProposedValues } from "./proposal-source";
import { valuesOf } from "./proposals";
import { randomUUID } from "node:crypto";

const MOST_PROPERTIES = 40;
const MOST_VALUE_CHARACTERS = 4_000;
const TEXT_FIELDS = ["summary", "notes", "decisions", "outcomes", "stakeholderViews"] as const;

export interface Decision { decision: "accept" | "edit" | "reject"; editedValues?: ProposedValues }

export function checkedDecision(body: unknown): { ok: true; value: Decision } | { ok: false; field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { ok: false, field: "body" };
  const extra = Object.keys(body).find((name) => name !== "decision" && name !== "editedValues");
  if (extra !== undefined) return { ok: false, field: extra.slice(0, 60) };
  const { decision, editedValues } = body as Record<string, unknown>;
  if (decision !== "accept" && decision !== "edit" && decision !== "reject") return { ok: false, field: "decision" };
  if (decision === "edit") {
    if (typeof editedValues !== "object" || editedValues === null || Array.isArray(editedValues)) return { ok: false, field: "editedValues" };
    const entries = Object.entries(editedValues);
    if (entries.length === 0 || entries.length > MOST_PROPERTIES) return { ok: false, field: "editedValues" };
    for (const [name, value] of entries) {
      const small = value === null || ["string", "number", "boolean"].includes(typeof value) || (Array.isArray(value) && value.every((item) => typeof item === "string"));
      if (!small || (typeof value === "string" && value.length > MOST_VALUE_CHARACTERS)) return { ok: false, field: `editedValues.${name}`.slice(0, 60) };
    }
    return { ok: true, value: { decision, editedValues: editedValues as ProposedValues } };
  }
  if (editedValues !== undefined) return { ok: false, field: "editedValues" };
  return { ok: true, value: { decision } };
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const bad = (field: string): { refusal: RegisterDoorOutcome } => ({ refusal: { kind: "problem", problem: { kind: "bad_request", field } } });
const conflict = (detail: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "conflict", detail } });

export interface DecideContext {
  recording: MigrationRecording;
  session: StoredRecord;
  proposal: StoredRecord;
  /** The proposals of the session other than this one, to see whether this was the last open one. */
  others: readonly StoredRecord[];
  /** The If-Match the caller sent: the proposal's version it read. */
  version: string;
  decision: Decision;
}

/** The writes that create the record a proposal becomes, and its id; or the problem to answer. */
async function recordWritesOf(context: DecideContext, values: ProposedValues): Promise<{ writes: ChangeSetWrite[]; created: string } | { refusal: RegisterDoorOutcome }> {
  const { reader, now } = context.recording;
  const { session, proposal } = context;
  const user = await reader.user();
  const base = { scope: text(session.scope), sensitivity: text(session.sensitivity), responsiblePerson: user.hubUserId };

  if (proposal.proposalKind === "person") {
    const linked = text(proposal.linkTo);
    if (context.decision.decision === "accept" && linked !== "") {
      // The person is in the hub already: only if the participant may open them is the link kept; otherwise a new person is made.
      const open = await reader.readOne("person", linked, ["id"]);
      if (!open.ok) return { refusal: problemOfWrite(reader, open.failure) };
      if (open.value !== undefined) return { writes: [], created: linked };
    }
    const familyName = text(values.familyName).trim();
    if (familyName === "" || familyName.length > 200) return bad("editedValues.familyName");
    const givenName = text(values.givenName).trim();
    const allowed = decideAction(user, "create", factsOf("person", { ...base, personType: "external" }));
    if (!allowed.allowed) return { refusal: await refusedLogged(reader, "decideSessionProposal", allowed) };
    const id = randomUUID();
    const fields = { familyName, ...(givenName === "" ? {} : { givenName }), ...(text(values.positionTitle) === "" ? {} : { positionTitle: text(values.positionTitle).slice(0, 200) }), personType: "external", ...base };
    return { writes: [{ action: "create", table: "person", id, fields }, newAssignment("person", id, user.hubUserId, "primary-owner", randomUUID(), now)], created: id };
  }

  // An interaction: saved as a draft, which the participant completes through F-016's own screens.
  const subject = text(values.subject).trim();
  if (subject === "" || subject.length > 200) return bad("editedValues.subject");
  const type = text(values.interactionType);
  const types = await interactionTypesOf(reader);
  if (!types.has(type) || types.get(type)!.retired) return bad("editedValues.interactionType");
  // An opinion value is written only into a field the participant may see; otherwise it stays on the proposal.
  const hidden = hiddenFieldsOf(user, "interaction");
  const texts: Record<string, string | null> = {};
  for (const field of TEXT_FIELDS) {
    const value = values[field];
    if (typeof value === "string" && value.trim() !== "" && !hidden.includes(field)) texts[field] = value.slice(0, 4_000);
  }
  const day = text(session.heldOn) || text(session.date);
  const input: InteractionInput = {
    interactionType: type, occurredAt: `${day.slice(0, 10)}T00:00:00.000Z`, subject, texts,
    scope: base.scope as InteractionInput["scope"], sensitivity: base.sensitivity as InteractionInput["sensitivity"],
  };
  const allowed = decideAction(user, "create", factsOf("interaction", { ...base, status: "draft" }));
  if (!allowed.allowed) return { refusal: await refusedLogged(reader, "decideSessionProposal", allowed) };
  // A person is not named on it: the participant adds the people and roles when they complete the draft.
  const writes = newInteractionWrites(input, user.hubUserId, { status: "draft", sourceType: "note", sourceLink: "" }, () => randomUUID());
  return { writes, created: writes[0].id };
}

async function refusedLogged(reader: DecideContext["recording"]["reader"], operation: string, decision: Parameters<typeof refuse>[4]): Promise<RegisterDoorOutcome> {
  const logged = await refuse(reader.request, operation, "create", storeTableOf("session-proposal"), decision);
  return logged.error.category === "log_unavailable" ? problem("log_unavailable") : problem("not_allowed");
}

/** Decides one proposal. The checks that need no store come first, so nothing is written for a decision that cannot be taken. */
export async function decideProposalStep(context: DecideContext): Promise<RegisterDoorOutcome> {
  const { recording, session, proposal, decision } = context;
  const { reader } = recording;
  if (proposal.status !== "open") return conflict("wrong_status");
  const isRejection = decision.decision === "reject";
  if (!isRejection && (proposal.proposalKind === "issue" || proposal.proposalKind === "state-of-play")) return conflict("not_available_yet");

  const values = decision.decision === "edit" ? decision.editedValues! : valuesOf(proposal.proposedValues);
  const made = isRejection ? { writes: [] as ChangeSetWrite[], created: undefined } : await recordWritesOf(context, values);
  if ("refusal" in made) return made.refusal;

  const user = await reader.user();
  const status = isRejection ? "rejected" : decision.decision === "edit" ? "edited" : "accepted";
  const lastOne = context.others.every((other) => other.status !== "open");
  const confirmed = Number(session.recordsConfirmed ?? 0) + (isRejection ? 0 : 1);
  const writes: ChangeSetWrite[] = [
    ...made.writes,
    {
      action: "update", table: "session-proposal", id: proposal.id, version: context.version,
      changes: {
        status, decidedBy: user.hubUserId, decidedAt: recording.now.toISOString(),
        ...(made.created === undefined ? {} : { createdRecord: made.created }),
        // An edited proposal keeps the values it was accepted with; an opinion value kept back from the record stays on it too.
        ...(decision.decision === "edit" ? { proposedValues: JSON.stringify(values) } : {}),
      },
    },
    { action: "update", table: "knowledge-session", id: session.id, version: text(session.version), changes: { recordsConfirmed: confirmed, ...(lastOne ? { status: "confirmed" } : {}) } },
  ];
  const written = await withMigrationChangeRecorded(recording, {
    step: "session-decide", action: "edit", table: "session-proposal", id: proposal.id, scope: text(session.scope), sensitivity: text(session.sensitivity) as SensitivityLevel,
    call: async () => {
      const applied = await reader.applyChangeSet(writes);
      return applied.status === "success" ? createSuccessResult({ operation: "decideSessionProposal", value: applied.value }) : applied;
    },
  });
  if (written.status === "failure") return problemOfWrite(reader, written);
  return {
    kind: "ok",
    body: { status, ...(made.created === undefined ? {} : { createdRecord: made.created }), sessionStatus: lastOne ? "confirmed" : text(session.status) },
  };
}
