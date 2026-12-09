// F-025 browser specs: what the relationship specs share. Users and expected values come from the relationship answer key
// (data/synthetic/answer-key/relationship-answer-key.json), never typed here. Written to run against a started system; the
// started system needs the seed review record for GEN-022 before it will start (see implementation-notes.md).
import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { RelationshipAnswerKey } from "../../data/synthetic/relationship-answer-key";
import { loadRelationshipPlan } from "../../data/synthetic/relationship-layout";
import { moveTo, signInAsSeeded } from "./framework-support";

type Entry = RelationshipAnswerKey["entries"][number];

/** The shapes of the parts of an entry's `expected` that the browser specs read. */
export interface ExpectedPart {
  assessmentAccess: boolean;
  relationshipStatus: string | null;
  historyIds: string[];
  priorityOrder?: Array<{ configurationId: string; filter: Record<string, string>; stakeholderIds: string[] }>;
  mapPoints?: Array<{ power: number; interest: number; urgencyStep: number; count: number }>;
  needsAttention?: Array<{ configurationId: string; items: Array<{ stakeholderId: string; owned: boolean; reasons: string[] }> }>;
  heatCells?: Array<{ filter: Record<string, string>; organisationId: string; column: string; count: number; colour: string }>;
  save?: { outcome: "saved" | "refused"; refusal?: string; field?: string; assessmentsAfter: number };
  surfacesEmpty: string[];
}

let loaded: RelationshipAnswerKey | undefined;
export function relationshipKey(): RelationshipAnswerKey {
  loaded ??= JSON.parse(readFileSync("data/synthetic/answer-key/relationship-answer-key.json", "utf8")) as RelationshipAnswerKey;
  return loaded;
}

export const expectedOf = (entry: Entry): ExpectedPart => entry.expected as unknown as ExpectedPart;
export const entriesOf = (caseId: string): Entry[] => relationshipKey().entries.filter((entry) => entry.caseId === caseId);

/** The seeded users who hold the column profile, and those who do not, as the whole-pack entry says. */
export function holders(): string[] {
  return entriesOf("ASM-VOLUME").filter((entry) => expectedOf(entry).assessmentAccess).map((entry) => entry.seededUser);
}
export function nonHolders(): string[] {
  return entriesOf("ASM-VOLUME").filter((entry) => !expectedOf(entry).assessmentAccess).map((entry) => entry.seededUser);
}

/** The entry of one user in one case. */
export function entryFor(caseId: string, userId: string): Entry {
  const entry = entriesOf(caseId).find((candidate) => candidate.seededUser === userId);
  if (!entry) throw new Error(`No entry for ${caseId} and ${userId}.`);
  return entry;
}

/** The plan's case: its stakeholder, and the seeded user (by profile) who tests it. */
export function planCase(caseId: string): { stakeholderId: string; testUser: string | undefined } {
  const found = loadRelationshipPlan().cases.find((candidate) => candidate.caseId === caseId);
  if (!found) throw new Error(`No case ${caseId} in the relationship plan.`);
  return { stakeholderId: found.stakeholder, testUser: found.testUser };
}

/** The address of a case's page; the heat-map cases are organisations. */
export const ORGANISATION_CASES = ["ASM-HEAT-ALL", "ASM-HEAT-ONE", "ASM-HEAT-OVERFLOW", "ASM-ORG-HIDDEN"];
export function pageOfCase(caseId: string): string {
  const { stakeholderId } = planCase(caseId);
  return `/stakeholders/${ORGANISATION_CASES.includes(caseId) ? "organisations" : "people"}/${stakeholderId}`;
}

/** The seeded user who may record against a case (the answer key says the save is allowed), if the key has one. */
export function recorderOf(caseId: string): string {
  const entry = entriesOf(caseId).find((candidate) => expectedOf(candidate).save?.outcome === "saved");
  if (!entry) throw new Error(`No seeded user may record against ${caseId}.`);
  return entry.seededUser;
}

/** Signs in as a seeded user and goes to an address of the app. */
export async function openAs(page: Page, userId: string, path: string): Promise<void> {
  await signInAsSeeded(page, userId);
  await moveTo(page, path);
}

/** Every response body of the relationship doors, kept while the page is used. */
export function captureRelationshipBodies(page: Page): string[] {
  const bodies: string[] = [];
  page.on("response", (response) => {
    if (!response.url().includes("/api/v1/relationships/")) return;
    void response.text().then((text) => bodies.push(text)).catch(() => undefined);
  });
  return bodies;
}

/** The ids of the stakeholders on the screen's rows, in order, from each row's link. */
export async function shownStakeholderIds(page: Page, rowTestId: string): Promise<string[]> {
  const hrefs = await page.getByTestId(rowTestId).locator("a[href^='/stakeholders/']").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
  return hrefs.map((href) => href.split("/").pop() ?? "").filter((id, index, all) => all.indexOf(id) === index);
}

/** No part of the page is wider than the window. */
export async function expectNoSidewaysScroll(page: Page, label: string): Promise<void> {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), label).toBeLessThanOrEqual(0);
}
