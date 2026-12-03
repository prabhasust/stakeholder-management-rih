// T069 (TS-ELEV-11, 12, 13, 14, 17; TS-EVT-05): what only the tool can tell the hub (requests made in the tool,
// approvals the tool refused), and the rules for the cursors the hub keeps for reading those lists (D-CUR).
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readFeed } from "../../packages/security-domain/src/elevation/read-feed";
import type { ToolPage } from "../../packages/security-domain/src/ports";
import { queuedEvents, REQUESTER } from "../support/elevation-fixtures";
import { APPROVER, createElevationWorld, type ElevationWorld, OUTSIDER, SUPPORT_MEMBER } from "../support/elevation-world";

let world: ElevationWorld;
beforeEach(async () => {
  world = await createElevationWorld();
});
afterEach(async () => {
  await world.stop();
});

async function submitted(): Promise<string> {
  const outcome = await world.submit();
  if (outcome.kind !== "accepted") throw new Error(`The request was not accepted: ${outcome.kind}`);
  return outcome.requestId;
}

describe("a request made in the tool, not by the hub (US1-11)", () => {
  it("is reported once as unmatched, gives no access, and changes no hub record", async () => {
    expect((await world.createInTool("STAFF-UST-SUPPORT-02", "made-in-the-tool-1")).status).toBe(201);
    const result = await world.reconcile();
    await world.reconcile();
    await world.dispatch();

    expect(result.unmatched).toBe(1);
    const events = await world.received();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ detail: "step=unmatched", type: "privilege.elevated", user: "STAFF-UST-SUPPORT-02", record: { table: "pam_request" } });
    expect(await world.deps.store.listRequests()).toEqual([]);
  });

  it("does not report the hub's own requests as unmatched", async () => {
    await submitted();
    const result = await world.reconcile();
    expect(result.unmatched).toBe(0);
    await world.dispatch();
    expect((await world.received()).map((event) => event.detail)).toEqual(["step=requested"]);
  });
});

describe("approvals the tool itself refused (US1-12, P-16)", () => {
  it("each refused attempt is sent once as an access.denied event naming the action, the approver and the tool's code", async () => {
    const requestId = await submitted();
    world.goToMinute(5);
    expect((await world.approve(requestId, SUPPORT_MEMBER)).status).toBe(403);
    expect((await world.approve(requestId, OUTSIDER)).status).toBe(403);

    const first = await world.reconcile();
    await world.reconcile();
    await world.dispatch();

    expect(first.refusedAttempts).toBe(2);
    const denied = (await world.received()).filter((event) => event.type === "access.denied");
    expect(denied).toHaveLength(2);
    expect(denied.map((event) => event.user).sort()).toEqual([OUTSIDER, SUPPORT_MEMBER].sort());
    for (const event of denied) {
      expect(event).toMatchObject({ result: "denied", record: { table: "srih_elevationrequest", id: requestId } });
      expect(event.detail).toMatch(/^action=approve_elevation;refusal=[a-z_]+$/);
    }
    expect((await world.view(requestId)).outcome).toBe("awaiting_approval");
  });

  it("a refused attempt followed by a valid approval still gives access", async () => {
    const requestId = await submitted();
    world.goToMinute(5);
    await world.approve(requestId, REQUESTER);
    world.goToMinute(6);
    expect((await world.approve(requestId, APPROVER)).status).toBe(200);
    await world.reconcile();
    expect((await world.view(requestId)).outcome).toBe("approved");
  });
});

