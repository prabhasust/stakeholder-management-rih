// F-014 T015 (TS-39; NFR-001, NFR-PERF-02, NFR-PERF-03): the register's speed on the started system, simulated mode,
// Local pack. `npm run test:perf:register`.
// Binding:
// - at least 95% of loads of the stakeholder list, a person page and an organisation page show content within 3 s;
// - at least 95% of register searches show results within 5 s;
// - store calls per door stay within the plan's budget: list ≤ 24 (CR-F014-10), person page ≤ 8, organisation page ≤ 16;
// - an organisation with more than 300 visible people says `rollUpComplete: false` and still makes ≤ 16 store calls.
// The store-call part starts a system of its own in this process (`startSystem()`), so the records mock's request log
// can be read; calls are counted by the request id the test sends. Figures: test-results/register-performance.json.
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { WIDE_ORGANISATION_PEOPLE, wideOrganisationPlan } from "../../data/synthetic/register-wide-organisation";
import { callBackend } from "../helpers/record-doors";
import { startSystem } from "../helpers/started-system";
import { moveTo, signInAsSeeded, webMode } from "../e2e/framework-support";
import { keyEntries, registerDoors, seedRow, seedTable, userMayOpen } from "../support/register-doors";
import { newOrganisationBody } from "../support/register-writes";


const RUNS = 200;
/** A seeded data steward of the network scope: they may create there (F-006), and then open what they made. */
function creator(): string {
  const users = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
  const steward = users.find((user) => user.roles.includes("data_steward") && user.scopes.includes("network"));
  if (!steward) throw new Error("The pack has no data steward of the network scope.");
  return steward.hubUserId;
}
const BUDGET = { p95PageLoadMs: 3000, p95SearchMs: 5000, storeCalls: { list: 24, person: 8, organisation: 16 } };

test.skip(webMode() !== "simulated", "The register is measured in the simulated build only.");

/** The value at or below which 95% of the measurements fall (nearest rank). */
function p95(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(0.95 * sorted.length) - 1];
}

/** A seeded user of the key with a person and an organisation they may open, so every page has content. */
function readerAndRecords(): { user: string; person: string; organisation: string } {
  for (const entry of keyEntries()) {
    if (entry.record?.found !== true) continue;
    const person = seedTable("contacts").find((row) => userMayOpen(entry.seededUser, row) && row.row.statecode !== 1);
    const organisation = seedTable("accounts").find((row) => userMayOpen(entry.seededUser, row) && row.row.statecode !== 1);
    if (person && organisation) return { user: entry.seededUser, person: person.id, organisation: organisation.id };
  }
  throw new Error("The register key names no user who may open a person and an organisation.");
}

async function waitForContent(page: Page, testId: string): Promise<void> {
  const area = page.getByTestId(testId);
  // Whichever comes first: a card, a heading, the empty state or an error. `first()` because a page shows several.
  const shown = area.locator("[data-stakeholder-id]").or(area.getByRole("heading")).or(area.getByTestId("empty-state")).or(area.getByRole("alert"));
  await expect(shown.first()).toBeVisible();
}

/** Loads one address `RUNS` times, each a full load, timed until the page's content shows. */
async function measureLoads(page: Page, path: string, testId: string): Promise<{ loadsMs: number[]; p95Ms: number }> {
  const loadsMs: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    const started = Date.now();
    await moveTo(page, path);
    await waitForContent(page, testId);
    loadsMs.push(Date.now() - started);
  }
  return { loadsMs, p95Ms: p95(loadsMs) };
}

const results: Record<string, unknown> = { budget: BUDGET, runs: RUNS };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/register-performance.json", `${JSON.stringify(results, null, 2)}\n`);
});

/**
 * The identity mock limits token requests per minute (F-004), and a part run straight after another is told the
 * sign-in service is busy (Observed in F-013 T034). Every part after the first waits out that minute, outside the
 * measurement.
 */
const IDENTITY_MOCK_WINDOW_MS = 61_000;
let aPartHasRun = false;
async function signInForPart(page: Page, user: string): Promise<void> {
  if (aPartHasRun) await page.waitForTimeout(IDENTITY_MOCK_WINDOW_MS);
  aPartHasRun = true;
  await signInAsSeeded(page, user);
}

test("the stakeholder list meets the page-load budget", async ({ page }) => {
  const { user } = readerAndRecords();
  await signInForPart(page, user);
  const list = await measureLoads(page, "/stakeholders", "stakeholder-list");
  results.list = list;
  expect(list.p95Ms, "list: p95 page load").toBeLessThanOrEqual(BUDGET.p95PageLoadMs);
});

test("the person page meets the page-load budget", async ({ page }) => {
  const { user, person } = readerAndRecords();
  await signInForPart(page, user);
  const personPage = await measureLoads(page, `/stakeholders/people/${person}`, "person-page");
  results.person = personPage;
  expect(personPage.p95Ms, "person page: p95 page load").toBeLessThanOrEqual(BUDGET.p95PageLoadMs);
});

test("the organisation page meets the page-load budget", async ({ page }) => {
  const { user, organisation } = readerAndRecords();
  await signInForPart(page, user);
  const organisationPage = await measureLoads(page, `/stakeholders/organisations/${organisation}`, "organisation-page");
  results.organisation = organisationPage;
  expect(organisationPage.p95Ms, "organisation page: p95 page load").toBeLessThanOrEqual(BUDGET.p95PageLoadMs);
});

