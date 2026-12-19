// One run's Teams state, built from the sys-003 seed (teams-mock.md section 3). A message is held under its recipient and seen
// only by them (TM-02). The seed's dates are whole minutes from T; they are moved to the run's start, so the same seed gives
// sensible times on any day (SYN-SEED-03). The store holds what it was told and acts on none of it (no content is read).
import type { MockSeed } from "../shared/seed-loader";
import { rebaseSeedDates, type SeedRecordWithOffset } from "../shared/seed-rebase";

/** The body of a send (contract `ActivityNotification`): the kind of notification in words and one fixed link. */
export interface ActivityNotificationBody {
  topic: { source: string; value: string; webUrl: string };
  activityType: string;
  previewText: { content: string };
  templateParameters: Array<{ name: string; value: string }>;
}

/** Who put a message there: the seed, or the hub's own send. */
export type MessageOrigin = "seed" | "hub";

export interface HeldMessage {
  origin: MessageOrigin;
  /** When it was received, as an ISO time on the run's clock. */
  receivedAt: string;
  body: ActivityNotificationBody;
}

export type MeetingHost = "government" | "client";

/** A meeting with its transcript, taken in from the seed or the scenario engine (TM-07). No route serves it to a connector. */
export interface HeldMeeting {
  itemId: string;
  host: MeetingHost;
  transcript: string;
  sensitivity: string;
  dataClass: string;
  /** The seeded hub users who were in it. */
  participants: string[];
  origin: "seed" | "scenario-engine";
}

/** A seeded access plant: a record that only its permitted viewers may see (SYN section 9.6). */
interface HeldPlant {
  itemId: string;
  permittedViewers: string[];
}

interface SeedRecord extends SeedRecordWithOffset {
  itemId: string;
  dateOffset: number;
  permittedViewers: string[];
  mockSeedForm: { itemKind: string; recipient: string | null; meeting?: { host: MeetingHost; transcript: string }; fault?: string };
  realInterfaceForm: Record<string, unknown>;
  sensitivity: string;
  dataClass: string;
}

export interface StoreCounts {
  messageCount: number;
  meetingCount: number;
  plantCount: number;
  messagesByOrigin: Partial<Record<MessageOrigin, number>>;
}

export class TeamsStore {
  public readonly seedPackVersion: string;
  /** The body `bad_data` serves in place of the 204: the seed's malformed fault fixture. */
  public readonly malformedPayload: string;
  private readonly messagesByRecipient = new Map<string, HeldMessage[]>();
  private readonly heldMeetings: HeldMeeting[] = [];
  private readonly plants: HeldPlant[] = [];

  public constructor(seed: MockSeed, simulationNow: Date) {
    this.seedPackVersion = seed.packVersion ?? "";
    const records = rebaseSeedDates((seed.records ?? []) as SeedRecord[], simulationNow) as Array<SeedRecord & { date: string }>;
    const malformed = records.find((record) => record.mockSeedForm.fault === "malformed");
    this.malformedPayload = String(malformed?.realInterfaceForm.rawBody ?? "{");
    // A fault fixture is not a message anyone holds: it feeds a fault mode only.
    for (const record of records.filter((candidate) => candidate.mockSeedForm.fault === undefined)) this.takeInSeedRecord(record);
  }

  private takeInSeedRecord(record: SeedRecord & { date: string }): void {
    const { itemKind, recipient, meeting } = record.mockSeedForm;
    if (itemKind === "activity-notification" && recipient) {
      this.addMessage(recipient, record.realInterfaceForm as unknown as ActivityNotificationBody, "seed", record.date);
    } else if (itemKind === "meeting" && meeting) {
      this.addMeeting({ itemId: record.itemId, host: meeting.host, transcript: meeting.transcript, sensitivity: record.sensitivity, dataClass: record.dataClass, participants: [...record.permittedViewers], origin: "seed" });
    } else if (itemKind === "plant" || (itemKind === undefined && record.itemId.startsWith("PLANT-"))) {
      // The base's access plant has no itemKind: it is the F-003 plant form (SYN section 9.6).
      this.plants.push({ itemId: record.itemId, permittedViewers: [...record.permittedViewers] });
    }
  }

  public addMessage(recipientId: string, body: ActivityNotificationBody, origin: MessageOrigin, receivedAt: string): void {
    const held = this.messagesByRecipient.get(recipientId) ?? [];
    held.push({ origin, receivedAt, body: structuredClone(body) });
    this.messagesByRecipient.set(recipientId, held);
  }

  public addMeeting(meeting: HeldMeeting): void {
    this.heldMeetings.push(structuredClone(meeting));
  }

  /** Copies of one recipient's messages: nobody else's are returned (TM-02). */
  public messagesOf(recipientId: string): HeldMessage[] {
    return structuredClone(this.messagesByRecipient.get(recipientId) ?? []);
  }

  public meetings(): HeldMeeting[] {
    return structuredClone(this.heldMeetings);
  }

  /** The seeded plants this user may see; any other user sees none (TM-02). */
  public plantsVisibleTo(userId: string): string[] {
    return this.plants.filter((plant) => plant.permittedViewers.includes(userId)).map((plant) => plant.itemId);
  }

  public counts(): StoreCounts {
    const messagesByOrigin: Partial<Record<MessageOrigin, number>> = {};
    let messageCount = 0;
    for (const held of this.messagesByRecipient.values()) {
      for (const message of held) {
        messageCount += 1;
        messagesByOrigin[message.origin] = (messagesByOrigin[message.origin] ?? 0) + 1;
      }
    }
    return { messageCount, meetingCount: this.heldMeetings.length, plantCount: this.plants.length, messagesByOrigin };
  }
}
