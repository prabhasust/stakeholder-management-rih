// F-033 T064 (FR-017, FR-018, FR-021; contracts/migration-bff.openapi.yaml): the two OneNote doors.
//   GET  /onenote/notebooks   listOwnNotebooks     the user's own notebooks and their sections
//   POST /onenote/imports     importOneNotePages   one step of the import (at most 20 pages)
// Both are for a user who may use capture (F-018); anyone else is refused 403 and the refusal is logged before the body or
// any notebook is looked at. Notes are read as the user through the notes gateway, so a notebook or section that is not theirs
// is the same 404 as a missing one (FS-ACC-04). The import takes an Idempotency-Key and is served once.
import { refusal } from "../../../../packages/access-model";
import { refuse } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import type { AreaDoor, AreaDoorCall, AreaDoorServices } from "../api/area-doors";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { clock, keyOf, once, problem, problemOfWrite, readyReader, refused, unavailable } from "../api/register-write-doors";
import { mayUseCapture } from "../capture/capture-access";
import type { RegisterReader } from "../register/register-reads";
import { readCursor, runImportStep, type ImportChoice } from "./import-step";
import type { UserNotes } from "./notes-gateway";

const MAX_NOTEBOOKS = 200;
const MAX_SECTIONS_PER_NOTEBOOK = 500;
const MAX_CHOSEN_NOTEBOOKS = 50;
const MAX_CHOSEN_SECTIONS = 200;
const MAX_REFERENCE = 512;
const MAX_NAME = 200;
const BODY_PROPERTIES = ["notebooks", "sections", "cursor"];

const NOT_YOUR_ROLE: RegisterDoorOutcome = {
  kind: "problem", problem: { kind: "not_allowed", field: "capture", detail: "Capture is not part of your role." },
};

/** The reader and the notes, for a user who may use capture; otherwise the refusal (logged) or `unavailable`. */
async function captureUserOf(services: AreaDoorServices, call: AreaDoorCall, operation: string, action: "view" | "create"): Promise<{ reader: RegisterReader; notes: UserNotes } | { refusal: RegisterDoorOutcome }> {
  const reader = await readyReader(services, call);
  if (!reader) return { refusal: unavailable };
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return { refusal: problemOfWrite(reader, storeFailure) };
  if (!mayUseCapture(user)) {
    const logged = await refuse(reader.request, operation, action, storeTableOf("capture-item"), refusal("action_not_allowed"));
    return { refusal: logged.error.category === "log_unavailable" ? problem("log_unavailable") : NOT_YOUR_ROLE };
  }
  const notes = services.access.notesFor?.(call.claims, call.requestId);
  return notes === undefined ? { refusal: unavailable } : { reader, notes };
}

/** A door that takes no query string: any property is refused by name. */
function noQuery(call: AreaDoorCall): RegisterDoorOutcome | undefined {
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  return undefined;
}

const listOwnNotebooks: AreaDoor = async (services, call) => {
  const found = await captureUserOf(services, call, "listOwnNotebooks", "view");
  if ("refusal" in found) return found.refusal;
  const query = noQuery(call);
  if (query) return query;
  const { reader, notes } = found;
  const notebooks = await notes.listOwnNotebooks();
  if (notebooks.status === "failure") return problemOfWrite(reader, notebooks);
  const choices = [];
  for (const notebook of notebooks.value.slice(0, MAX_NOTEBOOKS)) {
    const sections = await notes.listSections(notebook.notebookRef);
    if (sections.status === "failure") return problemOfWrite(reader, sections);
    choices.push({
      notebookRef: notebook.notebookRef, name: notebook.displayName.slice(0, MAX_NAME),
      sections: sections.value.slice(0, MAX_SECTIONS_PER_NOTEBOOK).map((section) => ({ sectionRef: section.sectionRef, name: section.displayName.slice(0, MAX_NAME) })),
    });
  }
  return { kind: "ok", body: { notebooks: choices } };
};

/** A list of references from the body: absent is empty; anything else than a short list of short texts is refused by name. */
function referencesOf(value: unknown, limit: number): string[] | undefined {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > limit) return undefined;
  return value.every((entry) => typeof entry === "string" && entry.length >= 1 && entry.length <= MAX_REFERENCE) ? (value as string[]) : undefined;
}

/** The choice a step is made for, or the name of the first property that is wrong. */
function checkedChoice(body: unknown): { ok: true; choice: ImportChoice } | { ok: false; field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { ok: false, field: "body" };
  const undeclared = Object.keys(body).find((name) => !BODY_PROPERTIES.includes(name));
  if (undeclared !== undefined) return { ok: false, field: undeclared.slice(0, 60) };
  const sent = body as Record<string, unknown>;
  const notebooks = referencesOf(sent.notebooks, MAX_CHOSEN_NOTEBOOKS);
  if (notebooks === undefined) return { ok: false, field: "notebooks" };
  const sections = referencesOf(sent.sections, MAX_CHOSEN_SECTIONS);
  if (sections === undefined) return { ok: false, field: "sections" };
  // A cursor is only meaningful with the choice it was given for, so a step names notebooks or sections every time.
  if (notebooks.length === 0 && sections.length === 0) return { ok: false, field: "notebooks" };
  if (sent.cursor === undefined) return { ok: true, choice: { notebooks, sections } };
  if (typeof sent.cursor !== "string" || sent.cursor.length > MAX_REFERENCE) return { ok: false, field: "cursor" };
  const cursor = readCursor(sent.cursor);
  return cursor === undefined ? { ok: false, field: "cursor" } : { ok: true, choice: { notebooks, sections, cursor } };
}

const importOneNotePages: AreaDoor = async (services, call) => {
  const found = await captureUserOf(services, call, "importOneNotePages", "create");
  if ("refusal" in found) return found.refusal;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const query = noQuery(call);
  if (query) return query;
  const checked = checkedChoice(call.body);
  if (!checked.ok) return refused(checked.field);
  const { reader, notes } = found;
  return once(services, call, key.key, async () => {
    const outcome = await runImportStep({ reader, notes, securityEvents: services.securityEvents, now: clock(services) }, checked.choice);
    if (outcome.kind === "not_found") return problem("not_found");
    if (outcome.kind === "failed") return problemOfWrite(reader, outcome.failure);
    return { kind: "ok", body: outcome.result };
  });
};

export const ONENOTE_DOORS: Partial<Record<string, AreaDoor>> = { listOwnNotebooks, importOneNotePages };
