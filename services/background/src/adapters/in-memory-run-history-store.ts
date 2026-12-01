// In-memory run history (ADR-003). A durable store replaces it once DEC-F012-02 closes.
import type { RunHistoryStore } from "../domain/ports/run-history-store";
import type { RunHistoryEntry } from "../domain/run-history";

export class InMemoryRunHistoryStore implements RunHistoryStore {
  // Oldest first; reads reverse the order where newest-first is promised.
  private readonly entries: RunHistoryEntry[] = [];

  public async add(entry: RunHistoryEntry): Promise<void> {
    this.entries.push(structuredClone(entry));
  }

  public async update(runId: string, changes: Partial<RunHistoryEntry>): Promise<RunHistoryEntry | undefined> {
    const index = this.entries.findIndex((entry) => entry.runId === runId);
    if (index < 0) return undefined;
    this.entries[index] = { ...this.entries[index], ...structuredClone(changes) };
    return structuredClone(this.entries[index]);
  }

  public async get(runId: string): Promise<RunHistoryEntry | undefined> {
    const found = this.entries.find((entry) => entry.runId === runId);
    return found ? structuredClone(found) : undefined;
  }

  public async listForJob(jobId: string): Promise<RunHistoryEntry[]> {
    return this.entries.filter((entry) => entry.jobId === jobId).reverse().map((entry) => structuredClone(entry));
  }

  public async findActive(jobId: string): Promise<RunHistoryEntry | undefined> {
    const found = this.entries.find((entry) => entry.jobId === jobId && entry.outcome === "running");
    return found ? structuredClone(found) : undefined;
  }

  public async listRunning(): Promise<RunHistoryEntry[]> {
    return this.entries.filter((entry) => entry.outcome === "running").map((entry) => structuredClone(entry));
  }

  public async latestScheduled(jobId: string): Promise<string | undefined> {
    const scheduled = this.entries.filter((entry) => entry.jobId === jobId && entry.startedBy === "schedule");
    if (scheduled.length === 0) return undefined;
    return scheduled.map((entry) => entry.startTime).sort().at(-1);
  }
}
