// The received-fields record (SM-06, SIM-MCK-10): every call the mock got, refused ones included, with every field it
// carried. It exists so a test can prove what left the hub. Header names only: a credential's value is never kept.

export interface ReceivedCall {
  method: string;
  path: string;
  requestId: string;
  idempotencyKey?: string;
  headerNames: string[];
  /** The body's fields with their values; the synthetic values are the evidence. */
  fields: Record<string, unknown>;
  status: number;
}
