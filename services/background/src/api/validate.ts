// Input checks for the job-control interface: unknown fields, sizes and ranges are refused (BE-09, API-02).

const JOB_ID = /^[a-z0-9-]{3,64}$/;
const ITEM_REF = /^[A-Za-z0-9:-]{1,128}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isJobId = (value: string): boolean => JOB_ID.test(value);
export const isItemRef = (value: string): boolean => ITEM_REF.test(value);
export const isUuid = (value: string): boolean => UUID.test(value);

export type Checked<T> = { ok: true; value: T } | { ok: false; detail: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The optional body of `startJobNow`: `{ triggeringEventTime? }` and nothing else. */
export function checkStartJobRequest(body: unknown): Checked<{ triggeringEventTime?: string }> {
  if (body === undefined) return { ok: true, value: {} };
  if (!isPlainObject(body)) return { ok: false, detail: "The body must be an object" };
  const unknown = Object.keys(body).filter((key) => key !== "triggeringEventTime");
  if (unknown.length > 0) return { ok: false, detail: `Unknown field: ${unknown[0]}` };
  const time = body.triggeringEventTime;
  if (time === undefined) return { ok: true, value: {} };
  if (typeof time !== "string" || Number.isNaN(Date.parse(time))) return { ok: false, detail: "triggeringEventTime must be a date-time" };
  return { ok: true, value: { triggeringEventTime: time } };
}

/** Paging: `pageSize` 1 to 100 (default 25) and an opaque `cursor` of at most 256 characters. */
export function checkPaging(query: URLSearchParams): Checked<{ offset: number; pageSize: number }> {
  const rawSize = query.get("pageSize");
  const pageSize = rawSize === null ? 25 : Number(rawSize);
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) return { ok: false, detail: "pageSize must be a whole number from 1 to 100" };
  const cursor = query.get("cursor");
  if (cursor === null) return { ok: true, value: { offset: 0, pageSize } };
  if (cursor.length > 256) return { ok: false, detail: "cursor is too long" };
  const offset = Number(Buffer.from(cursor, "base64url").toString("utf8"));
  if (!Number.isInteger(offset) || offset < 0) return { ok: false, detail: "cursor is not valid" };
  return { ok: true, value: { offset, pageSize } };
}

/** The next cursor for a page, or nothing when the page reaches the end. */
export function nextCursor(offset: number, pageSize: number, total: number): string | undefined {
  return offset + pageSize < total ? Buffer.from(String(offset + pageSize)).toString("base64url") : undefined;
}

export function checkIdempotencyKey(value: string | undefined): boolean {
  return value !== undefined && value.length >= 8 && value.length <= 128;
}
