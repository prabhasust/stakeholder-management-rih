// Pack safety validation for FR-004, FR-006 and SYN-SAF-01 to SYN-SAF-11.

export interface SafetyValidationInput {
  items?: readonly unknown[];
  syntheticPersons?: readonly unknown[];
  // Other output text, such as plants.json, the name-screen report and the fault fixtures (F-048).
  texts?: readonly string[];
}

export interface SafetyValidationResult {
  isSafe: boolean;
  reasons: string[];
}

const prohibitedEmailDomain = /@[a-z0-9.-]*(gov|agency|energy|actew|evo)[a-z0-9.-]*\.(au|com)/i;
const prohibitedIdentifier = /\b(?:TFN|ABN|ACN|medicare|passport)\b/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

/** Validates synthetic-only data and returns reasons for refusal. */
export function validatePackSafety(input: SafetyValidationInput): SafetyValidationResult {
  const text = JSON.stringify(input);
  const reasons: string[] = [];
  if (prohibitedEmailDomain.test(text)) reasons.push("real-style email domain");
  if (prohibitedIdentifier.test(text)) reasons.push("prohibited identifier");
  if (/street address|production extract/i.test(text)) reasons.push("prohibited content");

  for (const person of input.syntheticPersons ?? []) {
    if (!isRecord(person) || typeof person.inventedName !== "string" || person.inventedName.trim().length === 0) {
      reasons.push("missing invented name");
    }
  }
  for (const item of input.items ?? []) {
    if (!isRecord(item) || item.simulatedMarking !== true) reasons.push("missing simulated marking");
  }
  return { isSafe: reasons.length === 0, reasons };
}
