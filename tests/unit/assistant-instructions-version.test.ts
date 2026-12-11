// F-020 T024 (TS T-VER-01; NFR-004, NFR-AI-10, NFR-AI-09): the instructions given to the agent's capture topic are in the
// repository, carry a version, and that version is sent as `instructionsVersion` in every request. The text exists in one
// place: no other file of the code holds a copy. Written before T025: it fails until the instruction file exists.
import { mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createAssistantConnector } from "../../connectors/assistant/index";
import { CAPTURE_INSTRUCTIONS_PATH, loadCaptureInstructionsVersion } from "../../connectors/assistant/mapping";
import { aiPrompts } from "../support/ai-capture-pack";
import { asSignedInUser, captureRequestOf, proposalEvent, streamOf, stubCaptureClient } from "../helpers/ai-capture-connector";

const VERSION_PATTERN = /^[0-9]+\.[0-9]+\.[0-9]+$/;
/** Where product code lives; a copy of the instructions in any of these would be a second source of truth. */
const CODE_FOLDERS = ["connectors", "services", "mocks", "apps", "packages", "scripts", "data/synthetic"];
const CODE_FILE = /\.(ts|tsx|js|mjs|cjs|json|md|txt|yaml|yml)$/;
const SKIPPED_FOLDERS = new Set(["node_modules", "dist", "build", "coverage", ".local", ".vite", "generated"]);

function codeFiles(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (SKIPPED_FOLDERS.has(name)) return [];
    return statSync(path).isDirectory() ? codeFiles(path) : CODE_FILE.test(name) ? [path] : [];
  });
}

describe("T-VER-01 the capture instruction file carries a version", () => {
  it("nfr_ai_10 the file is in connectors/assistant/instructions/ and its header holds a Version line", () => {
    expect(CAPTURE_INSTRUCTIONS_PATH).toBe("connectors/assistant/instructions/capture-proposal.md");
    const header = readFileSync(CAPTURE_INSTRUCTIONS_PATH, "utf8").split("\n").slice(0, 10).join("\n");
    expect(header).toMatch(/^Version: [0-9]+\.[0-9]+\.[0-9]+$/m);
    expect(loadCaptureInstructionsVersion()).toMatch(VERSION_PATTERN);
  });

  it("nfr_ai_10 a file with no version in its header stops the load, naming the file", () => {
    const folder = mkdtempSync(join(tmpdir(), "srih-instructions-"));
    const path = join(folder, "capture-proposal.md");
    writeFileSync(path, "# Instructions\n\nNo version here.\n");
    expect(() => loadCaptureInstructionsVersion(path)).toThrow(/capture-proposal\.md/);
    writeFileSync(path, "# Instructions\n\nVersion: not-a-version\n");
    expect(() => loadCaptureInstructionsVersion(path)).toThrow(/Version/);
  });

  it("nfr_ai_10 the instructions hold no client name, no secret and no hub data (A-06)", () => {
    const text = readFileSync(CAPTURE_INSTRUCTIONS_PATH, "utf8");
    expect(text).not.toMatch(/evoenergy|password|secret|api[_-]?key|bearer|eyJ/i);
  });
});

describe("T-VER-01 the version is sent as instructionsVersion in every request", () => {
  it("nfr_ai_10 each request the connector sends carries the file's version, and no request differs", async () => {
    const stub = stubCaptureClient(streamOf(proposalEvent({})));
    const connector = createAssistantConnector({ variables: { CON11_MODE: "simulated" }, conversationClient: stub.client });
    const prompts = aiPrompts();
    expect(prompts.length, "prompts sent").toBeGreaterThanOrEqual(3);
    for (const prompt of prompts.slice(0, 5)) {
      const result = await connector.proposeCaptureFields(captureRequestOf(prompt), asSignedInUser("0e5a1000-0000-5000-8000-ac15e6d010c5", "test-only-user-token"));
      expect(result.status, prompt.caseId).toBe("success");
    }
    const sent = stub.calls.filter((call) => call.operation === "sendEventInConversation");
    expect(sent.length).toBe(5);
    for (const call of sent) expect((call.value as { instructionsVersion?: string }).instructionsVersion).toBe(loadCaptureInstructionsVersion());
  });

  it("nfr_ai_10 the version in the sandbox prompts is the file's version", () => {
    for (const prompt of aiPrompts()) expect((prompt.request as { instructionsVersion: string }).instructionsVersion, prompt.caseId).toBe(loadCaptureInstructionsVersion());
  });
});

describe("T-VER-01 no other copy of the instructions exists in the code", () => {
  it("nfr_ai_10 no line of the instruction file's text is in any other file of the product code", () => {
    const lines = readFileSync(CAPTURE_INSTRUCTIONS_PATH, "utf8").split("\n").map((line) => line.trim()).filter((line) => line.length >= 60);
    expect(lines.length, "distinctive lines of the instructions").toBeGreaterThanOrEqual(5);
    const others = CODE_FOLDERS.flatMap(codeFiles).filter((path) => path !== CAPTURE_INSTRUCTIONS_PATH);
    expect(others.length, "files searched").toBeGreaterThan(100);
    for (const path of others) {
      const text = readFileSync(path, "utf8");
      for (const line of lines) expect(text.includes(line), `${path} holds a line of the instruction file`).toBe(false);
    }
  });
});
