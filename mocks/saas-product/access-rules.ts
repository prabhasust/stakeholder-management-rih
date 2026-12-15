// What the SaaS mock lets the hub's service identity read or offer (SM-04, SM-05; Q8). The mock's own copy of the
// rules: early warning for the connector, never proof of a real product's behaviour.

export interface AccessSettings {
  serviceIdentityScopes: readonly string[];
  ringFencedScopes: readonly string[];
}

export const DEFAULT_ACCESS_SETTINGS: AccessSettings = { serviceIdentityScopes: ["network"], ringFencedScopes: ["retail-facing"] };

export interface JudgedItem {
  scope: string;
  sensitivity: string;
  dataClass?: string;
}

/** SM-04: in the identity's scopes, not ring-fenced, not restricted, and no opinion or restricted content. */
export function mayBeRead(item: JudgedItem, settings: AccessSettings): boolean {
  return settings.serviceIdentityScopes.includes(item.scope)
    && !settings.ringFencedScopes.includes(item.scope)
    && item.sensitivity !== "restricted"
    && item.dataClass !== "restricted"
    && item.dataClass !== "opinion";
}

/** SM-05: items whose title the mock refuses to be offered. */
export function isProtected(item: JudgedItem & { isFilterPlant: boolean }, settings: AccessSettings): boolean {
  return item.isFilterPlant || settings.ringFencedScopes.includes(item.scope);
}
