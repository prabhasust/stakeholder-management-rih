// A test-only ProposalSource (F-033 T079, DEC-F033-01): it stands where F-020's proposal path will stand, and answers with the answer
// key's extraction for the scripted transcript (`extractions[]`, sourceId SESSION-TRANSCRIPT-01). It is NOT an AI: it reads the names
// and passages the key lists out of the transcript text it is handed, and refuses a transcript that is not the scripted one's.
// The real seam is unbound; nothing here is shipped.
import { readFileSync } from "node:fs";
import type { ProposalSource, ProposedItem } from "../../services/bff/src/knowledge/proposal-source";

interface KeyExtraction { sourceId: string; expected: { topics: string[]; issues: string[]; stateOfPlay: string[]; people: Array<{ castPersonId: string; existsInHub: boolean }> } }
const key = JSON.parse(readFileSync("data/synthetic/answer-key/migration-answer-key.json", "utf8")) as { extractions: KeyExtraction[] };
export const KEY_EXTRACTION = key.extractions.find((extraction) => extraction.sourceId === "SESSION-TRANSCRIPT-01")!.expected;

/** The four people the key lists, by the names the scripted transcript uses for them (the key holds cast ids, not names). */
export const TRANSCRIPT_PEOPLE = ["Leon McAllister", "Kelvin Mercer", "Rani Chelliah", "Amelia Colbert"] as const;

const passageOf = (transcript: string, words: string): string => transcript.split("\n").find((line) => line.includes(words)) ?? "";

/** The proposals the key's extraction gives for a transcript, one for each person, issue and state of play, and one interaction. */
export function keyProposalsFor(transcript: string): ProposedItem[] {
  const people = TRANSCRIPT_PEOPLE.filter((name) => transcript.includes(name)).map((name): ProposedItem => {
    const [givenName, familyName] = name.split(" ");
    return { proposalKind: "person", proposedValues: { givenName, familyName }, sourcePassage: passageOf(transcript, name).slice(0, 1000) };
  });
  const issues = KEY_EXTRACTION.issues.map((issue): ProposedItem => ({ proposalKind: "issue", proposedValues: { title: issue }, sourcePassage: passageOf(transcript, "corridor").slice(0, 1000) }));
  const states = KEY_EXTRACTION.stateOfPlay.map((state): ProposedItem => ({ proposalKind: "state-of-play", proposedValues: { text: state }, sourcePassage: passageOf(transcript, "pleased").slice(0, 1000) }));
  const interaction: ProposedItem = {
    proposalKind: "interaction",
    // `stakeholderViews` is an opinion field of the interaction: it is kept apart and masked for a user without the column profile.
    proposedValues: { subject: KEY_EXTRACTION.topics.join(", ").slice(0, 200), interactionType: "meeting", stakeholderViews: KEY_EXTRACTION.stateOfPlay[0] },
    sourcePassage: passageOf(transcript, "Facilitator: Thanks").slice(0, 1000),
  };
  return [interaction, ...people, ...issues, ...states];
}

/** A source that gives the key's proposals (plus `extra`) for any transcript that holds the scripted people. */
export function testProposalSource(extra: readonly ProposedItem[] = []): ProposalSource {
  return { proposalsFor: async ({ transcript }) => ({ ok: true, items: [...keyProposalsFor(transcript), ...extra] }) };
}

/** A source that answers as an AI that is down or capped would. */
export const downProposalSource = (reason: "ai_unavailable" | "cap_reached"): ProposalSource => ({ proposalsFor: async () => ({ ok: false, reason }) });
