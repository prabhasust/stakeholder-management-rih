// Payload-free mock request logs for FR-008 and CHK030.

export interface MockRequestLogEntry {
  requestIdentifier: string;
  fieldNames: string[];
  dataClasses: string[];
  outcome: string;
  runId: string;
}

/** Stores metadata only and accepts no payload values. */
export class MockRequestLog {
  private readonly latestEntryLimit = 100;
  private readonly entries: MockRequestLogEntry[] = [];

  public record(entry: MockRequestLogEntry): void {
    this.entries.push(entry);
    if (this.entries.length > this.latestEntryLimit) {
      this.entries.splice(0, this.entries.length - this.latestEntryLimit);
    }
  }

  public read(runId: string): MockRequestLogEntry[] {
    return this.entries
      .filter((entry) => entry.runId === runId)
      .map((entry) => ({ ...entry, fieldNames: [...entry.fieldNames], dataClasses: [...entry.dataClasses] }));
  }

  public destroy(runId: string): void {
    for (let index = this.entries.length - 1; index >= 0; index -= 1) {
      if (this.entries[index].runId === runId) this.entries.splice(index, 1);
    }
  }
}
