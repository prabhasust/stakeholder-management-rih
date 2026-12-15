// The SaaS product's view of the pack (F-041 data-model §8). Commitments are shared with other seeds, so their SaaS
// forms are worked out for SYS-017 alone and no pack item or other seed changes. Webhook events are new pack items.
import type { PackItem } from "./types";

export const SAAS_TARGET = "SYS-017";

const MARKER = "SIMULATED DATA";
const MINUTES_PER_DAY = 1440;
/** Plants are numbered apart from records, so a plant is never mistaken for one. */
const FIRST_PLANT_NUMBER = 901;
/** The synthetic data specification asks for 40 webhook events for 200 records, and the pack for at least 4. */
const EVENTS_PER_RECORD = 40 / 200;
const MINIMUM_EVENTS = 4;
/** How much earlier the older change of an out-of-order pair happened. */
const OUT_OF_ORDER_GAP_MINUTES = 60;

export interface SaasForms {
  mockSeedForm: Record<string, unknown>;
  realInterfaceForm: Record<string, unknown>;
}

interface SaasValues {
  productId: string;
  title: string;
  dateOffset: number;
  linkedStakeholderRef: string;
  changedAtOffsetMinutes: number;
}

const productId = (number: number): string => `SAAS-REC-${String(number).padStart(3, "0")}`;
const eventId = (number: number): string => `SAAS-EVT-${String(number).padStart(3, "0")}`;

const routedToSaas = (items: readonly PackItem[]): PackItem[] => items.filter((item) => item.seedTargets.includes(SAAS_TARGET));
const recordItems = (items: readonly PackItem[]): PackItem[] => routedToSaas(items).filter((item) => item.kind === "commitment");
const plantItems = (items: readonly PackItem[]): PackItem[] => routedToSaas(items).filter((item) => item.plant?.plantKind === "filter");

/** The first government stakeholder at the interaction where the commitment was made. */
function stakeholderOf(commitment: PackItem, items: readonly PackItem[]): string {
  const interaction = items.find((item) => item.itemId === commitment.commitment?.interactionId);
  const link = interaction?.interaction?.links.find((candidate) => candidate.personId.startsWith("GOV-"));
  if (!link) throw new Error(`pack-check-failed saas-linked-stakeholder ${commitment.itemId}`);
  return link.personId;
}

// One day apart, newest last, so a read "changed since" a time has a clear answer. The item's own date can be older
// than the product contract allows for a change time, so it is not used.
const changedAtOf = (index: number, count: number): number => -(count - index) * MINUTES_PER_DAY;

function recordValues(item: PackItem, items: readonly PackItem[]): SaasValues {
  const records = recordItems(items);
  const index = records.findIndex((record) => record.itemId === item.itemId);
  return {
    productId: productId(index + 1),
    title: String(item.mockSeedForm.title),
    dateOffset: item.dateOffsetDays,
    linkedStakeholderRef: stakeholderOf(item, items),
    changedAtOffsetMinutes: changedAtOf(index, records.length),
  };
}

function plantValues(item: PackItem, items: readonly PackItem[]): SaasValues {
  const index = plantItems(items).findIndex((plant) => plant.itemId === item.itemId);
  const firstRecord = recordItems(items)[0];
  if (!firstRecord) throw new Error("pack-check-failed saas-records");
  return {
    productId: productId(FIRST_PLANT_NUMBER + index),
    title: String(item.mockSeedForm.title),
    dateOffset: item.dateOffsetDays,
    linkedStakeholderRef: stakeholderOf(firstRecord, items),
    changedAtOffsetMinutes: -MINUTES_PER_DAY,
  };
}

/** The same content twice: in hub terms, then in the product's field names (SIM-DAT-10). */
function formsOf(values: SaasValues, extraHubFields: Record<string, unknown>): SaasForms {
  return {
    mockSeedForm: { ...extraHubFields, ...values, simulatedMarking: MARKER },
    realInterfaceForm: {
      id: values.productId,
      subject: values.title,
      occursOnOffsetDays: values.dateOffset,
      contactRef: values.linkedStakeholderRef,
      modifiedAtOffsetMinutes: values.changedAtOffsetMinutes,
      simulatedMarking: MARKER,
    },
  };
}

/** The two forms one pack item has in the SaaS seed. An event item already holds them. */
export function saasSeedForms(item: PackItem, items: readonly PackItem[]): SaasForms {
  if (item.kind === "commitment") return formsOf(recordValues(item, items), item.mockSeedForm);
  if (item.plant?.plantKind === "filter") return formsOf(plantValues(item, items), item.mockSeedForm);
  return { mockSeedForm: item.mockSeedForm, realInterfaceForm: item.realInterfaceForm };
}

interface EventPlan {
  number: number;
  record: SaasValues;
  changedAtOffsetMinutes: number;
  /** The newer event this older one arrives after. */
  outOfOrderPairOf?: string;
}

// Events come in pairs on one record: the newer change is delivered first and the older one after it.
function planEvents(records: readonly SaasValues[]): EventPlan[] {
  const count = Math.max(MINIMUM_EVENTS, Math.ceil(records.length * EVENTS_PER_RECORD));
  return Array.from({ length: count }, (_, index) => {
    const record = records[Math.floor(index / 2) % records.length] as SaasValues;
    const isOlder = index % 2 === 1;
    return {
      number: index + 1,
      record,
      changedAtOffsetMinutes: record.changedAtOffsetMinutes - (isOlder ? OUT_OF_ORDER_GAP_MINUTES : 0),
      ...(isOlder ? { outOfOrderPairOf: eventId(index) } : {}),
    };
  });
}

function eventItem(plan: EventPlan): PackItem {
  const shared = { eventId: eventId(plan.number), recordId: plan.record.productId, changedAtOffsetMinutes: plan.changedAtOffsetMinutes };
  return {
    itemId: shared.eventId,
    // The pack contract's list of kinds is closed (F-048), and an event is data leaving a product: an export.
    kind: "export",
    scope: "network",
    sensitivity: "general",
    dataClass: "general",
    simulatedMarking: true,
    sentiment: null,
    rebasingRuleId: "rebasing-t",
    dateOffsetDays: Math.floor(plan.changedAtOffsetMinutes / MINUTES_PER_DAY),
    seedTargets: [SAAS_TARGET],
    permittedViewers: ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"],
    mockSeedForm: {
      ...shared,
      deliveryOrder: plan.number,
      ...(plan.outOfOrderPairOf ? { outOfOrderPairOf: plan.outOfOrderPairOf } : {}),
      simulatedMarking: MARKER,
    },
    realInterfaceForm: { ...shared, eventType: "record.changed", simulatedMarking: MARKER },
  };
}

export const isSaasEventItem = (item: Pick<PackItem, "itemId">): boolean => item.itemId.startsWith("SAAS-EVT-");

/** The webhook event items for the records routed to the SaaS product (FR-021). */
export function createSaasEventItems(items: readonly PackItem[]): PackItem[] {
  return planEvents(recordItems(items).map((item) => recordValues(item, items))).map(eventItem);
}
