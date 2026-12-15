// What the feeds mock holds for one run, built from seed `sys-013` (feeds-mock.md "State per run").
// The state factory builds it again on reset, so the feed mode, the log and anything else a run changed start over.
// The seed's dates are day offsets from T, the run's simulation time (SYN-TIM-01).
import { rebaseSeedDate, type MockSeed } from "../shared/seed-loader";
import { SourceRequestLog } from "../shared/public-source-http";

export type FeedMode = "normal" | "person_not_in_hub" | "contradicts_confirmed_record";
const FEED_MODES: readonly string[] = ["normal", "person_not_in_hub", "contradicts_confirmed_record"];
export const isFeedMode = (value: unknown): value is FeedMode => typeof value === "string" && FEED_MODES.includes(value);

/** A change as the people read returns it (contract `DirectoryChange`). */
export interface DirectoryChange {
  itemId: string;
  personName: string;
  workEmail: string;
  organisationName: string;
  branch: string;
  positionTitle: string;
  acting: boolean;
  changeKind: string;
  changedAt: string;
}

export interface PolicyItem {
  itemId: string;
  /** A consultation is listed here too, with its own item id (PF-03). */
  itemKind: "policy_item" | "consultation";
  title: string;
  organisationName: string;
  publishedAt: string;
  link: string;
}

export interface Consultation {
  itemId: string;
  title: string;
  organisationName: string;
  opensAt: string;
  closesAt: string;
  questions: string[];
  paper: { link: string; title: string; fileType: string; publishedAt: string };
}

/**
 * The fields of a seed record's two forms that this state reads. The seed schema fixes them per kind
 * (public-sources-seed.schema.json); a field is read only for the kind its item id names.
 */
export interface SeedRecordForm {
  itemId: string;
  dateOffset: number;
  realInterfaceForm: {
    itemId: string; personName: string; workEmail: string; organisationName: string; branch: string; positionTitle: string;
    acting: boolean; changeKind: string; title: string; link: string; closesOffsetDays?: number; questions: string[];
    paper: { link: string; title: string; fileType: string };
  };
  mockSeedForm: { servedFrom?: string; feedMode: FeedMode; payload?: string; duplicateOf?: string; duplicateOfPolicy?: string };
}

const isFault = (record: SeedRecordForm): boolean => record.itemId.startsWith("FAULT-");

export class FeedsState {
  public readonly log = new SourceRequestLog();
  public feedMode: FeedMode = "normal";
  /** Fault fixture FAULT-SYS-013-MALFORMED: unfinished JSON text, carried as a string. */
  public readonly malformedPayload: string;
  /** Fault fixture FAULT-SYS-013-DUPLICATE: the items sent twice, on the people read and on the other two reads. */
  public readonly duplicateOfPeople: string | undefined;
  public readonly duplicateOfPolicy: string | undefined;
  public readonly packVersion: string;

  private readonly changes: Array<{ change: DirectoryChange; feedMode: FeedMode }> = [];
  private readonly policyItems: PolicyItem[] = [];
  private readonly consultations: Consultation[] = [];
  /** Items a scenario step plays later (`servedFrom: engine`); never served until then (feeds-mock.md, engine intake). */
  public readonly heldForEngine: SeedRecordForm[] = [];
  /** Every item the seed holds, served or held. The engine intake reads an item's kind from here, never from the id a caller sends. */
  public readonly seedRecords: SeedRecordForm[] = [];
  private departuresPlayed = 0;

  public constructor(seed: MockSeed, simulationNow: Date) {
    this.packVersion = seed.packVersion ?? "";
    const records = (seed.records ?? []) as SeedRecordForm[];
    const malformed = records.find((record) => record.itemId === "FAULT-SYS-013-MALFORMED");
    const duplicate = records.find((record) => record.itemId === "FAULT-SYS-013-DUPLICATE");
    this.malformedPayload = malformed?.mockSeedForm.payload ?? "";
    this.duplicateOfPeople = duplicate?.mockSeedForm.duplicateOf;
    this.duplicateOfPolicy = duplicate?.mockSeedForm.duplicateOfPolicy;

    // The fault fixtures are never served as items.
    for (const record of records.filter((candidate) => !isFault(candidate))) {
      this.seedRecords.push(record);
      if (record.mockSeedForm.servedFrom === "engine") this.heldForEngine.push(record);
      else this.add(record, simulationNow);
    }
  }

