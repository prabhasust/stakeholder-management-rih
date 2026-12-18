// The addresses of the Migration review and Knowledge sessions screens (F-033 UI-01, UI-03, UI-07, UI-08). Kept apart from the
// screens so the shell can read them without loading the screens.
export const MIGRATION_PATH = "/migration";
export const KNOWLEDGE_PATH = "/knowledge-sessions";

const ID = "[0-9a-fA-F-]{36}";
const BATCH_ADDRESS = new RegExp(`^${MIGRATION_PATH}/(${ID})$`);
const SESSION_ADDRESS = new RegExp(`^${KNOWLEDGE_PATH}/(${ID})$`);

export type MigrationAddress = { page: "list" } | { page: "batch"; batchId: string };
export type KnowledgeAddress = { page: "list" } | { page: "session"; sessionId: string };

/** What an address under Migration review names, or undefined when there is no screen at it. */
export function migrationPageOf(path: string): MigrationAddress | undefined {
  if (path === MIGRATION_PATH) return { page: "list" };
  const batch = BATCH_ADDRESS.exec(path);
  return batch === null ? undefined : { page: "batch", batchId: batch[1] };
}

/** What an address under Knowledge sessions names, or undefined when there is no screen at it. */
export function knowledgePageOf(path: string): KnowledgeAddress | undefined {
  if (path === KNOWLEDGE_PATH) return { page: "list" };
  const session = SESSION_ADDRESS.exec(path);
  return session === null ? undefined : { page: "session", sessionId: session[1] };
}
