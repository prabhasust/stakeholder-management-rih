// The capture rate (TS-36; FR-027, FS-CAP-10, SC-009, DC-05): each user sees their own matched count, confirmed count and rate for
// a period, equal to the answer key. No door or parameter gives another user's, a team's or an overall figure.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn } from "../support/capture-calls";
import { DAY, key, type Rate } from "../support/capture-pack-seeds";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The key writes a day as "T" or "T-90d". The running mock moves the pack so that T is today (UTC). */
const dayOf = (written: string) =>
  new Date(Date.now() - Number(/^T-(\d+)d$/.exec(written)?.[1] ?? 0) * DAY).toISOString().slice(0, 10);
const periodOf = (expected: Rate) => `from=${dayOf(expected.from)}&to=${dayOf(expected.to)}`;
const someUser = () => captureUserOn(system, key().captureRates[0].userId);

describe("TS-36 my capture rate", () => {
  it("has figures to check, one of them with no matched meeting", () => {
    expect(key().captureRates.length).toBeGreaterThan(2);
    expect(key().captureRates.some((expected) => expected.matched === 0 && expected.rate === null)).toBe(true);
  });

  it.each(key().captureRates.map((expected) => [expected.userId, expected.from, expected] as const))(
    "fr_027 user %s from %s sees the figures of the answer key", async (userId, _from, expected) => {
      const user = await captureUserOn(system, userId);
      const reply = await user.get(`/rate?${periodOf(expected)}`);
      expect(reply.status, reply.text).toBe(200);
      expect(reply.body).toEqual({
        from: dayOf(expected.from), to: dayOf(expected.to), matched: expected.matched, confirmed: expected.confirmed, rate: expected.rate,
      });
    });

  it("fr_027 with no period it covers the 90 days that end today", async () => {
    const reply = await (await someUser()).get("/rate");
    expect(reply.status, reply.text).toBe(200);
    expect(Date.parse(reply.body.to) - Date.parse(reply.body.from)).toBe(90 * DAY);
  });

  it("fr_027 a year of 366 days is accepted and a day more is refused", async () => {
    const user = await someUser();
    expect((await user.get("/rate?from=2026-01-01&to=2027-01-01")).status).toBe(200);
    const refused = await user.get("/rate?from=2026-01-01&to=2027-01-02");
    expect([refused.status, refused.body.field, refused.body.detail])
      .toEqual([400, "range_too_long", "Choose a period of at most one year."]);
  });

  it("fr_027 a period that ends before it starts, or is not a date, is refused", async () => {
    const user = await someUser();
    for (const query of ["from=2026-12-02&to=2026-12-01", "from=yesterday", "to=2026-13-01"]) {
      expect((await user.get(`/rate?${query}`)).status, query).toBe(400);
    }
  });

  it("dc_05 no parameter names another user, a team or the whole hub", async () => {
    const user = await someUser();
    const other = key().captureRates.find((expected) => expected.userId !== user.userId)!.userId;
    for (const query of [`user=${other}`, `userId=${other}`, "team=network", "scope=all"]) {
      const reply = await user.get(`/rate?${query}`);
      expect(reply.status, query).toBe(400);
      expect(reply.text).not.toContain("matched");
    }
  });

  it("dc_05 the contract and the routes hold no other rate door", () => {
    const contract = readFileSync("specs/018-capture/contracts/capture-bff.openapi.yaml", "utf8");
    expect(contract.match(/^ {2}\/\S*rate\S*:$/gm)).toEqual(["  /api/v1/capture/rate:"]);
    const routes = readFileSync("services/bff/src/api/capture-doors.ts", "utf8");
    expect(routes.match(/row\("\w+", "[^"]*rate[^"]*"/g)).toEqual(['row("GET", "/api/v1/capture/rate"']);
  });
});
