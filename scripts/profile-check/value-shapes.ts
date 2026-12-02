// The shapes the profile check refuses, exactly as research R-10 defines them (FR-007, FR-025, D-24).
// A reason made here never carries the value: it runs first so no later message can quote it.
import { JsonValue, Placeholder, Reason, childPointer, isObject } from "./types";

/** A named reference stands for a real identifier supplied at deploy time (data model 1.3). */
export const NAMED_REFERENCE = /^ref:[a-z][a-z0-9-]{2,62}$/;
/** A placeholder is a value a person must still supply; it is never accepted as a value. */
export const PLACEHOLDER = /^<supply: [a-z0-9 ,.()-]{1,80}>$/;

const PRIVATE_KEY_BLOCK = /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/;
const SECRET_ASSIGNMENT = /(?:AccountKey|SharedAccessKey|SharedAccessSignature|Password|Pwd)\s*=/i;
const NAME_VALUE_PAIR = /^\s*[A-Za-z][A-Za-z0-9 _.-]*=/;
const SECRET_WORDS = ["password", "secret", "accesskey", "apikey", "connectionstring", "sas"];

const GUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
// Two or more dot-separated labels, ending in an alphabetic label of 2 to 63 letters.
const DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i;

/** True when the text looks like a key, a password or a connection string. */
export function isSecretShaped(text: string): boolean {
  if (PRIVATE_KEY_BLOCK.test(text) || SECRET_ASSIGNMENT.test(text)) {
    return true;
  }
  // "name=value;" twice or more is a connection string.
  return text.split(";").filter((part) => NAME_VALUE_PAIR.test(part)).length >= 2;
}

/** True when a property name says it holds a secret, whatever it holds. */
export function isSecretPropertyName(name: string): boolean {
  const lower = name.toLowerCase();
  return SECRET_WORDS.some((word) => lower.includes(word));
}

/** True when any token is a GUID, a mailbox or a mail domain (tenant, subscription and mailbox shapes). */
export function isIdentifierShaped(text: string): boolean {
  if (GUID.test(text) || text.includes("@")) {
    return true;
  }
  return text
    .split(/\s+/)
    .map((token) => token.replace(/^[<>(),;:'"]+|[<>(),;:'"]+$/g, ""))
    .some((token) => DOMAIN.test(token));
}

/** Walks every string value and property name; secrets and identifiers are refused without being echoed. */
export function findShapeReasons(profile: JsonValue): Reason[] {
  const reasons: Reason[] = [];
  const seen = new Set<string>();
  const add = (code: "secret-value" | "identifier-shaped-value", field: string, message: string) => {
    if (!seen.has(code + field)) {
      seen.add(code + field);
      reasons.push({ code, field, message });
    }
  };

  const walk = (value: JsonValue, pointer: string) => {
    if (typeof value === "string") {
      if (isSecretShaped(value)) {
        add("secret-value", pointer, "This value looks like a secret. Keep secrets in the key vault, never in a profile.");
      }
      if (isIdentifierShaped(value)) {
        add("identifier-shaped-value", pointer, "This value looks like an identifier, a mailbox or a mail domain. Use a named reference (ref:name).");
      }
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, childPointer(pointer, index)));
    } else if (isObject(value)) {
      for (const [key, child] of Object.entries(value)) {
        if (isSecretPropertyName(key)) {
          add("secret-value", childPointer(pointer, key), "This property name says it holds a secret. Keep secrets in the key vault, never in a profile.");
        }
        walk(child, childPointer(pointer, key));
      }
    }
  };
  walk(profile, "");
  return reasons;
}

/** Lists every placeholder value, so a person sees what is still to supply (FR-005). */
export function findPlaceholders(profile: JsonValue): Placeholder[] {
  const found: Placeholder[] = [];
  const walk = (value: JsonValue, pointer: string) => {
    if (typeof value === "string") {
      if (PLACEHOLDER.test(value)) {
        found.push({ field: pointer, text: value });
      }
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, childPointer(pointer, index)));
    } else if (isObject(value)) {
      Object.entries(value).forEach(([key, child]) => walk(child, childPointer(pointer, key)));
    }
  };
  walk(profile, "");
  return found;
}
