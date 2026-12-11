// What the portal mock holds for one run, built from seed `sys-023` (portal-mock.md "State per run"): the seeded
// submissions with their receipts, statuses and re-based `lodgedAt`. The consultations a lodging may name come from
// seed `sys-013`, read through F-002's seed loader (no call to the feeds mock at run time). A lodging made during the
// run is added to this run only; a reset builds the state again from the seeds.
import { createHash } from "node:crypto";
import { findSeededUser, PORTAL_SERVICE_PERSONA_ID } from "../shared/persona";
import { SourceRequestLog } from "../shared/public-source-http";
import { loadMockSeed, rebaseSeedDate, type MockSeed } from "../shared/seed-loader";

export type SubmissionStatus = "received" | "under_review" | "closed";
const STATUS_ORDER: readonly SubmissionStatus[] = ["received", "under_review", "closed"];
export const isSubmissionStatus = (value: unknown): value is SubmissionStatus => STATUS_ORDER.includes(value as SubmissionStatus);

/** A submission as the portal holds it. Only the receipt fields are ever returned (`receiptOf`). */
export interface Submission {
  receiptId: string;
  lodgedAt: string;
  status: SubmissionStatus;
  consultationItemId: string;
  consultationTitle: string;
  text: string;
  lodgedByPersonaId: string;
  /** PP-03: a lodging keeps the lodger's scope, General, the lodger as responsible person and the reading identity as its only viewer. */
  scope: string;
  sensitivity: "general";
  responsiblePersonId: string;
  permittedViewers: string[];
}

/** The reply body of `lodgeSubmission` and `getSubmissionReceipt` (contract `SubmissionReceipt`). */
export function receiptOf(submission: Submission): Pick<Submission, "receiptId" | "lodgedAt" | "status" | "consultationItemId" | "consultationTitle"> {
  const { receiptId, lodgedAt, status, consultationItemId, consultationTitle } = submission;
  return { receiptId, lodgedAt, status, consultationItemId, consultationTitle };
}

export interface SeedRecordForm {
  itemId: string;
  dateOffset: number;
  scope: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  realInterfaceForm: { title?: string };
  mockSeedForm: {
    servedFrom?: string; receiptId?: string; status: SubmissionStatus; consultationItemId: string; consultationTitle: string;
    text: string; lodgedByPersonaId: string; payload?: string;
  };
}

export type LodgingOutcome =
  | { outcome: "lodged" | "repeated"; submission: Submission }
  | { outcome: "unknown_consultation" };

export class PortalState {
  public readonly log = new SourceRequestLog();
  public readonly packVersion: string;
  /** Fault fixture FAULT-SYS-023-MALFORMED: unfinished JSON text, carried as a string. */
  public readonly malformedPayload: string;
  public readonly heldForEngine: SeedRecordForm[] = [];
  /** Every submission the seed holds, served or held. The engine intake reads an item's kind from here, never from the id a caller sends. */
  public readonly seedRecords: SeedRecordForm[] = [];
  /** The engine-held submissions a step has lodged, so a second step cannot lodge the same one again. */
  private readonly playedFromEngine = new Set<string>();

  private readonly submissions = new Map<string, Submission>();
  private readonly consultationTitles = new Map<string, string>();
  /** The receipt each `Idempotency-Key` produced (PP-06). */
  private readonly receiptByKey = new Map<string, string>();
  private lodgingNumber = 0;

  public constructor(seed: MockSeed, simulationNow: Date) {
    this.packVersion = seed.packVersion ?? "";
    const records = (seed.records ?? []) as SeedRecordForm[];
    this.malformedPayload = records.find((record) => record.itemId === "FAULT-SYS-023-MALFORMED")?.mockSeedForm.payload ?? "";

    // The fault fixtures are never served as items.
    for (const record of records.filter((candidate) => candidate.itemId.startsWith("PACK-ITEM-"))) {
      this.seedRecords.push(record);
      if (record.mockSeedForm.servedFrom === "engine") this.heldForEngine.push(record);
      else this.addSeeded(record, simulationNow);
    }
    for (const consultation of loadMockSeed("sys-013").records as Array<{ itemId: string; realInterfaceForm: { title: string } }>) {
      if (consultation.itemId.startsWith("PACK-ITEM-73")) this.consultationTitles.set(consultation.itemId, consultation.realInterfaceForm.title);
    }
  }