test("register searches meet the search budget", async ({ page }) => {
  const { user, person } = readerAndRecords();
  await signInForPart(page, user);
  // Search terms are the given names of people the user may open, so each search finds something.
  const terms = seedTable("contacts").filter((row) => userMayOpen(user, row)).map((row) => String(row.row.firstname));
  terms.unshift(String(seedRow(person)?.row.firstname));
  await moveTo(page, "/stakeholders");
  await waitForContent(page, "stakeholder-list");
  const searchesMs: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    const box = page.getByLabel("Search stakeholders");
    await box.fill(terms[run % terms.length]);
    const started = Date.now();
    await box.press("Enter");
    await waitForContent(page, "stakeholder-list");
    searchesMs.push(Date.now() - started);
  }
  results.search = { searchesMs, p95Ms: p95(searchesMs) };
  expect(p95(searchesMs), "search: p95").toBeLessThanOrEqual(BUDGET.p95SearchMs);
});

test("store calls per door stay within budget, and a wide organisation's roll-up says it is incomplete", async () => {
  const system = await startSystem();
  try {
    const { user, person, organisation } = readerAndRecords();
    const token = await system.tokenFor(user);
    // The store calls a door made for its page: every call the records mock logged with the door's request id, less
    // F-006's access-log entries (written by the service identity for restricted rows, F-006's own rule, not a read).
    const storeCalls = (requestId: string) => system.records.requestLog()
      .filter((entry) => entry.requestIdentifier === requestId && !entry.outcome.startsWith("createAccessLogEntry")).length;
    // The same calls grouped by what they were, so a count over budget says which reads made it.
    const callsByKind = (requestId: string) => {
      const kinds: Record<string, number> = {};
      for (const entry of system.records.requestLog()) {
        if (entry.requestIdentifier !== requestId || entry.outcome.startsWith("createAccessLogEntry")) continue;
        kinds[entry.outcome] = (kinds[entry.outcome] ?? 0) + 1;
      }
      return kinds;
    };
    const ids = { list: randomUUID(), person: randomUUID(), organisation: randomUUID(), wide: randomUUID() };

    const counted: Record<string, number> = {};
    const list = await registerDoors.listStakeholders(system, token, {}, ids.list);
    expect(list.status).toBe(200);
    counted.list = storeCalls(ids.list);
    const kinds: Record<string, Record<string, number>> = { list: callsByKind(ids.list) };
    const personReply = await registerDoors.getPersonRecord(system, token, person, ids.person);
    expect(personReply.status).toBe(200);
    counted.person = storeCalls(ids.person);
    kinds.person = callsByKind(ids.person);
    const organisationReply = await registerDoors.getOrganisationRecord(system, token, organisation, ids.organisation);
    expect(organisationReply.status).toBe(200);
    counted.organisation = storeCalls(ids.organisation);
    kinds.organisation = callsByKind(ids.organisation);

    // The wide organisation, made through the register's own create doors by a seeded user who may create in the
    // network scope (the data steward persona); it is then that user's to read.
    const creatorToken = await system.tokenFor(creator());
    const template = seedRow(organisation)!.row;
    // A seeded organisation may hold a word where the register holds an id, so the helper picks usable ids.
    const usable = newOrganisationBody(seedRow(organisation)!, "network", "general");
    const references = { group: String(usable.group), organisationType: String(usable.organisationType), organisationStatus: String(usable.organisationStatus) };
    const names = seedTable("contacts").filter((row) => row.row.srih_persontype !== "internal").map((row) => ({ givenName: String(row.row.firstname), familyName: String(row.row.lastname) }));
    const plan = wideOrganisationPlan(String(template.name), references, names);
    const created = await callBackend(system, creatorToken, "POST", "/api/v1/register/organisations", { body: plan.organisation, headers: { "idempotency-key": randomUUID() } });
    expect(created.status, created.text).toBe(201);
    const wideId = String((created.body as { id: string }).id);
    for (const [index, fields] of plan.people(wideId).entries()) {
      // The backend allows 120 calls a minute per client. On 429 the same key is sent again after a pause, so a
      // call that did get through is answered with its kept reply, never made twice.
      const key = randomUUID();
      let madePerson = await callBackend(system, creatorToken, "POST", "/api/v1/register/people", { body: fields, headers: { "idempotency-key": key } });
      for (let attempt = 0; attempt < 20 && madePerson.status === 429; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 3_000));
        madePerson = await callBackend(system, creatorToken, "POST", "/api/v1/register/people", { body: fields, headers: { "idempotency-key": key } });
      }
      expect(madePerson.status, `person ${index}: ${madePerson.text}`).toBe(201);
    }
    const wide = await registerDoors.getOrganisationRecord(system, creatorToken, wideId, ids.wide);
    expect(wide.status).toBe(200);
    expect(wide.body.rollUpComplete, `more than 300 people (${WIDE_ORGANISATION_PEOPLE})`).toBe(false);
    counted.wideOrganisation = storeCalls(ids.wide);
    kinds.wideOrganisation = callsByKind(ids.wide);

    results.storeCalls = counted;
    results.storeCallKinds = kinds;
    // Soft checks: a count over budget still fails the test, but every door's count is then reported, not only the first.
    expect.soft(counted.list, `list store calls ${JSON.stringify(kinds.list)}`).toBeLessThanOrEqual(BUDGET.storeCalls.list);
    expect.soft(counted.person, `person page store calls ${JSON.stringify(kinds.person)}`).toBeLessThanOrEqual(BUDGET.storeCalls.person);
    expect.soft(counted.organisation, `organisation page store calls ${JSON.stringify(kinds.organisation)}`).toBeLessThanOrEqual(BUDGET.storeCalls.organisation);
    expect.soft(counted.wideOrganisation, `wide organisation page store calls ${JSON.stringify(kinds.wideOrganisation)}`).toBeLessThanOrEqual(BUDGET.storeCalls.organisation);
  } finally {
    await system.stop();
  }
});
