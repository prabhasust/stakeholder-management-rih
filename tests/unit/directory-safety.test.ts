// T107 (FR-032, NFR-003, NFR-SEC-D07, SIM-DAT-01 to SIM-DAT-03, SIM-DAT-09, SIM-PRN-01, SYN-SAF-01, SYN-SAF-02, SYN-SAF-09,
// SYN-SAF-10; threat T-26, PV-05): the directory records are invented, simulated and not real.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { builtDirectoryPack, identitySeedOf } from "../helpers/directory-build";

const seed = () => identitySeedOf(builtDirectoryPack());
const seedText = () => JSON.stringify(seed());
const addressesIn = (text: string) => [...text.matchAll(/[A-Za-z0-9._-]+@[A-Za-z0-9.-]+/g)].map((match) => match[0]);

describe("directory safety", () => {
  it("uses only the two simulation domains in every address", () => {
    const addresses = addressesIn(seedText());
    expect(addresses.length).toBeGreaterThanOrEqual(140);
    for (const address of addresses) expect(address, address).toMatch(/@(evo-sim|gov-sim)\.example$/);
  });

  it("holds no government, financial or health identifier shape", () => {
    expect(validatePackSafety({ items: builtDirectoryPack().pack.items.filter((item) => item.kind === "directory"), texts: [seedText()] })).toEqual({ isSafe: true, reasons: [] });
    // Nine-digit tax-file and eleven-digit business-number shapes, and a card number, are not in the seed.
    expect(seedText()).not.toMatch(/(?<![0-9a-f-])\d{9}(?![0-9a-f-])|(?<![0-9a-f-])\d{11}(?![0-9a-f-])|\b\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{4}\b/);
  });

  it("marks every record and the seed as simulated", () => {
    expect(seed().marker).toBe("SIMULATED DATA");
    for (const record of seed().records) expect(record.simulatedMarking, record.itemId).toBe(true);
    for (const item of builtDirectoryPack().pack.items.filter((candidate) => candidate.kind === "directory")) expect(item.simulatedMarking).toBe(true);
  });

  it("holds no tenant identifier other than the two simulated ones", () => {
    const tenantIds = (seed().tenants ?? []).map((tenant) => tenant.tenantId);
    expect(tenantIds).toEqual(["0e5a1000-0000-5000-8000-000000000001", "0e5a1000-0000-5000-8000-000000000002"]);
    // Every identifier in the seed has the simulated shape: version 5, variant 8 to b, and the fixed simulation prefix.
    for (const id of seedText().match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g) ?? []) expect(id, id).toMatch(/^0e5a1000-0000-5000-8000-[0-9a-f]{12}$/);
  });

  it("records the name screening status as not_screened", () => {
    expect(seed().nameScreening).toEqual({ status: "not_screened", listKind: null, checkedOn: null });
  });

  it("takes every name from the invented name list", () => {
    const list = JSON.parse(readFileSync("data/synthetic/config/invented-names.json", "utf8")) as { givenNames: string[]; familyNames: string[] };
    const users = builtDirectoryPack().pack.items.filter((item) => item.directory?.itemKind === "user").map((item) => item.realInterfaceForm as { givenName: string; surname: string });
    for (const user of users) {
      expect(list.givenNames).toContain(user.givenName);
      expect(list.familyNames).toContain(user.surname);
    }
  });
});
