// One request's reader as a seeded user over the records mock, for tests of capture's modules below the doors. The
// connector, the mock, the seeded access settings and F-006's access log are the real ones the started system uses.
import { randomUUID } from "node:crypto";
import { seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import { createSimulatedAccessServices } from "../../scripts/simulated-access-services";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { createRegisterReader, type RegisterReader } from "../../services/bff/src/register/register-reads";
import type { RegisterStoreHarness } from "./register-store-harness";

/** A seeded engager of one team only, cleared to this level there. */
export function engagerOf(scope: "network" | "retail-facing", level: string): SeededUser {
  const found = seededUsers().find((user) => user.roles.includes("engager") && user.scopes.length === 1
    && user.scopes[0] === scope && user.clearance[scope] === level);
  if (!found) throw new Error(`No seeded ${scope} engager is cleared to ${level}.`);
  return found;
}

/** `groupIds` stands in for the user's token groups, so a test can show the same user with other access. */
export function readerAs(harness: RegisterStoreHarness, user: SeededUser, groupIds: string[] = user.groupIds): RegisterReader {
  const access = createSimulatedAccessServices("simulated", harness.running)!;
  const services = { access, settingsReader: createAccessSettingsReader(), diagnostics: createAccessDiagnostics(() => undefined) };
  const claims = { oid: user.hubUserId, groups: groupIds };
  return createRegisterReader(services, claims as never, randomUUID(), access.registerStore)!;
}
