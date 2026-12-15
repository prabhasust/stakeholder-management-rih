// What the pasted-note tests do on a started system: add a note, take the column profile away from a role the way an
// administrator would, and choose the people a note's confirm needs (a note names nobody). Test code only.
import { randomUUID } from "node:crypto";
import { PLACEHOLDER_CLIENT_ROLE_ID, POLICY_SETTER_ROLE_ID } from "../../data/synthetic/hub-records";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import type { captureUserOn } from "./capture-calls";
import { caseOf, notes } from "./capture-pack-seeds";
import { externalPersonOf, internalPersonOf, interactionScopeOf } from "./interaction-writes";

type CaptureUser = Awaited<ReturnType<typeof captureUserOn>>;

export const noteText = (noteId: string): string => notes().find((note) => note.noteId === noteId)!.text;

/** The engager of CAP-C26, who holds the column profile. */
export const noteWriter = (): string => caseOf("CAP-C26").users[0].userId;

export const addNote = (user: CaptureUser, text: string, key: string = randomUUID()): Promise<DoorReply> =>
  user.post("/notes", { text }, { "idempotency-key": key });

const administrator = () => seededUsers().find((user) => user.roles.includes("hub_administrator"))!.hubUserId;

/** Changes who holds the column profile through the settings door, runs `work`, then puts the setting back. */
export async function withoutColumnProfile(system: StartedSystem, userId: string, work: () => Promise<void>): Promise<void> {
  const key = "access.columnProfileRoles";
  const roles = seededUsers().find((user) => user.hubUserId === userId)!.roles as string[];
  const token = await system.tokenFor(administrator());

  async function set(change: (current: string[]) => string[]): Promise<string[]> {
    const view = (await callBackend(system, token, "GET", "/api/v1/access/settings")).body;
    const reply = await callBackend(system, token, "PUT", `/api/v1/access/settings/${key}`, {
      body: { value: change(view.settings[key]) }, headers: { "if-match": view.versions[key], "idempotency-key": randomUUID() },
    });
    if (reply.status !== 200) throw new Error(`The setting was not changed: ${reply.status} ${reply.text}`);
    return view.settings[key];
  }

  const before = await set((current) => current.filter((role) => !roles.includes(role)));
  try {
    await work();
  } finally {
    await set(() => before);
  }
}

/** The confirm request of a note: the user chooses the type and adds a colleague and a stakeholder. */
export function noteConfirmBody(userId: string, review: DoorReply) {
  return {
    type: "meeting", occurredAt: review.body.occurredAt as string, subject: "Depot charging discussion",
    people: [
      { person: internalPersonOf(userId).id, role: PLACEHOLDER_CLIENT_ROLE_ID },
      { person: externalPersonOf(userId).id, role: POLICY_SETTER_ROLE_ID },
    ],
    scope: interactionScopeOf(userId).scope, sensitivity: "general",
  };
}
