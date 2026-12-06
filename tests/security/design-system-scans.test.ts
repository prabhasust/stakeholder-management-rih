// T004 (F-050 TS-12 answer-key part, TS-22 scan part, TS-08 no-image part; threat-model T-08, T-10, T-16; FR-012,
// FR-014, FR-051, NFR-003, NFR-SEC-D07, NFR-SEC-D08): guard scans over the source. A scan that passes from the start
// would never be seen to fail, so each one is also run on a bad file planted in a temporary folder and must find it.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const BEFORE_F050 = "50ae1a1";

/** Every file under `directory` (skipping node_modules and build output) whose name matches `pattern`. */
function filesUnder(directory: string, pattern: RegExp): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (["node_modules", "dist", "test-results"].includes(name)) return [];
    return statSync(path).isDirectory() ? filesUnder(path, pattern) : pattern.test(name) ? [path] : [];
  });
}

/** The files of `directory` that hold text matching `forbidden`, each with the line number of the first match. */
function findings(directory: string, filePattern: RegExp, forbidden: RegExp, skip: RegExp = /$^/): string[] {
  return filesUnder(directory, filePattern)
    .filter((path) => !skip.test(path))
    .flatMap((path) => {
      const lines = readFileSync(path, "utf8").split("\n");
      const at = lines.findIndex((line) => forbidden.test(line));
      return at === -1 ? [] : [`${path}:${at + 1}`];
    });
}

/** Plants one bad file in a fresh temporary folder and returns the folder. */
function plant(fileName: string, text: string): string {
  const folder = mkdtempSync(join(tmpdir(), "f050-scan-"));
  mkdirSync(join(folder, "src"));
  writeFileSync(join(folder, "src", fileName), text);
  return folder;
}

describe("T-08: no way to put markup into the page", () => {
  const MARKUP = /dangerouslySetInnerHTML|\.innerHTML\s*=/;

  it("finds no dangerouslySetInnerHTML and no innerHTML assignment under apps/web/src", () => {
    expect(findings("apps/web/src", /\.(ts|tsx)$/, MARKUP)).toEqual([]);
  });

  it("the scan finds a planted bad file", () => {
    const folder = plant("Bad.tsx", "export const Bad = () => <div dangerouslySetInnerHTML={{ __html: x }} />;\n");
    expect(findings(folder, /\.(ts|tsx)$/, MARKUP)).toHaveLength(1);
  });
});

describe("ADR-F050-04: no new package", () => {
  type Dependencies = Record<string, string>;
  const listsOf = (text: string) => {
    const parsed = JSON.parse(text) as { dependencies?: Dependencies; devDependencies?: Dependencies };
    return { dependencies: parsed.dependencies ?? {}, devDependencies: parsed.devDependencies ?? {} };
  };

  it("the dependency lists equal the lists before F-050 (a changed scripts block is allowed)", () => {
    const before = listsOf(execFileSync("git", ["show", `${BEFORE_F050}:package.json`], { encoding: "utf8" }));
    expect(listsOf(readFileSync("package.json", "utf8"))).toEqual(before);
  });

  it("the comparison sees an added package", () => {
    const before = listsOf(execFileSync("git", ["show", `${BEFORE_F050}:package.json`], { encoding: "utf8" }));
    const changed = listsOf(JSON.stringify({ dependencies: { ...before.dependencies, "left-pad": "1.3.0" }, devDependencies: before.devDependencies }));
    expect(changed).not.toEqual(before);
  });
});

describe("T-10, FR-051: the answer key is read only by tests", () => {
  const KEY = /design-system-answer-key/;
  const PRODUCT_FOLDERS = ["services", "apps", "mocks", "connectors"];

  it("no module under services/, apps/, mocks/ or connectors/ names the design-system answer key", () => {
    const found = PRODUCT_FOLDERS.flatMap((folder) => findings(folder, /\.(ts|tsx|js|mjs|json)$/, KEY, /\.test\.(ts|tsx)$/));
    expect(found).toEqual([]);
  });

  it("the scan finds a planted import", () => {
    const folder = plant("leak.ts", 'import key from "../../data/synthetic/answer-key/design-system-answer-key.json";\n');
    expect(findings(folder, /\.ts$/, KEY)).toHaveLength(1);
  });

  it("the built web output and the records mock seed hold no value that only the answer key holds", () => {
    const keyPath = "data/synthetic/answer-key/design-system-answer-key.json";
    if (!existsSync(keyPath)) return; // The key is written by T012; until then there is nothing to leak.
    const key = JSON.parse(readFileSync(keyPath, "utf8")) as { entries?: Array<{ expected?: Record<string, unknown> }> };
    const values = new Set(JSON.stringify(key.entries ?? []).match(/"[^"]{12,}"/g) ?? []);
    const seed = readFileSync("data/synthetic/seeds/sys-006.json", "utf8");
    const dist = filesUnder("apps/web/dist", /\.(js|css|html)$/).map((path) => readFileSync(path, "utf8"));
    const seedText = new Set(seed.match(/"[^"]{12,}"/g) ?? []);
    const onlyInKey = [...values].filter((value) => !seedText.has(value));
    const leaked = onlyInKey.filter((value) => dist.some((text) => text.includes(value)) || seed.includes(value));
    expect(leaked).toEqual([]);
  });
});

describe("T-16, FR-014, TS-08: initials only, never a photograph", () => {
  const IMAGE = /<img\b|\bsrc\s*=|\bsrc\??:/;
  const avatarFiles = () => filesUnder("apps/web/src", /^(Avatar|initials)\b.*\.(ts|tsx)$/).filter((path) => !/\.test\./.test(path));

  it("no avatar source file has an <img> element or a src attribute", () => {
    expect(avatarFiles().filter((path) => IMAGE.test(readFileSync(path, "utf8")))).toEqual([]);
  });

  it("the scan finds a planted <img> in an avatar file", () => {
    const folder = plant("Avatar.tsx", 'export const Avatar = () => <img src="photo.png" alt="" />;\n');
    expect(findings(folder, /^Avatar\.tsx$/, IMAGE)).toHaveLength(1);
  });
});

describe("NFR-003, FR-012: no font file and no font service", () => {
  const FONT = /@font-face|fonts\.googleapis|fonts\.gstatic|\.woff2?\b|\.ttf\b|\.otf\b/;

  it("no source file asks for a font file or a font service", () => {
    expect(findings("apps/web", /\.(ts|tsx|css|html)$/, FONT)).toEqual([]);
    expect(findings("packages/design-tokens", /\.(ts|css)$/, FONT)).toEqual([]);
  });

  it("the scan finds a planted font request", () => {
    const folder = plant("bad.css", "@font-face { font-family: X; src: url(x.woff2); }\n");
    expect(findings(folder, /\.css$/, FONT)).toHaveLength(1);
  });
});
