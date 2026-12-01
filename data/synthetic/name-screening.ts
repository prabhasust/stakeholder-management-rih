// Invented-person name screening for FR-004 and SYN-SAF-01.

/** Rejects name screening until an office-holder screening list is configured. */
export function isInventedPersonNameSafe(): boolean {
  throw new Error("No office-holder screening list is configured");
}
