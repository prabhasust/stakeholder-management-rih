// The messaging mock's own request log (F-040 rule MSG-09): one entry for every vendor call of a run, with no cap, so a
// test can count calls exactly. It holds names and classes of fields, never a body value or a token (SIM-MCK-10).

export interface MessagingLogEntry {
  at: string;
  /** What the caller sent in `x-ms-client-request-id`; empty when it sent none. */
  requestId: string;
  callerClientId: string;
  audience: string;
  operationId: string;
  /** The entity or workflow part of the address. */
  entity: string;
  messageId?: string;
  fields: Array<{ name: string; dataClass: string }>;
  /** `stored`, `duplicate`, `delivered`, `removed`, `unlocked`, `accepted`, `empty`, or the refusing status. */
  outcome: string;
}

export class MessagingRequestLog {
  private readonly entries: MessagingLogEntry[] = [];

  public add(entry: MessagingLogEntry): void {
    this.entries.push(entry);
  }

  public read(): MessagingLogEntry[] {
    return this.entries.map((entry) => ({ ...entry, fields: entry.fields.map((field) => ({ ...field })) }));
  }
}

/** The names of a JSON body's top-level fields, each with its class from the contract; none for any other body. */
export function fieldsOfBody(body: Buffer, classes: Readonly<Record<string, string>>): MessagingLogEntry["fields"] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body.toString("utf8"));
  } catch {
    return [];
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return [];
  return Object.keys(parsed).map((name) => ({ name, dataClass: classes[name] ?? "unclassed" }));
}
