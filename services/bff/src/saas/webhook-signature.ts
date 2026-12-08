// The signature and sending time of a webhook delivery (FR-005, FR-006; data-model §5.1). The header is
// `SRIH-Signature: t=<unix seconds>,v1=<hex>`, and the HMAC covers the time and the raw body, so neither can change.
import { createHmac, timingSafeEqual } from "node:crypto";

export type SignatureCheck = "ok" | "signature_missing" | "signature_malformed" | "sending_time_outside_window" | "signature_mismatch";

const HEADER = /^t=([0-9]{1,12}),v1=([0-9a-f]{64})$/;

export function checkSignature(header: string | undefined, rawBody: Buffer, secret: string, now: Date, windowSeconds: number): SignatureCheck {
  if (header === undefined) return "signature_missing";
  const parts = HEADER.exec(header);
  if (!parts) return "signature_malformed";
  const [, sentAt = "", signature = ""] = parts;
  // Whole seconds on both sides: the header carries no fraction.
  if (Math.abs(Math.floor(now.getTime() / 1000) - Number(sentAt)) > windowSeconds) return "sending_time_outside_window";
  const expected = createHmac("sha256", secret).update(`${sentAt}.`).update(rawBody).digest();
  // Constant time, so the time taken says nothing about how much of a guess was right. Both are 32 bytes by now.
  return timingSafeEqual(expected, Buffer.from(signature, "hex")) ? "ok" : "signature_mismatch";
}
