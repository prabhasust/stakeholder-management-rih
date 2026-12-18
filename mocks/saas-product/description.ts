// The SaaS mock's machine-readable description (SIM-MCK-02, SIM-MCK-17; S/mock-specifications/saas-mock.md).

export interface SaasMockDescription {
  mockVersion: string;
  copies: string;
  rules: Array<{ id: string; summary: string }>;
  slowDelayMilliseconds: number;
  retryAfterSeconds: number;
  leftOut: string[];
}

export function describeSaasMock(settings: { slowDelayMilliseconds: number; retryAfterSeconds: number }): SaasMockDescription {
  return {
    mockVersion: "saas-mock 1.0.0",
    copies: "A generic stand-in, no named product: saas-product.openapi.yaml 1.0.0",
    rules: [
      { id: "SM-01", summary: "Serves GET and POST /saas/records as the contract says." },
      { id: "SM-02", summary: "Only the service key in X-Api-Key; anything else is 401." },
      { id: "SM-03", summary: "State is kept per run, starts from sys-017.json and returns to it on reset." },
      { id: "SM-04", summary: "Reads give only items in the service identity's scopes that are not ring-fenced, restricted or opinion; filter plants are never records." },
      { id: "SM-05", summary: "An offer whose subject is the title of a filter plant or ring-fenced item is 403." },
      { id: "SM-06", summary: "Every call is kept with every field it carried." },
      { id: "SM-07", summary: "A repeated Idempotency-Key is 200 with the first id and creates nothing." },
      { id: "SM-08", summary: "Five fault modes: down, slow, throttled, bad_data and duplicate." },
      { id: "SM-09", summary: "Sends seeded webhook events: signed, repeat, unsigned, wrong_signature, late and out_of_order." },
    ],
    ...settings,
    leftOut: [
      "A real product's sign-in flow",
      "A real product's rate limits",
      "A real product's error bodies and field set",
      "Webhook retries and a real signature scheme",
      "Deletes and other writes",
      "Returning an offered record in a change read (a record needs a contact reference, which the hub never sends)",
      "Judging the scope of an offered record that matches no seeded item (the hub sends no scope)",
    ],
  };
}
