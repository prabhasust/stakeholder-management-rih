// The one filter everything leaving for the SaaS product goes through (data-model §3; FR-010, FR-011). It fails
// closed: whenever a class cannot be known, it counts as one that is never sent.
import { filterDataClasses } from "../shared/data-class-filter";
import type { OutboundGate, RequestingUser, SendableRecord } from "../../packages/saas-domain/ports";
import { CLASS_RAISE_ORDER, type DataClass, type FilteredFields, type OutboundRecord } from "../../packages/saas-domain/types";

/** Never sent, even when the catalogue names them. */
const NEVER_APPROVED: readonly string[] = ["prohibited", "restricted", "opinion", "security"];

/** Never sent whatever its class, until a person decides it (OI-01). A constant, so only a reviewed change moves it. */
const NEVER_SENT_FIELDS: readonly string[] = ["linkedStakeholderRef"];

const HUB_FIELD_CLASSES = { title: "general", date: "general", linkedStakeholderRef: "general-personal" } as const;

export interface FieldDropped {
  event: "saas.field.dropped";
  fieldName: string;
  dataClass: DataClass;
}

export interface OutboundFilterSettings {
  approvedDataClasses: () => readonly string[];
  processingLocation: () => string | undefined;
  /** The access setting `access.ringFencedScopes`; undefined or a failure means it cannot be read. */
  ringFencedScopes: (readAs?: RequestingUser) => Promise<readonly string[] | undefined>;
  diagnostics: (line: FieldDropped) => void;
}

/** One field on its way out, with the lowest class it can have. */
interface Candidate {
  name: string;
  value: string;
  isCustom: boolean;
  floor: DataClass;
}

const rank = (dataClass: string): number => {
  const position = CLASS_RAISE_ORDER.indexOf(dataClass as DataClass);
  // A class nobody knows ranks as the highest.
  return position === -1 ? CLASS_RAISE_ORDER.length - 1 : position;
};

const highest = (...classes: Array<string | undefined>): DataClass =>
  CLASS_RAISE_ORDER[Math.max(0, ...classes.filter((value): value is string => value !== undefined).map(rank))] as DataClass;

function candidatesOf(record: SendableRecord): Candidate[] {
  const hubFields = Object.entries(HUB_FIELD_CLASSES).flatMap(([name, floor]) => {
    const value = record[name as keyof typeof HUB_FIELD_CLASSES];
    return value === undefined ? [] : [{ name, value, isCustom: false, floor }];
  });
  const customFields = record.customFields ?? [];
  const custom = customFields.map(({ name, value }) => {
    // A name nobody has classed, a repeated name or a hub field's name cannot be trusted to be what it says.
    const isAmbiguous = name in HUB_FIELD_CLASSES || customFields.filter((field) => field.name === name).length > 1;
    const classed = record.fieldClasses && Object.hasOwn(record.fieldClasses, name);
    return { name, value, isCustom: true, floor: (isAmbiguous || !classed ? "prohibited" : "public") as DataClass };
  });
  return [...hubFields, ...custom];
}

/** The class the source record forces on every one of its fields. */
async function sourceClass(
  source: OutboundRecord["source"], settings: OutboundFilterSettings, requestedBy: RequestingUser | undefined,
): Promise<DataClass> {
  let ringFenced: readonly string[] | undefined;
  try {
    ringFenced = await settings.ringFencedScopes(requestedBy);
  } catch {
    ringFenced = undefined;
  }
  if (!ringFenced || ringFenced.includes(source.scope)) return "restricted";
  if (source.sensitivity !== "general" && source.sensitivity !== "sensitive") return "restricted";
  return highest(source.sensitivity === "sensitive" ? "sensitive" : undefined, source.dataClass);
}

function effectiveClass(field: Candidate, record: SendableRecord,fromSource: DataClass): DataClass {
  const fromSourceAboveGeneral = rank(fromSource) > rank("general") ? fromSource : undefined;
  return highest(field.floor, record.fieldClasses?.[field.name], fromSourceAboveGeneral);
}

function assemble(kept: readonly Candidate[]): FilteredFields {
  const hubFields = Object.fromEntries(kept.filter((field) => !field.isCustom).map((field) => [field.name, field.value]));
  const custom = kept.filter((field) => field.isCustom).map(({ name, value }) => ({ name, value }));
  return custom.length > 0 ? { ...hubFields, customFields: custom } : hubFields;
}

export function createOutboundGate(settings: OutboundFilterSettings): OutboundGate {
  return {
    checkTarget() {
      if (settings.processingLocation() !== "Australia") return "location_not_approved";
      return settings.approvedDataClasses().length === 0 ? "no_class_approved" : "ok";
    },

    async filter(record, requestedBy) {
      const fromSource = await sourceClass(record.source, settings, requestedBy);
      const candidates = candidatesOf(record);
      const classes = candidates.map((field) => effectiveClass(field, record, fromSource));
      // Keyed by position, so two fields can never share a key.
      const filtered = filterDataClasses({
        value: Object.fromEntries(candidates.map((field, index) => [String(index), field])),
        approvedDataClasses: Object.fromEntries(classes.map((dataClass, index) => [String(index), dataClass])),
        targetApprovedDataClasses: settings.approvedDataClasses().filter((dataClass) => !NEVER_APPROVED.includes(dataClass)),
        processingLocation: settings.processingLocation() === "Australia" ? "Australia" : undefined,
      });
      const approved = Object.values(filtered.value);
      const kept = candidates.filter((field) => approved.includes(field) && !(NEVER_SENT_FIELDS.includes(field.name) && !field.isCustom));
      candidates.forEach((field, index) => {
        if (!kept.includes(field)) settings.diagnostics({ event: "saas.field.dropped", fieldName: field.name, dataClass: classes[index] as DataClass });
      });
      if (kept.length === 0) return { status: "refused", refusalDetail: "no_field_passes" };
      const effectiveClasses = Object.fromEntries(kept.map((field) => [field.name, classes[candidates.indexOf(field)] as DataClass]));
      return { status: "filtered", keptFields: assemble(kept), effectiveClasses };
    },
  };
}
