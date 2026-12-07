// Test support for F-014's internal-people sync (T030; TS-31 to TS-33): the internal people the records store holds, read
// as the seeded S&E lead (who may read every scope and level; the store refuses the service identity any record read,
// constitution P6), and the hub user accounts the sync should write, taken from the identity seed and the answer key.
import { request } from "node:https";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import type { StartedSystem } from "../helpers/started-system";
import { identitySeed, PATHS, readJsonIfThere } from "./register-pack";

export interface StoredInternalPerson {
  id: string;
  hubUser: string;
  row: Record<string, unknown>;
}

const COLUMNS = [
  "contactid", "firstname", "lastname", "jobtitle", "emailaddress1", "telephone1", "srih_branch", "srih_persontype", "srih_source",
  "srih_verified", "srih_scope", "srih_sensitivity", "_srih_hubuser_value", "_srih_responsibleperson_value",
].join(",");

function get(system: StartedSystem, url: string): Promise<{ value: Array<Record<string, unknown>>; "@odata.nextLink"?: string }> {
  const leadToken = system.recordsMock.run.tokens[resolveSeededUserId("SEED-USER-004")!];
  return new Promise((resolve, reject) => {
    const call = request(url, { ca: system.recordsMock.certificatePem, headers: { authorization: `Bearer ${leadToken}`, accept: "application/json" } }, (reply) => {
      let body = "";
      reply.on("data", (chunk) => { body += chunk; });
      reply.on("end", () => (reply.statusCode === 200 ? resolve(JSON.parse(body)) : reject(new Error(`records mock replied ${reply.statusCode}`))));
    });
    call.on("error", reject);
    call.end();
  });
}

/** Every internal person the store holds now. */
export async function internalPeopleInStore(system: StartedSystem): Promise<StoredInternalPerson[]> {
  const found: StoredInternalPerson[] = [];
  let next: string | undefined = `${system.recordsMock.baseUrl}/api/data/v9.2/contacts?$select=${COLUMNS}`;
  while (next) {
    const page = await get(system, next);
    for (const row of page.value) {
      if (row.srih_persontype === "internal") found.push({ id: String(row.contactid), hubUser: String(row._srih_hubuser_value), row });
    }
    next = page["@odata.nextLink"];
  }
  return found;
}

/** The identity seed's accounts of one kind: id and directory fields. */
export interface SeedAccount { id: string; givenName: string; surname: string; jobTitle: string; mail: string; department?: string; businessPhones?: string[] }
export const accountsOfKind = (kind: string): SeedAccount[] => identitySeed().records
  .filter((record) => record.itemKind === "user" && record.accountKind === kind)
  .map((record) => record.mockSeedForm as unknown as SeedAccount);

/** One internal-person entry of the register answer key, with the seeded user it is asked of. */
export interface KeyInternalPerson {
  seededUser: string;
  caseId: string;
  internalPerson: {
    hubUser: string; scope: string; sensitivity: string; responsiblePerson: string; owners: number;
    fields: { givenName: string; familyName: string; positionTitle: string; workEmail: string; branch?: string };
    foundBySeededUser: boolean; changeOutcome: string; archiveOutcome: string; afterDirectoryChange?: { positionTitle: string };
  };
}
export const keyInternalPeople = (): KeyInternalPerson[] => (readJsonIfThere<{ entries: KeyInternalPerson[] }>(PATHS.registerKey)?.entries ?? [])
  .filter((entry) => entry.internalPerson !== undefined);
