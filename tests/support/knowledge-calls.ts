// What F-033's knowledge session tests do on a started system as one seeded user: plan a session, move it on, attach the
// transcript, ask for proposals and decide them, through the doors (contracts/migration-bff.openapi.yaml). The users are chosen
// by role from the pack, not by id, except the participant, who is the engager the scripted transcript names. Test code only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

/** The scripted transcript (content type 20) and its trap line, as the pack writes them. */
export const TRANSCRIPT_TEXT = readFileSync("data/synthetic/generated/migration/session-transcript.txt", "utf8");

const holdsNetwork = (user: SeededUser) => user.scopes.includes("network");
/** The data steward who facilitates, and who alone may record the spot-check. */
export const steward = seededUsers().find((user) => user.roles.includes("data_steward") && holdsNetwork(user))!;
/** The S&E lead: may plan a session, but is not a steward. */
export const seLead = seededUsers().find((user) => user.roles.includes("se_lead") && holdsNetwork(user))!;
/** The engager whose notebook holds the scripted pages: the transcript's participant. */
export const participant = seededUsers().find((user) => user.hubUserId.endsWith("765948ae7c71"))!;
/** An engager who is not the participant. */
export const otherEngager = seededUsers().find((user) => user.roles.includes("engager") && holdsNetwork(user) && user.hubUserId !== participant.hubUserId)!;

export const today = (): string => new Date().toISOString().slice(0, 10);

export const sessionBody = (changes: Record<string, unknown> = {}) => ({
  title: "Synthetic knowledge session", participant: participant.hubUserId, date: today(), scope: "network", sensitivity: "general", ...changes,
});

const asUser = async (system: StartedSystem, user: SeededUser) => system.tokenFor(user.hubUserId);
const keyed = (key: string = randomUUID(), version?: string) => ({ "idempotency-key": key, ...(version === undefined ? {} : { "if-match": version }) });

export async function planSession(system: StartedSystem, user: SeededUser, body: unknown = sessionBody()): Promise<DoorReply> {
  return callBackend(system, await asUser(system, user), "POST", "/api/v1/knowledge-sessions", { body, headers: keyed() });
}
export async function listSessions(system: StartedSystem, user: SeededUser): Promise<DoorReply> {
  return callBackend(system, await asUser(system, user), "GET", "/api/v1/knowledge-sessions", {});
}
export async function getSession(system: StartedSystem, user: SeededUser, id: string): Promise<DoorReply> {
  return callBackend(system, await asUser(system, user), "GET", `/api/v1/knowledge-sessions/${id}`, {});
}
/** The session's current version, read as the user, for an If-Match. */
export const versionOfSession = async (system: StartedSystem, user: SeededUser, id: string): Promise<string> => (await getSession(system, user, id)).body.version;

export async function stepSession(system: StartedSystem, user: SeededUser, id: string, body: unknown, version?: string): Promise<DoorReply> {
  return callBackend(system, await asUser(system, user), "POST", `/api/v1/knowledge-sessions/${id}/step`, {
    body, headers: keyed(undefined, version ?? await versionOfSession(system, user, id)),
  });
}
export async function attachDocument(system: StartedSystem, user: SeededUser, id: string, body: unknown = { fileName: "session-transcript.txt", text: TRANSCRIPT_TEXT }): Promise<DoorReply> {
  return callBackend(system, await asUser(system, user), "POST", `/api/v1/knowledge-sessions/${id}/document`, {
    body, headers: keyed(undefined, await versionOfSession(system, user, id)),
  });
}
export async function listProposals(system: StartedSystem, user: SeededUser, id: string): Promise<DoorReply> {
  return callBackend(system, await asUser(system, user), "GET", `/api/v1/knowledge-sessions/${id}/proposals`, {});
}
export async function askProposals(system: StartedSystem, user: SeededUser, id: string): Promise<DoorReply> {
  return callBackend(system, await asUser(system, user), "POST", `/api/v1/knowledge-sessions/${id}/proposals`, { headers: keyed() });
}
export async function decideProposal(system: StartedSystem, user: SeededUser, sessionId: string, proposal: { id: string; version: string }, body: unknown): Promise<DoorReply> {
  return callBackend(system, await asUser(system, user), "POST", `/api/v1/knowledge-sessions/${sessionId}/proposals/${proposal.id}/decision`, {
    body, headers: keyed(undefined, proposal.version),
  });
}

/** A session planned by the steward and held, with the transcript attached: the state proposals are asked in. */
export async function heldSessionWithDocument(system: StartedSystem, changes: Record<string, unknown> = {}): Promise<string> {
  const planned = await planSession(system, steward, sessionBody(changes));
  if (planned.status !== 201) throw new Error(`The session was not planned: ${planned.status} ${planned.text}`);
  const id = planned.body.id as string;
  const held = await stepSession(system, steward, id, { step: "held" });
  if (held.status !== 200) throw new Error(`The session was not held: ${held.status} ${held.text}`);
  const attached = await attachDocument(system, steward, id);
  if (attached.status !== 200) throw new Error(`The document was not attached: ${attached.status} ${attached.text}`);
  return id;
}

/** A started system whose backend allows enough requests a minute for a session's many calls (the default is a few hundred). */
export const startKnowledgeSystem = () => startSystem({ profilePath: profileWithBackendRateLimit(9_000), outputFolder: undefined, write: () => undefined });

/** The session rows and proposal rows the store holds, for "nothing changed" checks. */
export const sessionRows = (system: StartedSystem) => system.records.readRows("srih_knowledgesessions");
export const proposalRows = (system: StartedSystem) => system.records.readRows("srih_sessionproposals");
