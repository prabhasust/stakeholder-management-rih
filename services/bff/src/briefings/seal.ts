// The briefing pack seal (ADR-F030-01; data-model section 6). Nothing of a pack is stored, so the pack carries a signed
// note of what it holds: ids, indexes and 32-character digests, never a line's wording, a title or a name (the reviewer's
// display name, once reviewed, is the one name). The service signs it, and later requests prove the pack is the one it made.
//
// Format: `v1.<base64url(payload)>.<base64url(HMAC-SHA-256(key, "v1." + base64url(payload)))>`. The key is 32 random bytes
// made when the process starts, held in memory only. A restart therefore ends every seal, and the person briefs again.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { CAPS, SECTION_IDS, type SectionId } from "./caps";

export type { SectionId } from "./caps";

const SEAL_VERSION = "v1";
const EIGHT_HOURS_MILLISECONDS = 8 * 60 * 60 * 1000;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

/** One line the seal holds. `sources` are positions in the pack's `drawnOn` records, read in table order. */
export interface SealLine {
  lineId: string;
  kind: "from-records" | "ai";
  state?: "ai-draft" | "ai-edited" | "ai-confirmed";
  /** Only on an AI line: it says which section the line sits in (a summary in relationship history, an insight in points to note). */
  aiType?: "relationship-summary" | "insight";
  /** The first 32 hex characters of the SHA-256 of the line's text as produced, edited or confirmed. */
  digest: string;
  sources: number[];
}

export interface SealPayload {
  v: 1;
  packId: string;
  /** The caller's `oid`. Any other caller is refused `seal_not_yours`. */
  oid: string;
  subject: { kind: "person" | "organisation" | "issue" | "meeting"; id: string; inviteeIds?: string[] };
  timeFrame: string;
  roleIds: string[];
  issuedAt: string;
  /** Eight hours after the pack was made. Never extended. */
  expiresAt: string;
  status: "ai-draft" | "reviewed";
  reviewedBy?: string;
  reviewedOn?: string;
  aiAvailable: boolean;
  /** The records the pack draws on, each id once, grouped by table in a fixed order. */
  drawnOn: Record<string, string[]>;
  lines: SealLine[];
}

/** Why a seal was refused, with the status the caller is given. */
export type SealRefusalReason = "seal_not_valid" | "seal_not_yours";

export class SealRefused extends Error {
  public readonly status: 409 | 403;
  public constructor(public readonly reason: SealRefusalReason) {
    // The message never holds the seal or any part of it.
    super(reason);
    this.status = reason === "seal_not_valid" ? 409 : 403;
  }
}

/** A request that names a line the seal does not hold as an AI line. The same error for every case, so nothing is hinted. */
export class BriefingBadRequest extends Error {
  public constructor(public readonly field: string) {
    super("The request could not be understood.");
    this.name = "BriefingBadRequest";
  }
}

export interface SealerOptions {
  /** 32 random bytes by default. Tests may give one so two sealers can share it. */
  key?: Buffer;
  now?: () => Date;
  /** Called for every refusal with the reason only, so the caller can log it. */
  onRefused?: (event: { reason: SealRefusalReason }) => void;
  /** Only so a test can make a seal of another version. */
  version?: string;
}

export interface Sealer {
  /** Signs the payload as given. It does not check the length: `sealPack` does. */
  sign(payload: SealPayload): string;
  /** Returns the payload of a good seal made for this caller, or throws `SealRefused`. */
  open(seal: string, callerOid: string): SealPayload;
}

/** First 32 hex characters of the SHA-256 of a line's text (data-model section 6). */
export function digestOf(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex").slice(0, 32);
}

/** The time a seal made now stops being good. */
export function expiryOf(issuedAt: Date): string {
  return new Date(issuedAt.getTime() + EIGHT_HOURS_MILLISECONDS).toISOString();
}

export function createSealer(options: SealerOptions = {}): Sealer {
  const key = options.key ?? randomBytes(32);
  const now = options.now ?? (() => new Date());
  const version = options.version ?? SEAL_VERSION;

  const signatureOf = (signedText: string): Buffer => createHmac("sha256", key).update(signedText).digest();
  const refuse = (reason: SealRefusalReason): never => {
    options.onRefused?.({ reason });
    throw new SealRefused(reason);
  };

  return {
    sign(payload) {
      const encoded = Buffer.from(canonicalJson(payload), "ascii").toString("base64url");
      const signature = signatureOf(`${version}.${encoded}`).toString("base64url");
      return `${version}.${encoded}.${signature}`;
    },

    open(seal, callerOid) {
      const payload = readSignedPayload(seal, version, signatureOf) ?? refuse("seal_not_valid");
      if (now().getTime() >= Date.parse(payload.expiresAt)) refuse("seal_not_valid");
      if (payload.oid !== callerOid) refuse("seal_not_yours");
      return payload;
    },
  };
}

