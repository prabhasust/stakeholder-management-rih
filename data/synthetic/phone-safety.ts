// Fictional phone omission for FR-004 and FR-012.

/** Omits a phone until an approved fictional range is supplied. */
export function omitUnapprovedPhone(phoneRange?: string): null | string {
  if (!phoneRange) return null;
  if (!/^055[0-9] [0-9]{3} [0-9]{3}$/.test(phoneRange)) return null;
  return phoneRange;
}
