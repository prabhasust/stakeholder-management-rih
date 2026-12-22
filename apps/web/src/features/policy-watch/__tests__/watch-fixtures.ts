// F-045 T064: the synthetic items, lookups and client the US2 component tests share. Every name and title is SIMULATED DATA.
import { vi } from "vitest";
import type { PolicyWatchClient, WatchItemView } from "../policy-watch-client";
import type { WatchLookups } from "../watch-lookups";

export const ITEM_ID = "0a45b000-0000-4000-8000-000000000001";
export const PERSON_ID = "0a45b000-0000-4000-8000-0000000000a1";
export const ISSUE_ID = "0a45b000-0000-4000-8000-0000000000b1";
export const ROLE_ID = "0a45b000-0000-4000-8000-0000000000c1";
export const LINK_ID = "0a45b000-0000-4000-8000-0000000000d1";

export const Q4_ACTIONS = { decide: true, link: true, unlink: true, recordReceipt: true };
export const NO_ACTIONS = { decide: false, link: false, unlink: false, recordReceipt: false };

export const SUGGESTED_PERSON = { personId: PERSON_ID, fullName: "SIMULATED Alex Example", positionTitle: "Policy Adviser", organisationName: "SIMULATED Energy Department" };
export const SUGGESTED_ISSUE = { issueId: ISSUE_ID, title: "SIMULATED Grid connection delays", issueStatus: "open" as const };

export const itemWith = (extra: Partial<WatchItemView> = {}): WatchItemView => ({
  id: ITEM_ID, kind: "consultation", title: "SIMULATED DATA – Consultation on grid connection", organisationName: "SIMULATED Energy Department",
  publishedAt: "2026-11-20T02:00:00Z", opensAt: "2026-11-20T02:00:00Z", closesAt: "2026-12-30T22:00:00Z", consultationStatus: "open",
  link: "https://simulated.example/consultations/1", sensitivity: "general",
  suggestions: { people: [SUGGESTED_PERSON], issues: [SUGGESTED_ISSUE], moreNotShown: false }, links: [], receipts: [], actions: Q4_ACTIONS, ...extra,
});

export const ROLES = [
  { id: ROLE_ID, name: "Subject-matter expert", active: true, side: "stakeholder" as const },
  { id: "0a45b000-0000-4000-8000-0000000000c2", name: "Client lead", active: true, side: "client" as const },
];

export const lookups = (extra: Partial<WatchLookups> = {}): WatchLookups => ({
  roles: vi.fn(async () => ROLES),
  findPeople: vi.fn(async () => [{ id: PERSON_ID, name: "SIMULATED Alex Example", personType: "external" as const }]),
  findIssues: vi.fn(async () => [{ id: ISSUE_ID, name: "SIMULATED Grid connection delays" }]),
  ...extra,
});

/** A client whose writes all answer with the item they are given, unless a test replaces them. */
export const clientOf = (item: WatchItemView, extra: Partial<PolicyWatchClient> = {}): PolicyWatchClient => ({
  listItems: vi.fn(),
  getItem: vi.fn(async () => item),
  decideSuggestion: vi.fn(async () => item),
  linkItem: vi.fn(async () => item),
  removeLink: vi.fn(async () => item),
  recordReceipt: vi.fn(async () => item),
  listLinked: vi.fn(async () => ({ items: [], moreNotShown: false })),
  ...extra,
});