/** The payload of a seal whose version and signature are right, or nothing. Anything odd is "not valid", never an error. */
function readSignedPayload(seal: string, version: string, signatureOf: (signedText: string) => Buffer): SealPayload | undefined {
  const parts = seal.split(".");
  if (parts.length !== 3) return undefined;
  const [sealVersion, encoded, signature] = parts;
  if (sealVersion !== version || !BASE64URL.test(encoded) || !BASE64URL.test(signature)) return undefined;

  const expected = signatureOf(`${sealVersion}.${encoded}`);
  const given = Buffer.from(signature, "base64url");
  // timingSafeEqual needs equal lengths, and the length of a signature is not a secret.
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return undefined;
  // The last character of a 32-byte signature carries two spare bits, so two different texts decode to the same bytes.
  // Only the one canonical text is a seal this process wrote.
  if (given.toString("base64url") !== signature) return undefined;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SealPayload;
    const isWhole = payload.v === 1 && typeof payload.oid === "string" && typeof payload.expiresAt === "string" && Array.isArray(payload.lines);
    return isWhole ? payload : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The payload as JSON in one fixed order, ASCII only (a character beyond ASCII is written as \uXXXX). Only the fields below
 * are written, so a line's wording or a title that a caller left on an object can never reach the seal.
 */
function canonicalJson(payload: SealPayload): string {
  const subject = payload.subject;
  const ordered = {
    v: payload.v,
    packId: payload.packId,
    oid: payload.oid,
    subject: { kind: subject.kind, id: subject.id, inviteeIds: subject.inviteeIds },
    timeFrame: payload.timeFrame,
    roleIds: payload.roleIds,
    issuedAt: payload.issuedAt,
    expiresAt: payload.expiresAt,
    status: payload.status,
    reviewedBy: payload.reviewedBy,
    reviewedOn: payload.reviewedOn,
    aiAvailable: payload.aiAvailable,
    drawnOn: payload.drawnOn,
    lines: payload.lines.map((line) => ({ lineId: line.lineId, kind: line.kind, state: line.state, aiType: line.aiType, digest: line.digest, sources: line.sources })),
  };
  return JSON.stringify(ordered).replace(/[\u007f-￿]/g, (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

/** The lines of one section, in the order they are shown, and how many the caps already left out. */
export interface PackSection {
  id: SectionId;
  lines: SealLine[];
  notShown?: number;
}

export interface PackToSeal {
  /** Everything of the payload but its lines, which come from the sections. */
  payload: Omit<SealPayload, "lines">;
  sections: PackSection[];
}

export type SealedPack =
  | { kind: "sealed"; seal: string; payload: SealPayload; notShown: Record<SectionId, number> }
  | { kind: "unavailable" };

/**
 * Signs a pack, and never returns a seal over the limit (data-model section 3, "At the cap"). If the first seal is too long
 * (JSON escapes in an event id or a name can do that), the last line of the fullest section is cut, counted in that
 * section's `notShown`, and the pack is signed again. If no line is left to cut and the seal is still too long, the answer is
 * `unavailable` and there is no seal. ASSUMPTION: "the last lines in the cut order, one section at a time" is read as: one line
 * at a time from the section that holds the most, the later section on a tie.
 */
export function sealPack(sealer: Sealer, pack: PackToSeal, options: { limit?: number } = {}): SealedPack {
  const limit = options.limit ?? CAPS.seal;
  const sections = pack.sections.map((section) => ({ id: section.id, lines: [...section.lines], notShown: section.notShown ?? 0 }));

  for (;;) {
    const payload: SealPayload = { ...pack.payload, lines: sections.flatMap((section) => section.lines) };
    const seal = sealer.sign(payload);
    if (seal.length <= limit) return { kind: "sealed", seal, payload, notShown: notShownOf(sections) };

    const fullest = sections.reduce<(typeof sections)[number] | undefined>(
      (best, section) => (section.lines.length > 0 && section.lines.length >= (best?.lines.length ?? 0) ? section : best), undefined,
    );
    if (fullest === undefined) return { kind: "unavailable" };
    fullest.lines.pop();
    fullest.notShown += 1;
  }
}

function notShownOf(sections: Array<{ id: SectionId; notShown: number }>): Record<SectionId, number> {
  const counts = Object.fromEntries(SECTION_IDS.map((id) => [id, 0])) as Record<SectionId, number>;
  for (const section of sections) counts[section.id] += section.notShown;
  return counts;
}

/**
 * The AI line an action names. A line that is not in the seal, a "From records" line and a removed line all give the same
 * refusal, so the reply hints at nothing (T-SEAL-05).
 */
export function requireAiLine(payload: SealPayload, lineId: string): SealLine {
  const line = payload.lines.find((candidate) => candidate.lineId === lineId && candidate.kind === "ai");
  if (line === undefined) throw new BriefingBadRequest("lineId");
  return line;
}
