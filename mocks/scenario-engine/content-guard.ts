// The restricted-content guard (FR-034, P-02, TM-06): before anything is written to a log or a report, refuse any text
// that holds a canary phrase or a value of a restricted item. Logs and reports hold pack identifiers only, so the guard
// is the second line of defence if that rule is ever broken.
import { readFileSync } from "node:fs";

/** The shared simulated-data markings are not secret and appear on every item. */
const MARKINGS = ["SIMULATED DATA", "SIMULATED DATA – NOT A REAL COMMUNICATION", "RESTRICTED – SYNTHETIC"];
/**
 * The product's own source-type word. A restricted capture item holds it in `srih_sourcetype` (F-020 adds restricted
 * meeting items), and a probe report names it as a door. It is a code, not the item's content.
 */
const SOURCE_TYPE_WORDS = ["calendar-event"];
const MIN_PHRASE_LENGTH = 8;

export class RestrictedContentError extends Error {
  public constructor() {
    super("Refused to write: the text holds restricted content or a canary phrase.");
  }
}

export class ContentGuard {
  public constructor(private readonly forbidden: readonly string[]) {}

  /** Throws without repeating the text it found. */
  public assertClean(text: string): void {
    if (this.forbidden.some((phrase) => text.includes(phrase))) throw new RestrictedContentError();
  }
}

/** Pack identifiers are what logs and reports are allowed to hold, so they are never "content". */
const PACK_IDENTIFIER = /^(PERSON|PACK-ITEM)-\d+$/;

/** Every string in an item's form that is long and specific enough to show the item's content was copied. */
export function contentPhrases(value: unknown): string[] {
  if (typeof value === "string") {
    return value.length >= MIN_PHRASE_LENGTH && !MARKINGS.includes(value) && !SOURCE_TYPE_WORDS.includes(value) &&!PACK_IDENTIFIER.test(value) ? [value] : [];
  }
  if (Array.isArray(value)) return value.flatMap(contentPhrases);
  if (typeof value === "object" && value !== null) return Object.values(value).flatMap(contentPhrases);
  return [];
}

interface Sensitive {
  sensitivity: string;
  realInterfaceForm: unknown;
}

/**
 * The seeded hub user ids. A restricted record names its responsible person by hub user id, and a report names each
 * persona by that same id, so the id is who a report is about, not the record's content (F-014 T016: the register's
 * probe report names users who are responsible for restricted records).
 */
function hubUserIds(): Set<string> {
  const users = JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: Array<{ hubUserId: string }> };
  return new Set(users.seededHubUsers.map((user) => user.hubUserId));
}

/**
 * A bare calendar day, such as a restricted commitment's due date, is not the record's content: every report and log
 * carries its own run time, so a run on that day would be refused although nothing of the record was copied (seen when
 * F-027 ran the probe with the clock on the pack's day T, the due date of the restricted commitment PACK-COM-8038).
 */
const CALENDAR_DAY = /^\d{4}-\d{2}-\d{2}$/;

function restrictedValues(): string[] {
  const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { items: Sensitive[] };
  const cast = JSON.parse(readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8")) as { items: Sensitive[] };
  const identities = hubUserIds();
  return [...pack.items, ...cast.items]
    .filter((item) => item.sensitivity === "restricted")
    .flatMap((item) => contentPhrases(item.realInterfaceForm))
    .filter((phrase) => !identities.has(phrase) && !CALENDAR_DAY.test(phrase));
}

/** A guard for every restricted value in the pack and the cast, and any canary phrases the run knows about. */
export function buildContentGuard(canaryPhrases: readonly string[] = []): ContentGuard {
  return new ContentGuard([...new Set([...restrictedValues(), ...canaryPhrases])]);
}
