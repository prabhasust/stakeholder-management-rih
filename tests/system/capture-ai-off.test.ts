// F-018 T071 (TS-38; FR-029, NFR-AVL-10, FS-AIG-06): capture uses no AI. With the assistant down and the AI switch off,
// save, review, confirm and dismiss all work, nothing is asked of the assistant, and no capture module imports it.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callHub, mockCalls } from "../helpers/assistant-ask";
import { U4 } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, firstOf, storedItem } from "../support/capture-calls";
import { addNote, noteText, noteWriter } from "../support/capture-notes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Every capture module of the backend and the web app. */
function captureModules(): string[] {
  const folders = ["services/bff/src/capture", "apps/web/src/features/capture"];
  const doors = readdirSync("services/bff/src/api").filter((name) => name.startsWith("capture-"));
  return [
    ...folders.flatMap((folder) => readdirSync(folder).map((name) => join(folder, name))),
    ...doors.map((name) => join("services/bff/src/api", name)),
  ].filter((path) => /\.tsx?$/.test(path));
}

describe("TS-38 capture with the assistant down and AI switched off", () => {
  it("fr_029 save, review, confirm and dismiss succeed and the assistant is asked nothing", async () => {
    await system.runInternalPeopleSync();
    const switched = await callHub(system, "PUT", "/api/v1/ai/switch", await system.tokenFor(U4), { enabled: false });
    expect(switched.status).toBe(200);
    system.assistant.setFault("down");
    const asked = mockCalls(system).length;

    const email = firstOf("CAP-C01");
    const engager = await captureUserOn(system, email.userId);
    const review = await engager.saveAndOpen(email.reference);
    expect(review.status, review.text).toBe(200);
    const confirmed = await engager.confirm(review);
    expect(confirmed.status, confirmed.text).toBe(201);

    const writer = await captureUserOn(system, noteWriter());
    const added = await addNote(writer, noteText("CAP-NOTE-GOOD"));
    expect(added.status, added.text).toBe(201);
    const note = await writer.open(added.body.itemId);
    const dismissed = await writer.dismiss(note.body.id, note.body.version);
    expect(dismissed.status, dismissed.text).toBe(200);
    expect(storedItem(system, note.body.id)).toMatchObject({ srih_status: "dismissed" });

    expect(mockCalls(system)).toHaveLength(asked);
  });

  it("fr_029 no capture module imports the assistant", () => {
    const importing = captureModules().filter((path) => /from "[^"]*(assistant|\/ask\/|features\/ask)[^"]*"/.test(readFileSync(path, "utf8")));
    expect(importing).toEqual([]);
  });
});
