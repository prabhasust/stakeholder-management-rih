// The titles of the two restore lists (UI-05). They sit apart from `interaction-messages.ts` because the shell needs them
// when it registers the Interactions item, and the rest of the messages should load only with the pages that use them
// (F-010's first-load JavaScript budget).
export const REMOVAL_LIST_TITLES = { "soft-deleted": "Soft-deleted interactions", archived: "Archived interactions" } as const;