describe("the cursors (US1-14, US1-17)", () => {
  it("stores a cursor after a read, and a later read sends only what is new", async () => {
    await world.createInTool("STAFF-UST-SUPPORT-02", "made-in-the-tool-first");
    await world.reconcile();
    expect((await world.cursors.read("requests"))?.cursor).toBeTruthy();

    await world.createInTool("STAFF-UST-SUPPORT-03", "made-in-the-tool-second");
    const result = await world.reconcile();
    expect(result.unmatched).toBe(1);
    await world.dispatch();
    expect((await world.received()).map((event) => event.user)).toEqual(["STAFF-UST-SUPPORT-02", "STAFF-UST-SUPPORT-03"]);
  });

  it("a cursor the tool refuses is cleared and the list is read again from the start, losing nothing and sending nothing twice", async () => {
    await world.createInTool("STAFF-UST-SUPPORT-02", "made-in-the-tool-first");
    await world.reconcile();
    await world.cursors.save("requests", { cursor: "c999.0", updatedAt: world.clock.now().toISOString() });

    const result = await world.reconcile();
    await world.dispatch();

    expect(result.feedsFailed).toBe(0);
    expect((await world.received()).filter((event) => event.detail === "step=unmatched")).toHaveLength(1);
    expect((await world.cursors.read("requests"))?.cursor).not.toBe("c999.0");
  });

  it("the stored cursor does not move when the tool is down, so the next pass reads the same items", async () => {
    await world.createInTool("STAFF-UST-SUPPORT-02", "made-in-the-tool-first");
    await world.setToolFault("down");
    const messages: string[] = [];
    const result = await world.reconcileWithGroups({}, (message) => messages.push(message));

    expect(result.feedsFailed).toBe(2);
    expect(messages).toHaveLength(2);
    expect(await world.cursors.read("requests")).toBeUndefined();

    await world.setToolFault("none");
    expect((await world.reconcile()).unmatched).toBe(1);
  });
});

describe("readFeed, with a tool that refuses the cursor twice or fails part way", () => {
  const page = (items: string[], cursor: string, next?: string): ToolPage<string> => ({ items, cursor, ...(next ? { "nextPageToken": next } : {}) });

  it("stores the cursor only after every page is handled", async () => {
    const handled: string[] = [];
    const pages = [page(["a"], "c1", "t1"), page(["b"], "c2")];
    const failing = async () => {
      if (handled.length === 1) throw new Error("the tool failed on page two");
      return pages[handled.length];
    };

    await expect(readFeed("requests", world.cursors, world.clock, failing, async (item) => void handled.push(item))).rejects.toThrow("page two");
    expect(await world.cursors.read("requests")).toBeUndefined();

    await readFeed("requests", world.cursors, world.clock, async (_cursor, token) => (token ? pages[1] : pages[0]), async () => undefined);
    expect((await world.cursors.read("requests"))?.cursor).toBe("c2");
  });

  it("a second refusal is thrown, not hidden, and leaves the cursor cleared", async () => {
    await world.cursors.save("requests", { cursor: "stale", updatedAt: world.clock.now().toISOString() });
    const alwaysRefused = async () => {
      throw Object.assign(new Error("refused"), { cursorRefused: true });
    };
    await expect(readFeed("requests", world.cursors, world.clock, alwaysRefused, async () => undefined)).rejects.toThrow("refused");
    expect((await world.cursors.read("requests"))?.cursor).toBeUndefined();
  });

  it("a failure that is not a refused cursor leaves the stored cursor alone", async () => {
    await world.cursors.save("requests", { cursor: "kept", updatedAt: world.clock.now().toISOString() });
    await expect(readFeed("requests", world.cursors, world.clock, async () => { throw new Error("down"); }, async () => undefined)).rejects.toThrow("down");
    expect((await world.cursors.read("requests"))?.cursor).toBe("kept");
  });
});

describe("nothing the hub queues is lost", () => {
  it("every event from these passes is in the outbox or delivered", async () => {
    await world.createInTool("STAFF-UST-SUPPORT-02", "made-in-the-tool-first");
    await world.reconcile();
    expect(await queuedEvents(world.deps.outbox)).toHaveLength(1);
    await world.dispatch();
    expect(await queuedEvents(world.deps.outbox)).toEqual([]);
  });
});
