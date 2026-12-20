// F-042 (FR-026, FR-027, A-02, A-06): the 300 reference rows of the reference database seed (SYS-025, CON-25): 60 projects and
// 240 sites, written at build time under WVR-002 and never read from anywhere. Synthetic only: every place name below is
// invented, and a site is a suburb or a named facility, never a premises (A-02).
// The mix is fixed by the row's number, so a second run gives the same rows: Retail-facing only, Sensitive and retired rows
// are spread through both tables, each well above the A-06 minimums (15, 15 and 10), and each table holds at least one of each.
import type { PackItem } from "./types";

type Table = "projects" | "sites";
type Storyline = "C" | "D";

/** The row as the target holds it (contracts/reference-database.openapi.yaml `ReferenceRow`). It has no other property. */
export interface ReferenceRow {
  rowId: string;
  table: Table;
  name: string;
  storyline: Storyline;
  scope: "network" | "retail-facing";
  sensitivity: "general" | "sensitive";
  retired: boolean;
  projectId?: string;
  locality: string;
}

export const PROJECT_COUNT = 60;
export const SITE_COUNT = 240;
const SITES_PER_PROJECT = SITE_COUNT / PROJECT_COUNT;

// Storyline C (SYN 6.3): bus depots, public charging sites, batteries, grid connections.
const CHARGING_WORK = ["Bus depot charging", "Public charging corridor", "Community battery", "Grid-scale battery", "Capacity upgrade", "Fast-charging hub"];
// Storyline D (SYN 6.4): new estates, a new substation site, urban renewal precincts.
const ESTATE_WORK = ["Estate servicing", "Precinct renewal", "Substation site", "Easement works", "Asset relocation", "All-electric estate"];
// Invented place names: none is a real suburb.
const PLACES = ["Alderby", "Brindle Flats", "Carrowmore", "Dunmere", "Eastholm", "Fenwick Rise", "Garrowby", "Harlow Cross", "Ironbridge Park", "Juniper Bend"];
const SUBURBS = [
  "Ashgrove Vale", "Barrowdale", "Calderwood", "Dovecote", "Elmsford", "Foxmoor", "Glenbrook Heath", "Hollin Rise", "Ivybridge", "Jarrah Ridge",
  "Kestrel Point", "Larkfield", "Marlow Green", "Netherby", "Oakhurst", "Pinecrest", "Quarry Hill", "Redfern Bay", "Saltmarsh", "Thornleigh",
  "Upton Mills", "Verity Creek", "Wattleby", "Yarrowood", "Aspen Hollow", "Brackenfell", "Copperfield", "Driftwood Cove", "Everton Glen", "Fairhaven",
  "Greywell", "Heronsgate", "Inglewood Park", "Jasmine Flat", "Kingsmead", "Lavender Fields", "Moorcroft", "Northcote Vale", "Orchard Rise", "Plumtree",
];
const FACILITIES = ["depot", "charging site", "battery site", "zone substation", "estate office", "community hall"];

const pad = (n: number) => String(n).padStart(3, "0");

/** True for the fixed share of rows that are Retail-facing only, Sensitive or retired. Row numbers start at 0. */
const isRetailFacing = (table: Table, n: number) => (table === "projects" ? n % 6 === 5 : n % 12 === 11);
const isSensitive = (table: Table, n: number) => (table === "projects" ? n % 5 === 4 : n % 10 === 9);
const isRetired = (table: Table, n: number) => (table === "projects" ? n % 7 === 6 : n % 15 === 14);
// Half the projects are storyline C (EV charging, batteries, connections), half storyline D (land development).
const storylineOfProject = (n: number): Storyline => (n < PROJECT_COUNT / 2 ? "C" : "D");

function projectRow(n: number): ReferenceRow {
  const storyline = storylineOfProject(n);
  const work = (storyline === "C" ? CHARGING_WORK : ESTATE_WORK)[n % 6];
  const place = PLACES[Math.floor((n % (PROJECT_COUNT / 2)) / 6) + (storyline === "C" ? 0 : 5)];
  return {
    rowId: `PRJ-${pad(n + 1)}`, table: "projects", name: `${work}, ${place}`, storyline,
    scope: isRetailFacing("projects", n) ? "retail-facing" : "network", sensitivity: isSensitive("projects", n) ? "sensitive" : "general",
    retired: isRetired("projects", n), locality: place,
  };
}

function siteRow(n: number): ReferenceRow {
  const projectNumber = Math.floor(n / SITES_PER_PROJECT);
  const suburb = SUBURBS[n % SUBURBS.length];
  return {
    rowId: `SITE-${pad(n + 1)}`, table: "sites", name: `${suburb} ${FACILITIES[Math.floor(n / SUBURBS.length)]}`, storyline: storylineOfProject(projectNumber),
    scope: isRetailFacing("sites", n) ? "retail-facing" : "network", sensitivity: isSensitive("sites", n) ? "sensitive" : "general",
    retired: isRetired("sites", n), projectId: `PRJ-${pad(projectNumber + 1)}`, locality: suburb,
  };
}

/** All 300 rows: the 60 projects, then the 240 sites. */
export function referenceRows(): ReferenceRow[] {
  return [
    ...Array.from({ length: PROJECT_COUNT }, (_, n) => projectRow(n)),
    ...Array.from({ length: SITE_COUNT }, (_, n) => siteRow(n)),
  ];
}

/** One row as a pack item. Its two forms are the row itself (SIM-DAT-10): the row has no room for the simulated marking, so the item carries it. */
export function referenceRowItem(row: ReferenceRow, dateOffsetDays: number): PackItem {
  return {
    itemId: `REF-${row.rowId}`,
    kind: "reference-row",
    scope: row.scope,
    sensitivity: row.sensitivity,
    dateOffsetDays,
    // The generator fills this in from the seed routing (rule R17).
    seedTargets: [],
    permittedViewers: ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"],
    realInterfaceForm: { ...row },
    mockSeedForm: { ...row },
    simulatedMarking: true,
    sentiment: null,
    rebasingRuleId: "rebasing-t",
    dataClass: "general",
  };
}

/** The 300 reference-row pack items, in row order. A row's date is a fixed offset before T, so a rerun is identical. */
export function referenceRowItems(): PackItem[] {
  return referenceRows().map((row, index) => referenceRowItem(row, -(30 + index)));
}
