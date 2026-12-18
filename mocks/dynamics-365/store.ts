// One run's state of the Dynamics 365 mock (spec §3): the seeded accounts and contacts, the two fault fixtures, and the
// record of calls received (DYN-06). A reset builds a new store from the seed.
import type { MockSeed } from "../shared/seed-loader";
import { viewersOf } from "./rules";

export type EntitySet = "accounts" | "contacts";

/** A record as the interface gives it, with the people who may read it (DYN-02). */
export interface DynamicsRecord {
  itemId: string;
  entitySet: EntitySet;
  id: string;
  /** The columns exactly as the contract names them. */
  columns: Record<string, unknown>;
  viewers: readonly string[];
}

/** DYN-06: what the mock learned of one call. Header names only; a token or its value is never kept. */
export interface ReceivedCall {
  method: string;
  path: string;
  query: Array<[string, string]>;
  /** The `oid` of a verified user token; absent for a refused call. */
  callerOid?: string;
  requestId: string;
  headerNames: string[];
  status: number;
}

interface SeedItem {
  itemId: string;
  kind: string;
  sensitivity?: unknown;
  responsiblePersonId: string;
  permittedViewers: string[];
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
}

const KIND_TO_SET: Record<string, EntitySet | undefined> = { "dynamics-account": "accounts", "dynamics-contact": "contacts" };
const ID_COLUMN: Record<EntitySet, string> = { accounts: "accountid", contacts: "contactid" };

export class DynamicsStore {
  public readonly accounts: DynamicsRecord[] = [];
  public readonly contacts: DynamicsRecord[] = [];
  public readonly received: ReceivedCall[] = [];
  /** The account the duplicate fault repeats, from the seed's duplicate fixture. */
  public duplicateAccountId = "";
  public malformedPayload = "";

  public constructor(seed: MockSeed) {
    for (const item of seed.records as readonly SeedItem[]) this.load(item);
  }

  private load(item: SeedItem): void {
    const fault = item.mockSeedForm.fault;
    if (fault === "malformed") {
      this.malformedPayload = String(item.mockSeedForm.payload);
      return;
    }
    if (fault === "duplicate") {
      this.duplicateAccountId = String(item.realInterfaceForm.accountid);
      return;
    }
    const entitySet = KIND_TO_SET[item.kind];
    if (entitySet === undefined) return;
    const record: DynamicsRecord = {
      itemId: item.itemId,
      entitySet,
      id: String(item.realInterfaceForm[ID_COLUMN[entitySet]]),
      columns: structuredClone(item.realInterfaceForm),
      viewers: viewersOf(item),
    };
    (entitySet === "accounts" ? this.accounts : this.contacts).push(record);
  }

  public recordsOf(entitySet: EntitySet): DynamicsRecord[] {
    return entitySet === "accounts" ? this.accounts : this.contacts;
  }

  /** DYN-02: the records of one entity set this user may read, in the seed's order. */
  public visibleTo(entitySet: EntitySet, userId: string): DynamicsRecord[] {
    return this.recordsOf(entitySet).filter((record) => record.viewers.includes(userId));
  }

  /** The record, or nothing when it is missing or the user may not read it: the caller cannot tell which. */
  public readableBy(entitySet: EntitySet, id: string, userId: string): DynamicsRecord | undefined {
    return this.visibleTo(entitySet, userId).find((record) => record.id === id);
  }
}
