// F-027 T062 (T-AI-01; FR-027, FS-AIG-06, NFR-AVL-10, NFR-AI-11, NFR-AI-12): dashboards, exports, the board pack and
// personal views use no AI. With the AI switch off, and with the assistant down, every route answers as usual and the
// assistant is never called.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { BOARD_PACK_PATH, exportPath, post } from "../helpers/reports-export";
import { figuresOfReply, startReportsSystem, viewPath, VIEW_IDS, type ReportsSystem, type ViewReply } from "../helpers/reports-system";
import { callViews, newView } from "../helpers/reports-views";

const VIEWER = "V4-EXEC-RES";

let hub: ReportsSystem;
let usual: Record<string, Record<string, number>>;
beforeAll(async () => {
  hub = await startReportsSystem();
  usual = await figuresOfViews();
}, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

async function figuresOfViews(): Promise<Record<string, Record<string, number>>> {
  const figures: Record<string, Record<string, number>> = {};
  for (const view of VIEW_IDS.filter((id) => id !== "engager")) {
    const reply = await hub.get(VIEWER, viewPath(view));
    expect(reply.status, reply.text).toBe(200);
    figures[view] = figuresOfReply(reply.body as ViewReply);
  }
  return figures;
}

const assistantCalls = () => hub.system.assistant.mock.statusView(hub.system.assistant.runId).requests.length;

/** The status of every route of this feature, one call each, in the order a user would make them. */
async function everyRoute(): Promise<number[]> {
  const exported = await post(hub, VIEWER, exportPath("board"), { format: "xlsx", filters: {} });
  const pack = await post(hub, VIEWER, BOARD_PACK_PATH, { filters: {} });
  const access = await hub.get(VIEWER, "/api/v1/dashboards");
  const figure = Object.entries(usual.executive).find(([, count]) => count > 0)![0];
  const rows = await hub.get(VIEWER, `/api/v1/dashboards/executive/rows?figure=${encodeURIComponent(figure)}`);

  const created = await callViews(hub, VIEWER, "", { method: "POST", body: newView(`AI off ${assistantCalls()}-${Math.random()}`, []) });
  const { id, version } = created.json() as { id: string; version: string };
  const listed = await callViews(hub, VIEWER, "?listId=register-stakeholders");
  const opened = await callViews(hub, VIEWER, `/${id}`);
  const renamed = await callViews(hub, VIEWER, `/${id}`, { method: "PATCH", body: { name: `Renamed ${Math.random()}` }, version });
  const deleted = await callViews(hub, VIEWER, `/${id}`, { method: "DELETE", version: (renamed.json() as { version: string }).version });
  return [exported, pack, access, rows, created, listed, opened, renamed, deleted].map((reply) => reply.status);
}

const ALL_ANSWERED = [200, 200, 200, 200, 201, 200, 200, 200, 204];

function switchAiOff(): void {
  const setting = hub.system.records.readRows("srih_settings").find((row) => row.srih_key === "ai.enabled")!;
  expect(setting.srih_value, "the switch starts on").toBe("true");
  hub.system.records.changeRow("srih_settings", String(setting.srih_settingid), { srih_value: "false" });
}

describe("T-AI-01 no AI is used", () => {
  // Also after a failed case, so the next one starts with the switch on and the assistant up.
  afterEach(() => {
    hub.system.records.reset();
    hub.system.assistant.reset();
  });

  it.each([
    ["with the AI switch off", switchAiOff],
    ["with the assistant down", () => hub.system.assistant.setFault("down")],
  ])("fr_027 every route answers the same %s", async (_name, make) => {
    make();
    const before = assistantCalls();

    expect(await figuresOfViews()).toEqual(usual);
    expect(await everyRoute()).toEqual(ALL_ANSWERED);
    expect(assistantCalls()).toBe(before);
  }, 120_000);
});
