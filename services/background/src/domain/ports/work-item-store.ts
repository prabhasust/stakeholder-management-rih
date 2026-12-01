// Port: where work items are kept. In memory in F-012 (synthetic items only); durable adapters follow DEC-F012-02.
import type { WorkItem } from "../job";

export interface WorkItemStore {
  put(item: WorkItem): Promise<void>;
  get(itemRef: string): Promise<WorkItem | undefined>;
  listForJob(jobId: string): Promise<WorkItem[]>;
  /** Items held aside or discarded, oldest first. A held-aside item is never removed on its own (D-Q5). */
  listHeldAside(): Promise<WorkItem[]>;
}
