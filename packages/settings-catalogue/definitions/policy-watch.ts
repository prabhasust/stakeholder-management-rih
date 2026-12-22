// F-045 data-model section 6 (CR-F045-05; DEC-F045-06): the five settings of the policy and consultation watch. The read job reads
// them; an administrator changes them here. A missing value is never filled in by the job (it stores nothing instead).
import type { SettingDefinition } from "../kinds";

/** The first seeded Network data steward (synthetic): the person a stored watch item is responsible to until an administrator changes it. */
const DEFAULT_RESPONSIBLE_PERSON = "0e5a1000-0000-5000-8000-3857451c9da2";

export const POLICY_WATCH_DEFINITIONS: SettingDefinition[] = [
  {
    key: "policyWatch.readIntervalDays", name: "Policy watch: days between reads", description: "How many days pass between reads of the approved sources. One to seven.",
    kind: "days", unit: "days", limits: { min: 1, max: 7 }, fsDefault: 1, change: "here", ownedBy: "F-045",
  },
  {
    key: "policyWatch.approvedSources", name: "Policy watch: approved sources", description: "The sources the watch may read. Only the two listed here can be chosen.",
    kind: "list", unit: "", limits: { minItems: 0, maxItems: 2, itemKind: "text", itemMin: 1, itemMax: 50, allowed: ["SYS-013-feeds-mock", "SYS-023-portal-mock"] },
    fsDefault: ["SYS-013-feeds-mock", "SYS-023-portal-mock"], change: "here", ownedBy: "F-045",
  },
  {
    key: "policyWatch.itemScope", name: "Policy watch: scope of a new item", description: "The ring-fence scope a newly stored watch item takes.",
    kind: "channel", unit: "", limits: { allowed: ["network", "retail-facing", "network-and-retail-facing", "hub-wide"] }, fsDefault: "network", change: "here", ownedBy: "F-045",
  },
  {
    key: "policyWatch.itemSensitivity", name: "Policy watch: sensitivity of a new item", description: "The sensitivity level a newly stored watch item takes.",
    kind: "channel", unit: "", limits: { allowed: ["general", "sensitive", "restricted"] }, fsDefault: "general", change: "here", ownedBy: "F-045",
  },
  {
    key: "policyWatch.itemResponsiblePerson", name: "Policy watch: responsible person", description: "The hub user a newly stored watch item is responsible to (the user's id).",
    kind: "fixed-text", unit: "", limits: { maxLength: 36 }, fsDefault: DEFAULT_RESPONSIBLE_PERSON, change: "here", ownedBy: "F-045",
  },
];
