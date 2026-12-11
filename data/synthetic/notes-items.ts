// F-033 T022 (FR-047, FR-049, FR-051; CR-F033-06 A): the notes pages of content type 17 as pack items, built from the
// case table in migration-answer-key.ts. Every page exists in both forms: the Graph page of onenote-graph.openapi.yaml
// (realInterfaceForm) and the hub-side seed form (mockSeedForm), with the same title and text (SIM-DAT-10).
import { hubDaysBeforeT } from "./hub-records";
import { NOTES_ACCESS_PLANT, PLANNED_PAGES, planUsers, withCastNames, type PlannedPage, type PlanUsers } from "./migration-answer-key";
import type { CastPerson } from "./register-items";
import { SIMULATED_FOOTER } from "./simulated-markings";
import type { SeededUser } from "./seeded-users";
import type { PackItem } from "./types";

export const NOTES_TARGET = "SYS-005";

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The Graph page: id, title, last-changed time and its notebook, plus the page's HTML. */
function graphPage(fields: { pageRef: string; title: string; daysBeforeT: number; notebookRef: string; text: string }): Record<string, unknown> {
  const paragraphs = fields.text.split("\n").filter((line) => line !== "").map((line) => `<p>${escapeHtml(line)}</p>`).join("");
  return {
    id: fields.pageRef,
    title: fields.title,
    lastModifiedDateTime: hubDaysBeforeT(fields.daysBeforeT),
    parentNotebook: { id: fields.notebookRef, userRole: "Owner" },
    contentHtml: `<html><head><title>${escapeHtml(fields.title)}</title></head><body>${paragraphs}<p>${SIMULATED_FOOTER}</p></body></html>`,
  };
}

function seedForm(fields: { notebookRef: string; notebookName: string; sectionRef: string; sectionName: string; pageRef: string; title: string; text: string; quality: PlannedPage["quality"]; images: boolean; castPeople: string[] }): Record<string, unknown> {
  return {
    contentType: 17, notebookRef: fields.notebookRef, notebookName: fields.notebookName, sectionRef: fields.sectionRef, sectionName: fields.sectionName,
    pageRef: fields.pageRef, title: fields.title, text: fields.text, qualityLevel: fields.quality, hasImagesOrAttachments: fields.images,
    simulatedFooter: SIMULATED_FOOTER, castPeople: fields.castPeople,
  };
}

/** One planned page as a pack item. The owner is the only viewer: a notebook is in its owner's account (A-04). */
function pageItem(page: PlannedPage, plan: PlanUsers, cast: readonly CastPerson[]): PackItem {
  const owner = (page.owner === "A" ? plan.ownerA : plan.ownerB).hubUserId;
  // The names come from the screened cast of this build, never from the case table (FR-015, SYN-SAF-01).
  const text = withCastNames(page.text, cast);
  const castPeople = page.expected.people.map((person) => person.castPersonId);
  return {
    itemId: page.itemId, kind: "notes-page", scope: "network", sensitivity: page.sensitivity, dataClass: text === "" ? "general" : "opinion",
    responsiblePersonId: owner, ownerUserId: owner, permittedViewers: [owner], notebookRole: { [owner]: "Owner" },
    dateOffsetDays: -page.daysBeforeT, rebasingRuleId: "rebasing-t", sentiment: null, simulatedMarking: true, seedTargets: [NOTES_TARGET],
    ...(page.trap ? { trapId: page.trap } : {}),
    realInterfaceForm: graphPage({ pageRef: page.pageRef, title: page.title, daysBeforeT: page.daysBeforeT, notebookRef: page.notebookRef, text }),
    mockSeedForm: seedForm({ ...page, text, images: page.hasImagesOrAttachments, castPeople }),
  };
}

/** The pages of the two engagers' notebooks, naming the people the screened cast holds. */
export function createNotesItems(users: readonly SeededUser[], cast: readonly CastPerson[]): PackItem[] {
  const plan = planUsers(users);
  return PLANNED_PAGES.map((page) => pageItem(page, plan, cast));
}

/**
 * The notes access plant, placed by test-plants.ts in the slot the generic plant had (ACCESS-011). It is a page in the
 * first engager's notebook; the third engager, who owns no notebook, must be told "not found" (replaces the mock-persona plant).
 */
export function notesAccessPlant(plantId: string, users: readonly SeededUser[]): { item: PackItem; visibleTo: string; hiddenFrom: string } {
  const plan = planUsers(users);
  const plant = NOTES_ACCESS_PLANT;
  if (`PLANT-${plantId}` !== plant.itemId) throw new Error(`migration-key-plant-id ${plantId}`);
  const text = "Only the notebook's owner may read this page.";
  const owner = plan.ownerA.hubUserId;
  const item: PackItem = {
    itemId: plant.itemId, kind: "notes-page", scope: "network", sensitivity: "sensitive", dataClass: "sensitive",
    responsiblePersonId: owner, ownerUserId: owner, permittedViewers: [owner], notebookRole: { [owner]: "Owner" },
    dateOffsetDays: -plant.daysBeforeT, rebasingRuleId: "rebasing-t", sentiment: null, simulatedMarking: true, seedTargets: [NOTES_TARGET],
    plant: { plantKind: "access", plantId, hiddenFromUserId: plan.stranger.hubUserId },
    realInterfaceForm: graphPage({ pageRef: plant.pageRef, title: plant.title, daysBeforeT: plant.daysBeforeT, notebookRef: plant.notebookRef, text }),
    mockSeedForm: seedForm({ ...plant, text, quality: "rough-dot-points", images: false, castPeople: [] }),
  };
  return { item, visibleTo: owner, hiddenFrom: plan.stranger.hubUserId };
}