  private addSeeded(record: SeedRecordForm, simulationNow: Date): void {
    const form = record.mockSeedForm;
    const receiptId = form.receiptId as string;
    this.submissions.set(receiptId, {
      receiptId, lodgedAt: rebaseSeedDate(record.dateOffset, simulationNow), status: form.status,
      consultationItemId: form.consultationItemId, consultationTitle: form.consultationTitle, text: form.text,
      lodgedByPersonaId: form.lodgedByPersonaId, scope: record.scope, sensitivity: "general",
      responsiblePersonId: record.responsiblePersonId, permittedViewers: [...record.permittedViewers],
    });
  }

  public submissionCount(): number { return this.submissions.size; }
  public receiptIds(): string[] { return [...this.submissions.keys()]; }

  /** PP-01: a receipt is returned only to a persona its `permittedViewers` names. */
  public receiptFor(receiptId: string, personaId: string): Submission | undefined {
    const submission = this.submissions.get(receiptId);
    return submission?.permittedViewers.includes(personaId) ? submission : undefined;
  }

  /** PP-03, PP-05, PP-06. PP-04: a closed consultation is lodged at like an open one, so it is not looked at. */
  public lodge(input: { runId: string; consultationItemId: string; text: string; lodgerId: string; idempotencyKey: string; now: Date }): LodgingOutcome {
    const title = this.consultationTitles.get(input.consultationItemId);
    if (title === undefined) return { outcome: "unknown_consultation" };

    const earlier = this.submissions.get(this.receiptByKey.get(input.idempotencyKey) ?? "");
    if (earlier) return { outcome: "repeated", submission: earlier };

    this.lodgingNumber += 1;
    const receiptId = `RCPT-${createHash("sha256").update(`${input.runId}${this.lodgingNumber}`).digest("hex").slice(0, 8).toUpperCase()}`;
    const lodger = findSeededUser(input.lodgerId);
    const submission: Submission = {
      receiptId, lodgedAt: input.now.toISOString(), status: "received", consultationItemId: input.consultationItemId,
      consultationTitle: title, text: input.text, lodgedByPersonaId: input.lodgerId, scope: lodger?.scopes[0] ?? "network",
      sensitivity: "general", responsiblePersonId: input.lodgerId, permittedViewers: [PORTAL_SERVICE_PERSONA_ID],
    };
    this.submissions.set(receiptId, submission);
    this.receiptByKey.set(input.idempotencyKey, receiptId);
    return { outcome: "lodged", submission };
  }

  /** What a scenario step does: lodges an engine-held submission as `lodgerId`, once, under PP-03 to PP-06. */
  public lodgeHeldSubmission(
    record: SeedRecordForm, input: { runId: string; lodgerId: string; idempotencyKey: string; now: Date },
  ): LodgingOutcome | { outcome: "already_played" } {
    if (this.playedFromEngine.has(record.itemId)) return { outcome: "already_played" };
    const outcome = this.lodge({
      ...input, consultationItemId: record.mockSeedForm.consultationItemId, text: record.mockSeedForm.text,
    });
    if (outcome.outcome === "lodged") this.playedFromEngine.add(record.itemId);
    return outcome;
  }

  /** PP-07: a status moves forward only. */
  public moveStatus(receiptId: string, next: SubmissionStatus): "moved" | "unknown" | "not_forward" {
    const submission = this.submissions.get(receiptId);
    if (!submission) return "unknown";
    if (STATUS_ORDER.indexOf(next) <= STATUS_ORDER.indexOf(submission.status)) return "not_forward";
    submission.status = next;
    return "moved";
  }
}
