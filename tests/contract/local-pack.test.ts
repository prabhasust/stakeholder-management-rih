// Contract tests of the Local pack and plants listing for FR-002 and FR-007 (TS-21).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkStructure } from "../../data/synthetic/check-structure";
import { builtLocalPack } from "../helpers/built-local-pack";

const readSchema = (name: string) => JSON.parse(readFileSync(`specs/048-local-data-pack-at/contracts/${name}`, "utf8")) as Record<string, unknown>;
const packSchema = readSchema("local-pack.schema.json");
const plantsSchema = readSchema("plants.schema.json");
const { pack, plants } = builtLocalPack();

// The pack and listing as a reader of the written files sees them.
const written = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe("FR-007 the Local pack contract", () => {
  it("passes contracts/local-pack.schema.json", () => {
    expect(checkStructure(packSchema, written(pack))).toEqual([]);
  });

  it("carries the Local pack identity and version", () => {
    // The version is the one in the pack configuration: F-005 adds hub records on top of 2.0.0 and makes it 2.1.0.
    const { packVersion } = JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { packVersion: string };
    expect(pack).toMatchObject({ packId: "srih-local-pack", packKind: "local", packVersion });
  });

  it("is a 2.x version, so the contract's 2.0.0 fields are all still carried", () => {
    expect(pack.packVersion).toMatch(/^2\.[0-9]+\.[0-9]+$/);
  });

  it("refuses a copy with one undeclared property", () => {
    const copy = written(pack) as unknown as { items: Array<Record<string, unknown>> };
    copy.items[0].surprise = true;
    expect(checkStructure(packSchema, copy).some((error) => error.includes("surprise"))).toBe(true);
  });
});

describe("FR-002 the plants listing contract", () => {
  it("passes contracts/plants.schema.json", () => {
    expect(checkStructure(plantsSchema, written(plants))).toEqual([]);
  });

  it("refuses a copy with one undeclared property", () => {
    const copy = written(plants) as unknown as { canaries: Array<Record<string, unknown>> };
    copy.canaries[0].surprise = true;
    expect(checkStructure(plantsSchema, copy).some((error) => error.includes("surprise"))).toBe(true);
  });
});
