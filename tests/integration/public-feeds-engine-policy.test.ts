// T056 (FR-021, US2-4; T-ENG-02): the engine plays a `policy.publish` of the engine-held consultation PACK-ITEM-730003.
// CON-15, with the credential the engine granted on that run, reads it from its step time with the step's `closesAt`;
// it leaves the open list once the run's clock passes `closesAt`; a second step for the same item with a later
// `closes_at` leaves exactly one consultation with the new time (spec edge case, feeds mock intake rules).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  grantFor, playEveryStep, readOpenConsultations, readPolicyItems, startEngineSources, type EngineSources,
} from "../helpers/public-sources-engine";

let sources: EngineSources;
beforeAll(async () => { sources = await startEngineSources(); });
afterAll(async () => { await sources.close(); });

const CONSULTATION_ID = "PACK-ITEM-730003";
const ORGANISATION = "Independent Competition and Regulatory Commission";
const wednesday5pm = Date.parse("2026-12-09T17:00:00+11:00");
const friday5pm = Date.parse("2026-12-11T17:00:00+11:00");

describe("FR-021 a published consultation is read from its step time with the step's closing time (T-ENG-02)", () => {
  it("fr_021 the consultation is open after the step, with its questions, paper reference and the step's closesAt", async () => {
    const run = await sources.start("consultation-publish");
    await run.trigger();
    const stepTime = Date.parse(run.log()[0].simulatedTime);

    expect(run.log()[0].outcome).toBe("played");
    const open = await readOpenConsultations(sources.feedsReader(grantFor(run, "SYS-013")));
    const published = open.find((consultation) => consultation.itemId === CONSULTATION_ID);
    expect(published).toMatchObject({ organisationName: ORGANISATION, paper: { fileType: "application/pdf" } });
    expect(published?.questions.length).toBeGreaterThan(0);
    expect(Date.parse(published?.opensAt as string)).toBe(stepTime);
    expect(Date.parse(published?.closesAt as string)).toBe(wednesday5pm);
  });

  it("fr_021 the policy read lists the same consultation, with the same item id, from its step time", async () => {
    const run = await sources.start("consultation-publish");
    await run.trigger();

    const items = await readPolicyItems(sources.feedsReader(grantFor(run, "SYS-013")));

    const listed = items.filter((item) => item.itemId === CONSULTATION_ID);
    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({ itemKind: "consultation", organisationName: ORGANISATION });
    expect(Date.parse(listed[0].publishedAt)).toBe(Date.parse(run.log()[0].simulatedTime));
  });

  it("fr_021 once the run's clock is after closesAt the consultation leaves the open list", async () => {
    const run = await sources.start("consultation-publish");
    await run.trigger();
    const grant = grantFor(run, "SYS-013");
    const reader = sources.feedsReader(grant);
    expect((await readOpenConsultations(reader)).map((consultation) => consultation.itemId)).toContain(CONSULTATION_ID);

    sources.simulation.env.manager.setClock(grant.runId, "2026-12-10T09:00:00+11:00", 0);

    expect((await readOpenConsultations(reader)).map((consultation) => consultation.itemId)).not.toContain(CONSULTATION_ID);
  });

  it("fr_021 a second publish with a later closes_at leaves exactly one consultation, with the new closesAt", async () => {
    const run = await sources.start("consultation-republish");
    await playEveryStep(run);

    expect(run.log().map((entry) => entry.outcome)).toEqual(["played", "played"]);
    const reader = sources.feedsReader(grantFor(run, "SYS-013"));
    const open = (await readOpenConsultations(reader)).filter((consultation) => consultation.itemId === CONSULTATION_ID);
    const listed = (await readPolicyItems(reader)).filter((item) => item.itemId === CONSULTATION_ID);
    expect(open).toHaveLength(1);
    expect(Date.parse(open[0].closesAt)).toBe(friday5pm);
    expect(listed).toHaveLength(1);
  });

  it("fr_021 the start command's run does not hold a consultation the engine played in its own run", async () => {
    const run = await sources.start("consultation-publish");
    await run.trigger();
    const { manager } = sources.simulation.env;
    const otherRun = manager.create("MOCK-TEST-PERSONA", "sys-013");
    manager.setClock(otherRun.runId, "2026-12-08T00:00:00.000Z", 0);
    const credential = manager.issueFixedPersonaCredential(otherRun.runId, "MOCK-FEEDS-SERVICE-PERSONA");

    const open = await readOpenConsultations(
      sources.feedsReader({ systemId: "SYS-013", runId: otherRun.runId, credential: credential?.credential as string }),
    );

    expect(open.map((consultation) => consultation.itemId)).not.toContain(CONSULTATION_ID);
  });
});
