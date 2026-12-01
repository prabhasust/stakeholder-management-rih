// One request identifier per user action (FR-017): a UUID v4, the form the backend accepts.

export function newRequestId(): string {
  return crypto.randomUUID();
}