  private add(record: SeedRecordForm, simulationNow: Date): void {
    const closesAt = record.realInterfaceForm.closesOffsetDays === undefined ? undefined : rebaseSeedDate(record.realInterfaceForm.closesOffsetDays, simulationNow);
    this.addAt(record, rebaseSeedDate(record.dateOffset, simulationNow), closesAt);
  }

  /** Serves one record from the time `at`. A consultation closes at `closesAt`; the other kinds have none. */
  private addAt(record: SeedRecordForm, at: string, closesAt: string | undefined): void {
    const form = record.realInterfaceForm;
    if (record.itemId.startsWith("PACK-ITEM-71")) {
      this.changes.push({
        feedMode: record.mockSeedForm.feedMode,
        change: {
          itemId: form.itemId, personName: form.personName, workEmail: form.workEmail, organisationName: form.organisationName,
          branch: form.branch, positionTitle: form.positionTitle, acting: form.acting, changeKind: form.changeKind, changedAt: at,
        },
      });
    } else if (record.itemId.startsWith("PACK-ITEM-72")) {
      this.policyItems.push({ itemId: form.itemId, itemKind: "policy_item", title: form.title, organisationName: form.organisationName, publishedAt: at, link: form.link });
    } else if (record.itemId.startsWith("PACK-ITEM-73")) {
      this.consultations.push({
        itemId: form.itemId, title: form.title, organisationName: form.organisationName, opensAt: at,
        closesAt: closesAt as string, questions: [...form.questions],
        paper: { link: form.paper.link, title: form.paper.title, fileType: form.paper.fileType, publishedAt: at },
      });
    }
  }

  // ---- what a scenario step plays (feeds-mock.md "Scenario engine intake") ----

  /** True when the item is already served, so playing it again would show it twice. */
  public isServed(itemId: string): boolean {
    return this.changes.some((held) => held.change.itemId === itemId)
      || this.policyItems.some((item) => item.itemId === itemId)
      || this.consultations.some((consultation) => consultation.itemId === itemId);
  }

  /** Serves an engine-held directory change from the step's time, in every feed mode. */
  public playDirectoryChange(record: SeedRecordForm, at: Date): void {
    this.addAt(record, at.toISOString(), undefined);
  }

  /**
   * A departure that names no item: the person's latest entry, with an empty position title, under the next id of the
   * range only this uses (PACK-ITEM-790001 and on). Undefined when the feed holds no entry of the person to copy.
   */
  public playDepartureWithoutItem(workEmail: string, at: Date): DirectoryChange | undefined {
    const latest = this.changes
      .map((held) => held.change)
      .filter((change) => change.workEmail === workEmail)
      .sort((first, second) => Date.parse(first.changedAt) - Date.parse(second.changedAt))
      .at(-1);
    if (!latest) return undefined;
    this.departuresPlayed += 1;
    const departure: DirectoryChange = {
      ...latest, itemId: `PACK-ITEM-${790000 + this.departuresPlayed}`, positionTitle: "", changeKind: "departure", changedAt: at.toISOString(),
    };
    this.changes.push({ change: departure, feedMode: "normal" });
    return departure;
  }

  /**
   * Publishes a policy item or consultation from the step's time. A consultation already served keeps its id and takes the
   * new closing time (a re-publish); a consultation published without one closes after the days its record gives.
   */
  public playPolicyPublish(record: SeedRecordForm, at: Date, closesAt: Date | undefined): "published" | "closing-time-changed" | "already-published" {
    const existing = this.consultations.find((consultation) => consultation.itemId === record.itemId);
    if (existing) {
      if (closesAt) existing.closesAt = closesAt.toISOString();
      return "closing-time-changed";
    }
    if (this.isServed(record.itemId)) return "already-published";
    const closesOffsetDays = record.realInterfaceForm.closesOffsetDays;
    const defaultClose = closesOffsetDays === undefined ? undefined : rebaseSeedDate(closesOffsetDays, at);
    this.addAt(record, at.toISOString(), closesAt?.toISOString() ?? defaultClose);
    return "published";
  }

  /** PF-07: a change tied to a feed mode is readable only while that mode is on. */
  public readableChanges(): DirectoryChange[] {
    return this.changes
      .filter((held) => held.feedMode === "normal" || held.feedMode === this.feedMode)
      .map((held) => held.change);
  }

  public allPolicyItems(): readonly PolicyItem[] { return this.policyItems; }
  public allConsultations(): readonly Consultation[] { return this.consultations; }
}
