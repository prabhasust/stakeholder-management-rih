// T021 (T-EXP-01, T-EXP-06, T-REV-03, T-FENCE-02; FR-018, FR-019, FR-020, NFR-SEC-D03): what a caller cannot make an export or a review do.
// A seal whose status was changed by hand is not a seal; the browser's own wording is never in the file; nothing is kept.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { allText } from "../helpers/ooxml-package";
import { briefingPlan, counted } from "../support/briefing-pack";
import { generate, packOf, readableRecordEntries, review, tokenOf, exportFile, type PackReply } from "../support/briefing-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const entry = () => readableRecordEntries().find((candidate) => candidate.aiOffered && candidate.export === "allowed" && candidate.filterCase === "default" && candidate.subjectKind === "person" && candidate.sections.some((section) => section.lines.length > 0))!;

describe("T-EXP-01 a seal cannot be made to say reviewed", () => {
  it("a seal whose payload says reviewed but is not signed for it is 409 seal_not_valid", async () => {
    const token = await tokenOf(system, entry().userKey);
    const made = packOf(await generate(system, token, entry()));
    const [version, encoded, signature] = made.seal.split(".");
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as { status: string };
    payload.status = "reviewed";
    const forged = [version, Buffer.from(JSON.stringify(payload)).toString("base64url"), signature].join(".");
    const reply = await exportFile(system, token, { seal: forged, format: "docx", confirmedTexts: [] });
    expect(reply.status).toBe(409);
    expect(JSON.parse(reply.text).type).toBe("urn:srih:problem:seal_not_valid");
  }, 120_000);
});

describe("T-EXP-06 the file is the caller's alone and nothing is kept", () => {
  it("sends the file once with no-store, and the reply holds no wording the request carried", async () => {
    const token = await tokenOf(system, entry().userKey);
    const made = packOf(await generate(system, token, entry()));
    const reviewed = (await review(system, token, made.seal)).body as PackReply;
    // Wording sent in the request is ignored: the file is rebuilt from the records (FR-018).
    const planted = "PLANTED-WORDING-NOT-FROM-RECORDS";
    const reply = await exportFile(system, token, { seal: reviewed.seal, format: "docx", confirmedTexts: [], from: planted });
    expect(reply.status).toBe(400);
    const good = await exportFile(system, token, { seal: reviewed.seal, format: "docx", confirmedTexts: [] });
    expect(good.status).toBe(200);
    expect(good.headers["cache-control"]).toMatch(/no-store/);
    expect(allText(good.bytes)).not.toContain(planted);
  }, 120_000);
});

describe("T-FENCE-02 and T-FENCE-03 no planted value reaches any allowed export", () => {
  it("the canary, the opinion marker and the hidden free-text value are in no Word file and no PDF the key allows", async () => {
    const { canary, opinionMarker, hiddenValue } = briefingPlan().plants;
    let swept = 0;
    for (const candidate of readableRecordEntries().filter((one) => one.export === "allowed" && one.filterCase === "default" && one.sections.some((section) => section.lines.length > 0))) {
      const token = await tokenOf(system, candidate.userKey);
      const made = packOf(await generate(system, token, candidate));
      const reviewed = await review(system, token, made.seal);
      expect(reviewed.status, `${candidate.subjectKey} ${candidate.userKey} review`).toBe(200);
      const seal = (reviewed.body as PackReply).seal;
      for (const format of ["docx", "pdf"] as const) {
        const reply = await exportFile(system, token, { seal, format, confirmedTexts: [] });
        expect(reply.status, `${candidate.subjectKey} ${candidate.userKey} ${format}`).toBe(200);
        const text = format === "docx" ? allText(reply.bytes) : reply.bytes.toString("latin1");
        for (const planted of [canary, opinionMarker, hiddenValue]) expect(text, `${candidate.subjectKey} ${candidate.userKey} ${format}`).not.toContain(planted);
        swept += 1;
      }
    }
    expect(counted("allowed exports swept", swept)).toBeGreaterThan(10);
  }, 600_000);
});

describe("T-REV-03 a review or an export stores no pack", () => {
  it("writes no briefing-pack or briefing-source row and no line wording to the access log", async () => {
    const token = await tokenOf(system, entry().userKey);
    const made = packOf(await generate(system, token, entry()));
    const before = system.records.accessLogRows().length;
    const reviewed = (await review(system, token, made.seal)).body as PackReply;
    await exportFile(system, token, { seal: reviewed.seal, format: "pdf", confirmedTexts: [] });
    const written = system.records.accessLogRows().slice(before);
    expect(written.length).toBeGreaterThanOrEqual(2);
    const everyLine = reviewed.sections.flatMap((section) => section.lines.map((line) => line.text));
    for (const row of written) for (const text of everyLine) expect(JSON.stringify(row)).not.toContain(text);
    expect(JSON.stringify(written)).not.toMatch(/srih_briefingpack|srih_briefingsource/);
  }, 120_000);
});
