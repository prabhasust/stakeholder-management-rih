// Builds the pack items of F-037's four kinds from the plan (FR-024, FR-025, FR-027; data-model sections 2 and 3):
// directory changes and policy items and consultations for the public feeds (SYS-013), and submissions for the
// consultation portal (SYS-023). Each item holds its real interface form and its mock seed form, closed field lists
// that `contracts/public-sources-seed.schema.json` checks. Routing to a seed is added by the caller (seed-routing.json).
import type {
  PlannedChange, PlannedConsultation, PlannedItem, PlannedPolicyItem, PlannedSubmission, PublicSourcesPlan,
} from "./public-sources-plan";
import type { PackItem } from "./types";

export const FEEDS_VIEWER = "MOCK-FEEDS-SERVICE-PERSONA";
export const PORTAL_VIEWER = "MOCK-PORTAL-SERVICE-PERSONA";

const MARKING = "SIMULATED DATA";
/** The footer a consultation paper and a submission text carry (SIM-DAT-09). */
const NOT_REAL_FOOTER = "SIMULATED DATA – NOT A REAL COMMUNICATION";
const POLICY_LINK_BASE = "https://gov-sim.example/policy";
const PAPER_LINK_BASE = "https://gov-sim.example/consultations";

type PublicSourceItem = Omit<PackItem, "seedTargets">;

/** What every item carries whatever its kind; the per-kind builders add the forms and the access values of data-model section 3. */
function baseOf(planned: PlannedItem): Pick<PackItem, "itemId" | "dateOffsetDays" | "rebasingRuleId" | "simulatedMarking" | "sentiment"> {
  return { itemId: planned.itemId, dateOffsetDays: planned.offsetDays, rebasingRuleId: "rebasing-t", simulatedMarking: true, sentiment: null };
}

function directoryChangeItem(change: PlannedChange, dataStewardId: string): PublicSourceItem {
  const realInterfaceForm = {
    itemId: change.itemId, personName: change.personName, workEmail: change.workEmail, organisationName: change.organisationName,
    branch: change.branch, positionTitle: change.positionTitle, acting: change.acting, changeKind: change.changeKind, simulatedMarking: MARKING,
  };
  return {
    ...baseOf(change), kind: "directory-change", dataClass: "general-personal", scope: "network", sensitivity: "general",
    responsiblePersonId: dataStewardId, permittedViewers: [FEEDS_VIEWER], realInterfaceForm,
    mockSeedForm: { ...realInterfaceForm, personId: change.personId, feedMode: change.feedMode, servedFrom: change.servedFrom },
  };
}

function policyItem(planned: PlannedPolicyItem, dataStewardId: string): PublicSourceItem {
  const form = {
    itemId: planned.itemId, title: planned.title, organisationName: planned.organisationName,
    link: `${POLICY_LINK_BASE}/${planned.itemId}`, simulatedMarking: MARKING,
  };
  return {
    ...baseOf(planned), kind: "policy-item", dataClass: "public", scope: "network", sensitivity: "general",
    responsiblePersonId: dataStewardId, permittedViewers: [FEEDS_VIEWER], realInterfaceForm: form, mockSeedForm: form,
  };
}

function consultationItem(planned: PlannedConsultation, dataStewardId: string): PublicSourceItem {
  const realInterfaceForm = {
    itemId: planned.itemId, title: planned.title, organisationName: planned.organisationName, closesOffsetDays: planned.closesOffsetDays,
    questions: planned.questions,
    paper: { link: `${PAPER_LINK_BASE}/${planned.itemId}/paper.pdf`, title: planned.paperTitle, fileType: "application/pdf" },
    paperFooter: NOT_REAL_FOOTER, simulatedMarking: MARKING,
  };
  return {
    ...baseOf(planned), kind: "consultation", dataClass: "public", scope: "network", sensitivity: "general",
    responsiblePersonId: dataStewardId, permittedViewers: [FEEDS_VIEWER], realInterfaceForm,
    mockSeedForm: { ...realInterfaceForm, servedFrom: planned.servedFrom },
  };
}

function submissionItem(planned: PlannedSubmission): PublicSourceItem {
  return {
    ...baseOf(planned), kind: "submission", dataClass: "general",
    // A submission keeps the lodging user's scope (Network for every lodger of the plan) and that user as responsible person.
    scope: "network", sensitivity: "general", responsiblePersonId: planned.lodgerId, permittedViewers: [PORTAL_VIEWER],
    realInterfaceForm: { consultationItemId: planned.consultationItemId, text: planned.text },
    mockSeedForm: {
      consultationItemId: planned.consultationItemId, consultationTitle: planned.consultationTitle, text: planned.text,
      lodgedByPersonaId: planned.lodgerId, servedFrom: planned.servedFrom, ...(planned.receipt ?? {}),
    },
  };
}

/** The pack items of the plan, in plan order, with no seed targets yet. */
export function createPublicSourcesItems(plan: PublicSourcesPlan): PublicSourceItem[] {
  return plan.items.map((planned) => {
    if (planned.kind === "directory-change") return directoryChangeItem(planned, plan.dataStewardId);
    if (planned.kind === "policy-item") return policyItem(planned, plan.dataStewardId);
    if (planned.kind === "consultation") return consultationItem(planned, plan.dataStewardId);
    return submissionItem(planned);
  });
}
