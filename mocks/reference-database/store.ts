// What one run of the database mock holds: the reference rows of its seed (60 projects and 240 sites, with the one test row),
// the cursors it has issued (DB-03) and the run's test-only settings. A reset builds all of it again from the seed, so every
// cursor issued before it is unknown afterwards.
import { randomBytes } from "node:crypto";
import { loadMockSeed } from "../shared/seed-loader";
import type { WiderLogEntry, WiderRunState } from "../shared/wider-backend-core";

export const SEED_NAME = "sys-025";
/** Page size (DEC-F042-11). */
export const PAGE_SIZE = 50;

/** A reference row as the database serves it (contract `ReferenceRow`). */
export interface ReferenceRowValue {
  rowId: string;
  table: "projects" | "sites";
  name: string;
  storyline: "C" | "D";
  scope: "network" | "retail-facing";
  sensitivity: "general" | "sensitive";
  retired: boolean;
  projectId?: string;
  locality: string;
}

/** The run settings only a test changes. A reset restores the defaults. */
export interface DatabaseRunSettings {
  approvedDataClasses: string[];
  /** A-09: lets every row through, to show the backend's own filter holds. Refused outside simulated mode. */
  accessFilterOff: boolean;
}

export const DEFAULT_SETTINGS: DatabaseRunSettings = { approvedDataClasses: [], accessFilterOff: false };

/** What a cursor stands for: the list it pages, whose it is and where it stops. */
interface IssuedCursor {
  listKey: string;
  oid: string;
  offset: number;
}

export class DatabaseState implements WiderRunState {
  public readonly log: WiderLogEntry[] = [];
  public readonly packVersion: string;
  public readonly settings: DatabaseRunSettings = structuredClone(DEFAULT_SETTINGS);
  public readonly rows: readonly ReferenceRowValue[];
  private readonly cursors = new Map<string, IssuedCursor>();

  public constructor(seedsFolder?: string) {
    const seed = loadMockSeed(SEED_NAME, { seedsFolder });
    this.packVersion = seed.packVersion ?? "";
    // The two fault fixtures are not rows: a fault is made when one is switched on.
    this.rows = (seed.records as Array<{ realInterfaceForm: ReferenceRowValue; mockSeedForm: { fault?: string } }>)
      .filter((record) => record.mockSeedForm.fault === undefined)
      .map((record) => ({ ...record.realInterfaceForm }));
  }

  /** Issues a cursor that stops after `offset` rows of the list `listKey`, for this person. */
  public issueCursor(listKey: string, oid: string, offset: number): string {
    const cursor = `cur-${randomBytes(12).toString("hex")}`;
    this.cursors.set(cursor, { listKey, oid, offset });
    return cursor;
  }

  /** Where the page after `cursor` starts, or nothing when the cursor was not issued in this run for this list and person (DB-03). */
  public offsetAfter(cursor: string, listKey: string, oid: string): number | undefined {
    const issued = this.cursors.get(cursor);
    return issued && issued.listKey === listKey && issued.oid === oid ? issued.offset : undefined;
  }
}
