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

const ANY_ADDRESS = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const SIMULATION_DOMAINS = new Set(["evo-sim.example", "gov-sim.example"]);

/**
 * F-017 (SYN-SAF-02): every address in a mail or calendar seed is on `evo-sim.example` or `gov-sim.example`. Returns
 * one reason per other domain found; the address itself is not repeated, so the reason holds no person's data.
 */
export function outlookAddressProblems(text: string): string[] {
  const domains = new Set([...text.matchAll(ANY_ADDRESS)].map((match) => match[0].split("@")[1].toLowerCase()));
  return [...domains].filter((domain) => !SIMULATION_DOMAINS.has(domain)).map(() => "address outside the simulation domains");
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
