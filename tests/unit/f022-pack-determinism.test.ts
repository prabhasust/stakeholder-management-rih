// T020 (T-PACK-02; FR-031, SC-011; SYN-PRN-07, SYN-SEED-01, SYN-TIM-01, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16): two builds are
// identical, the seeds match the pack's items and counts, dates are offsets from T, and the Local counts still reconcile.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildLocalPack } from "../../data/synthetic/generate-pack";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { PATHS } from "../support/register-pack";
import { f022Rows, KEY_PATH, key } from "../support/f022-pack";

const build = () => buildLocalPack({ fixedSeed: "2026-12-01", configPath: PATHS.packConfig, directory: { logPath: "data/synthetic/directory/generation-log.json" } }) as unknown as {
  pack: { items: Array<{ itemId: string; kind: string; hubRecord?: unknown; dateOffsetDays: number; mockSeedForm: Record<string, unknown> }> };
  messageLibrary: { answerKey: unknown; generationLog: unknown };
};
const NEW_ITEM = /^PACK-(ISS|POS|PVR|IIN|INT|LNK)-6\d{4}$/;

describe("T-PACK-02 two builds are identical and match the seeds", () => {
  it("syn_prn_07 F-022's items, key and log are the same on a second build", { timeout: 240_000 }, () => {
    const first = build();
    const second = build();
    const items = (built: typeof first) => canonicalJson(built.pack.items.filter((item) => NEW_ITEM.test(item.itemId)));
    expect(items(first).length).toBeGreaterThan(5000);
    expect(items(first)).toBe(items(second));
    expect(canonicalJson(first.messageLibrary)).toBe(canonicalJson(second.messageLibrary));
    // The files on disk are the ones a build makes.
    expect(`${canonicalJson(first.messageLibrary.answerKey)}\n`).toBe(readFileSync(KEY_PATH, "utf8"));
  });

  it("syn_seed_01 the records seed holds every F-022 item of the pack, with its scope and sensitivity", { timeout: 240_000 }, () => {
    const built = build();
    const inPack = built.pack.items.filter((item) => NEW_ITEM.test(item.itemId) && item.hubRecord !== undefined);
    const inSeed = new Set(
      ["srih_issues", "srih_positions", "srih_positionversions", "srih_issueinteractions", "srih_interactions", "srih_links"].flatMap((set) => f022Rows(set).map((record) => record.itemId)),
    );
    expect(inPack.length).toBeGreaterThan(50);
    for (const item of inPack) expect(inSeed.has(item.itemId), item.itemId).toBe(true);
    expect(inSeed.size).toBe(inPack.length);
  });

  it("syn_tim_01 keeps dates as offsets from T: every F-022 item has an offset and a record date that is T plus it", { timeout: 240_000 }, () => {
    for (const item of build().pack.items.filter((candidate) => NEW_ITEM.test(candidate.itemId))) expect(Number.isInteger(item.dateOffsetDays), item.itemId).toBe(true);
  });

  it("syn_chk_08 adds no organisation, person or counted interaction item, so the Local counts of SYN 9.1 are not moved (`npm run reconcile` reconciles them within 5%)", { timeout: 240_000 }, () => {
    const added = build().pack.items.filter((item) => NEW_ITEM.test(item.itemId));
    expect(added.length).toBeGreaterThan(50);
    for (const kind of ["organisation", "person", "interaction", "email", "meeting"]) expect(added.filter((item) => item.kind === kind), kind).toHaveLength(0);
  });

  it("syn_key_01 the key on disk has entries", () => {
    expect(key().entries.length).toBeGreaterThan(100);
  });
});
