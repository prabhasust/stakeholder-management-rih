// One run's state of the SaaS mock (SM-03): the seeded records re-based to the run's start, what the hub has offered,
// and what the mock has received. A reset builds a new store from the seed.
import type { MockSeed } from "../shared/seed-loader";
import { isProtected, mayBeRead, type AccessSettings } from "./access-rules";
import type { ReceivedCall } from "./received-fields";

/** A record as the product's interface gives it. */
export interface ProductRecord {
  id: string;
  subject: string;
  occursOn: string;
  contactRef: string;
  modifiedAt: string;
}

export interface SeededEvent {
  eventId: string;
  recordId: string;
  changedAt: string;
  deliveryOrder: number;
  outOfOrderPairOf?: string;
}

export interface OfferedRecord {
  id: string;
  offer: Record<string, unknown>;
}

interface SeedItem {
  itemId: string;
  scope: string;
  sensitivity: string;
  dataClass?: string;
  mockSeedForm: Record<string, unknown>;
}

const MILLISECONDS_PER_DAY = 86_400_000;
const MILLISECONDS_PER_MINUTE = 60_000;

export class SaasStore {
  public readonly records: ProductRecord[] = [];
  public readonly events: SeededEvent[] = [];
  public readonly protectedTitles = new Set<string>();
  public readonly offers = new Map<string, OfferedRecord>();
  public readonly received: ReceivedCall[] = [];
  /** The record the duplicate fault repeats, from the seed's duplicate fixture. */
  public duplicateRecordId = "";
  public malformedPayload = "";
  public webhookDeliveriesSent = 0;

  public constructor(seed: MockSeed, private readonly start: Date, settings: AccessSettings) {
    for (const item of seed.records as readonly SeedItem[]) this.load(item, settings);
    this.records.sort((left, right) => left.modifiedAt.localeCompare(right.modifiedAt) || left.id.localeCompare(right.id));
  }

  private load(item: SeedItem, settings: AccessSettings): void {
    const form = item.mockSeedForm;
    if (form.fault === "malformed") {
      this.malformedPayload = String(form.payload);
      return;
    }
    if (form.fault === "duplicate") {
      this.duplicateRecordId = String(form.productId);
      return;
    }
    if (item.itemId.startsWith("SAAS-EVT-")) {
      this.events.push({
        eventId: String(form.eventId),
        recordId: String(form.recordId),
        changedAt: this.minutesFromStart(Number(form.changedAtOffsetMinutes)),
        deliveryOrder: Number(form.deliveryOrder),
        ...(form.outOfOrderPairOf ? { outOfOrderPairOf: String(form.outOfOrderPairOf) } : {}),
      });
      return;
    }
    // A filter plant is never loaded as a product record: only its title is kept, to refuse it if offered.
    const isFilterPlant = item.itemId.startsWith("PLANT-FILTER-");
    if (isProtected({ ...item, isFilterPlant }, settings)) this.protectedTitles.add(String(form.title));
    if (!isFilterPlant && mayBeRead(item, settings)) this.records.push(this.productRecord(form));
  }

  private productRecord(form: Record<string, unknown>): ProductRecord {
    return {
      id: String(form.productId),
      subject: String(form.title),
      occursOn: new Date(this.start.getTime() + Number(form.dateOffset) * MILLISECONDS_PER_DAY).toISOString().slice(0, 10),
      contactRef: String(form.linkedStakeholderRef),
      modifiedAt: this.minutesFromStart(Number(form.changedAtOffsetMinutes)),
    };
  }

  private minutesFromStart(minutes: number): string {
    return new Date(this.start.getTime() + minutes * MILLISECONDS_PER_MINUTE).toISOString();
  }

  /** Records changed at or after a time, oldest change first. */
  public changedSince(since: number): ProductRecord[] {
    return this.records.filter((record) => Date.parse(record.modifiedAt) >= since);
  }

  /** SM-07: a key seen before gives the first result and creates nothing. */
  public offer(idempotencyKey: string, offer: Record<string, unknown>): { id: string; created: boolean } {
    const earlier = this.offers.get(idempotencyKey);
    if (earlier) return { id: earlier.id, created: false };
    const id = `SAAS-NEW-${String(this.offers.size + 1).padStart(3, "0")}`;
    this.offers.set(idempotencyKey, { id, offer: structuredClone(offer) });
    return { id, created: true };
  }
}
