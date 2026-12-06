// Scratch for T041: how many requests does record-doors.test.ts send before fs_acc_01, with the framework key at
// the merge point 950e095 and with the key now. Deleted after use.
import { readFileSync } from "node:fs";
import { it } from "vitest";

type Key = { pageSize: number; searchTerms: unknown[]; lists: { users: { visible: unknown[]; sortedBy: unknown[] }[] }[] };

function requestsOf(key: Key): Record<string, number> {
  let pages = 0, sorts = 0, searches = 0;
  for (const list of key.lists) for (const user of list.users) {
    pages += Math.max(1, Math.ceil(user.visible.length / key.pageSize));
    // fr_010 asks pageSize 100: one call per 100 visible records per sort.
    sorts += user.sortedBy.length * Math.max(1, Math.ceil(user.visible.length / 100));
  }
  for (const _ of key.searchTerms) searches += key.lists[0].users.length;
  return { fr_009_pages: pages, fr_010_sorts: sorts, fr_012_searches_approx: searches, total_approx: pages + sorts + searches };
}

it("counts", () => {
  const diff = readFileSync("/Users/karansai/.claude/projects/-Users-karansai-code-stakeholder-management-rih--sdd-worktrees-F-050/1adee2be-326e-42e7-8b53-03dd3242814b/tool-results/bz0su9cg2.txt", "utf8").split("\n");
  const baseLine = diff.find((line) => line.startsWith('-{"generatedFrom"'))!.slice(1);
  const nowKey = JSON.parse(readFileSync("data/synthetic/answer-key/framework-answer-key.json", "utf8")) as Key;
  console.log("COUNT base 950e095:", JSON.stringify(requestsOf(JSON.parse(baseLine))));
  console.log("COUNT now         :", JSON.stringify(requestsOf(nowKey)));
});
