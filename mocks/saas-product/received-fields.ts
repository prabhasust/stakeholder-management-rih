// The received-fields record (SM-06, SIM-MCK-10): every call the mock got, refused ones included, with every field it
// carried. It exists so a test can prove what left the hub. Header names only: a credential's value is never kept.

export interface ReceivedCall {
  method: string;
  path: string;
  requestId: string;
  idempotencyKey?: string;
  headerNames: string[];
  /** Every query name and value, in the order sent. */
  query: Array<[string, string]>;
  /** The body's fields with their values; the synthetic values are the evidence. */
  fields: Record<string, unknown>;
  /** The body's text when it gave no fields: it was too large, or not a JSON object. */
  unreadBody?: string;
  status: number;
}
