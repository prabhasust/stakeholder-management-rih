// The evidence check of theme version 3 (F-052 T030; FR-025, NFR-SEC-D07): screenshots are shared outside the team, so
// every person and organisation they show must come from the synthetic pack's invented cast. It reads the names the
// screenshot harness wrote beside each picture, and the names drawn in the design target, and counts each screen's
// pictures. `npm run evidence:names` prints each problem and exits 1 when there is one.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SEEDS = "data/synthetic/seeds";
const FEATURE = "specs/052-theme-version-3-light";

/** Light, dark and contrast at two widths; the More panel exists on a phone only. */
const picturesRequired = (screen: string) => (screen === "shell-more-panel" ? 3 : 6);

/** Every person and organisation name any seed holds. The seeded hub users are derived from these seeds. */
export function readCast(folder: string = SEEDS): ReadonlySet<string> {
  const cast = new Set<string>();
  const walk = (value: unknown): void => {
    if (value === null || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    for (const key of ["displayName", "fullname"]) if (typeof record[key] === "string") cast.add(record[key]);
    if (typeof record.firstname === "string" && typeof record.lastname === "string") cast.add(`${record.firstname} ${record.lastname}`);
    if (record["@srih.entitySet"] === "accounts" && typeof record.name === "string") cast.add(record.name);
    Object.values(record).forEach(walk);
  };
  for (const file of readdirSync(folder).filter((name) => name.endsWith(".json"))) walk(JSON.parse(readFileSync(join(folder, file), "utf8")));
  return cast;
}

const notInCast = (where: string, name: string) => `${where}: "${name}" is not in the cast`;

/** Problems with the pictures of the screens named: too few, or a name beside one that the cast does not hold. */
export function pictureProblems(folder: string, screens: readonly string[], cast: ReadonlySet<string>): string[] {
  const files = existsSync(folder) ? readdirSync(folder) : [];
  return screens.flatMap((screen) => {
    // "<screen>-<set>-<width>.png": the two trailing parts keep one screen's id from matching a longer one.
    const pictures = files.filter((file) => file.endsWith(".png") && file.slice(0, -4).split("-").slice(0, -2).join("-") === screen).sort();
    const required = picturesRequired(screen);
    const tooFew = pictures.length < required ? [`${screen}: ${pictures.length} pictures, ${required} required`] : [];
    const unknown = pictures.flatMap((picture) => {
      const base = picture.slice(0, -4);
      if (!files.includes(`${base}.names.json`)) return [`${base}: no list of names beside the picture`];
      const names = JSON.parse(readFileSync(join(folder, `${base}.names.json`), "utf8")) as string[];
      return names.filter((name) => !cast.has(name)).map((name) => notInCast(base, name));
    });
    return [...tooFew, ...unknown];
  });
}

/** Where the target draws a person's name. */
const TARGET_NAMES: ReadonlyArray<readonly [string, RegExp]> = [
  ["namecell", /class="namecell"><span class="av">[^<]*<\/span>([^<]+)</g],
  ["panel-name", /class="panel-name"[^>]*>([^<]+)</g],
  ["rec-name", /class="rec-name"[^>]*>([^<]+)</g],
  ["the signed-in user", /class="user">.*?<b>([^<]+)<\/b>/g],
  ["a dialog", /role="dialog" aria-label="([^"]+)"/g],
];

/** Problems with the names in the design target. A part that stops matching is a problem too, never a silent pass. */
export function targetProblems(html: string, cast: ReadonlySet<string>): string[] {
  const named = TARGET_NAMES.flatMap(([part, pattern]) => {
    const found = [...html.matchAll(pattern)].map((match) => match[1].trim());
    if (found.length === 0) return [`target.html: no name found for ${part}`];
    return found.filter((name) => !cast.has(name)).map((name) => notInCast("target.html", name));
  });
  const firstNames = new Set([...cast].map((name) => name.split(" ")[0]));
  const greeted = [...html.matchAll(/Good (?:morning|afternoon|evening), ([^<]+)</g)]
    .map((match) => match[1].trim())
    .filter((name) => !firstNames.has(name))
    .map((name) => notInCast("target.html", name));
  return [...new Set([...named, ...greeted])];
}

/** Checks the "after" pictures of every screen of the list, and the target. Returns the exit code. */
async function run(): Promise<number> {
  // Loaded only here: the list pulls in the browser test tools, which the unit test has no need of.
  const { DESIGN_SCREENS } = await import("../tests/e2e/design-screens.js");
  const cast = readCast();
  const problems = [
    ...targetProblems(readFileSync(`${FEATURE}/design/target.html`, "utf8"), cast),
    ...pictureProblems(`${FEATURE}/evidence/after`, DESIGN_SCREENS.map((screen) => screen.id), cast),
  ];
  for (const problem of problems) process.stdout.write(`evidence-names: ${problem}\n`);
  process.stdout.write(`evidence-names: ${DESIGN_SCREENS.length} screens, ${problems.length} problems\n`);
  return problems.length > 0 ? 1 : 0;
}

if (process.argv[1]?.endsWith("check-evidence-names.ts")) void run().then((code) => process.exit(code));
