// What the style guide shows (F-050 FR-045, UI-83): only the synthetic sample `style-guide-sample.json`, read here once. The
// style guide's chunk is the only code that imports it, so a build in another mode never downloads it. The answer key is
// never imported: this file reads the sample, which holds what to show, and nothing that says what a test should find.
import sampleJson from "../../../../../data/synthetic/generated/style-guide-sample.json";
// F-051's "Use the theme" section has its own synthetic sample, in its own file (FR-031).
import themeJson from "../../../../../data/synthetic/generated/theme-sample.json";
import type { TrustFacts } from "../../shared/records/records-client";

export type Feature = "F-021" | "F-024" | "F-030" | "F-035";
export type BuildStateValue = "merged" | "not-merged";

export interface SampleTrust {
  aiSuggestedFields: string[];
  checked: string;
  sensitivity: string;
  source: string;
  unverified: boolean;
  whoCanSee: string;
}

export interface SamplePerson {
  id: string;
  name: string;
  organisation: string;
  positionTitle: string;
  status: string;
  trust: SampleTrust;
}

export interface SampleOrganisation {
  id: string;
  name: string;
  trust: SampleTrust;
  units: { id: string; name: string; parent: string }[];
}

interface Sample {
  referenceDate: string;
  people: SamplePerson[];
  organisations: SampleOrganisation[];
  chips: ({ kind: "topic"; name: string; record: string } | { kind: "role"; name: string; record: string; count: number; lastDate: string })[];
  conversations: { id: string; occurredAt: string; preview: string; unread: boolean; with: string }[];
  tiles: { label: string; number: number; record: string; status?: string }[];
  series: { label: string; record: string; points: { period: string; count: number }[] }[];
  workRecords: { id: string; title: string; status: string; table: string }[];
}

export const SAMPLE = sampleJson as unknown as Sample;
export const THEME_SAMPLE = themeJson.theme;

export function personOf(id: string): SamplePerson {
  const person = SAMPLE.people.find((candidate) => candidate.id === id);
  if (person === undefined) throw new Error(`The style-guide sample has no person ${id}.`);
  return person;
}

export function organisationOf(id: string): SampleOrganisation {
  const organisation = SAMPLE.organisations.find((candidate) => candidate.id === id);
  if (organisation === undefined) throw new Error(`The style-guide sample has no organisation ${id}.`);
  return organisation;
}

/** The sample's trust facts as the components take them: the sample links to no source record. */
export function trustFactsOf(trust: SampleTrust): TrustFacts {
  return {
    whoCanSee: trust.whoCanSee,
    source: trust.source as TrustFacts["source"],
    sourceLink: null,
    checked: trust.checked as TrustFacts["checked"],
    unverified: trust.unverified,
    aiSuggestedFields: trust.aiSuggestedFields,
  };
}
