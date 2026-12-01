// In-memory work items (ADR-003). Items are synthetic in F-012; a durable home follows DEC-F012-02 (P20).
import type { WorkItem } from "../domain/job";
import type { WorkItemStore } from "../domain/ports/work-item-store";

export class InMemoryWorkItemStore implements WorkItemStore {
  private readonly items = new Map<string, WorkItem>();

  public async put(item: WorkItem): Promise<void> {
    this.items.set(item.itemRef, structuredClone(item));
  }

  public async get(itemRef: string): Promise<WorkItem | undefined> {
    const found = this.items.get(itemRef);
    return found ? structuredClone(found) : undefined;
  }

  public async listForJob(jobId: string): Promise<WorkItem[]> {
    return [...this.items.values()].filter((item) => item.jobId === jobId).map((item) => structuredClone(item));
  }

  public async listHeldAside(): Promise<WorkItem[]> {
    return [...this.items.values()]
      .filter((item) => item.state === "held-aside" || item.state === "discarded")
      .sort((a, b) => (a.heldAsideAt ?? "").localeCompare(b.heldAsideAt ?? ""))
      .map((item) => structuredClone(item));
  }
}
