// F-050 T022: the synthetic style-guide sample for component tests (FR-052). Tests take every name, count and date from
// this file, never from a literal of their own, so a test and the style guide show the same people.
import { readFileSync } from "node:fs";

interface SamplePerson { id: string; name: string; positionTitle: string; organisation: string; status: string }
interface SampleOrganisation { id: string; name: string }
interface SampleConversation { id: string; with: string; preview: string; occurredAt: string; unread: boolean }
interface SampleTile { record: string; label: string; number: number; status?: string }
interface SampleSeries { record: string; label: string; points: Array<{ period: string; count: number }> }
interface SampleChip { record: string; kind: "topic" | "role"; name: string; count?: number; lastDate?: string }

export interface StyleGuideSampleForTests {
  referenceDate: string;
  people: SamplePerson[];
  organisations: SampleOrganisation[];
  conversations: SampleConversation[];
  tiles: SampleTile[];
  series: SampleSeries[];
  chips: SampleChip[];
}

export const styleGuideSample = JSON.parse(readFileSync("data/synthetic/generated/style-guide-sample.json", "utf8")) as StyleGuideSampleForTests;

/** The sample person by position in the list (SG-PER-001 is index 0). */
export const samplePerson = (index: number): SamplePerson => styleGuideSample.people[index];
