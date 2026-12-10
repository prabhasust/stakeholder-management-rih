// One run's mailboxes, built from the sys-002 seed (mail-mock.md "State"). Each seeded hub user has a mailbox of the
// message copies they own; a message is found only in its owner's mailbox (OM-01). Dates are moved by the run's start
// time minus the pack's anchor T, so the seed's relative times hold on any run (SYN-TIM-01).
import { readFileSync } from "node:fs";
import type { MockSeed } from "../shared/seed-loader";

/** A Graph message as the mock holds it: the seed's real-interface form, with dates moved. */
export type GraphMessage = Record<string, unknown> & { id: string; internetMessageId: string; attachments: Array<Record<string, unknown>> };

/** Who put a message there: the seed, or the scenario engine. The hub never sends mail (FR-004), so it is never an origin. */
export type MessageOrigin = "seed" | "scenario-engine";

interface SeedMessageRecord {
  itemId: string;
  ownerUserId: string;
  mockSeedForm: Record<string, unknown>;
  realInterfaceForm: Record<string, unknown>;
}

interface HeldMessage {
  message: GraphMessage;
  origin: MessageOrigin;
}

const GENERATED_PACK = "data/synthetic/generated/pack.json";

/** The pack's anchor T at midnight UTC: the instant the seeds' times were written against. */
export function packAnchor(): number {
  const pack = JSON.parse(readFileSync(GENERATED_PACK, "utf8")) as { calendarAnchorT: string };
  return Date.parse(`${pack.calendarAnchorT}T00:00:00Z`);
}

/** Moves an ISO instant by a number of milliseconds. */
export function shiftInstant(value: unknown, shiftMilliseconds: number): string {
  return new Date(Date.parse(String(value)) + shiftMilliseconds).toISOString();
}

const isFaultFixture = (record: SeedMessageRecord): boolean => typeof record.mockSeedForm.faultFixtureId === "string";

export class MailboxStore {
  public readonly seedPackVersion: string;
  /** The malformed body `bad_data` serves (the seed's malformed fault fixture). */
  public readonly malformedPayload: string;
  private readonly mailboxes = new Map<string, Map<string, HeldMessage>>();

  public constructor(seed: MockSeed, simulationNow: Date) {
    this.seedPackVersion = seed.packVersion ?? "";
    const shift = simulationNow.getTime() - packAnchor();
    const records = (seed.records ?? []) as SeedMessageRecord[];
    const malformed = records.find((record) => record.mockSeedForm.fault === "malformed");
    this.malformedPayload = String(malformed?.mockSeedForm.payload ?? "{");
    for (const record of records.filter((candidate) => !isFaultFixture(candidate))) {
      const form = structuredClone(record.realInterfaceForm) as GraphMessage;
      form.sentDateTime = shiftInstant(form.sentDateTime, shift);
      form.receivedDateTime = shiftInstant(form.receivedDateTime, shift);
      this.add(record.ownerUserId, form, "seed");
    }
  }

  public add(ownerUserId: string, message: GraphMessage, origin: MessageOrigin): void {
    const mailbox = this.mailboxes.get(ownerUserId) ?? new Map<string, HeldMessage>();
    mailbox.set(message.id, { message, origin });
    this.mailboxes.set(ownerUserId, mailbox);
  }

  /** The message with this id in this user's mailbox only; another user's message is not found (OM-01). */
  public find(ownerUserId: string, messageId: string): GraphMessage | undefined {
    return this.mailboxes.get(ownerUserId)?.get(messageId)?.message;
  }

  /** Takes a message out of a mailbox, as deleting it in Outlook would (F-018 TS-33). */
  public remove(ownerUserId: string, messageId: string): void {
    this.mailboxes.get(ownerUserId)?.delete(messageId);
  }

  /** Copies of one user's messages, for tests. */
  public messagesOf(ownerUserId: string): GraphMessage[] {
    return [...(this.mailboxes.get(ownerUserId)?.values() ?? [])].map((held) => structuredClone(held.message));
  }

  /** The owner of a conversation's earlier message, used to thread a reply. Undefined when the thread is unknown. */
  public conversationOf(internetMessageId: string): string | undefined {
    for (const mailbox of this.mailboxes.values()) {
      for (const held of mailbox.values()) if (held.message.internetMessageId === internetMessageId) return String(held.message.conversationId);
    }
    return undefined;
  }

  public counts(): { mailboxCount: number; messageCount: number; messagesByOrigin: Partial<Record<MessageOrigin, number>> } {
    const messagesByOrigin: Partial<Record<MessageOrigin, number>> = {};
    let messageCount = 0;
    for (const mailbox of this.mailboxes.values()) {
      for (const held of mailbox.values()) {
        messageCount += 1;
        messagesByOrigin[held.origin] = (messagesByOrigin[held.origin] ?? 0) + 1;
      }
    }
    return { mailboxCount: this.mailboxes.size, messageCount, messagesByOrigin };
  }
}
