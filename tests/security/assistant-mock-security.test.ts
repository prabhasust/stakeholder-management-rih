// T009 (F-019; FR-024, FR-025, FR-027, Story 4 s3, s13, s14; SIM-M365-04, SIM-MCK-02, SIM-MCK-18, SIM-CON-10,
// NFR-INT-10): the assistant mock calls nothing outside this computer and loads no model, accepts only its own run's
// mock tokens with the run credential, speaks TLS 1.2 or higher only, and is never part of a client deployment.
// Tests: T-MCK-01, T-MCK-02, T-MCK-09, T-TLS-01 (mock part).
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import net from "node:net";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createStandaloneIdentity } from "../../mocks/assistant/tokens";
import { isLoopbackHost } from "../support/block-outbound-network";
import { assistantSeedQuestions, U1, U2 } from "../helpers/assistant-key";
import { askMock, startAssistantMockAlone, type RunningAssistantMock } from "../helpers/assistant-mock-harness";
import { handshake, plainHttp } from "../helpers/tls-probe";

let running: RunningAssistantMock;
let run: { runId: string; runCredential: string };
beforeAll(async () => {
  running = await startAssistantMockAlone();
  run = running.mock.createRun();
});
afterAll(async () => { await running.close(); });

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

const importsOf = (file: string): string[] => [...readFileSync(file, "utf8").matchAll(/from\s+["']([^"']+)["']/g)].map((match) => match[1]);

describe("T-MCK-01 no outside address, no model (AST-08)", () => {
  it("asking every seed question makes no connection other than to loopback", async () => {
    const outside: string[] = [];
    const original = net.Socket.prototype.connect;
    net.Socket.prototype.connect = function watched(this: net.Socket, ...args: unknown[]): net.Socket {
      const first = Array.isArray(args[0]) ? args[0][0] : args[0];
      const host = typeof first === "object" && first !== null ? (first as { host?: string }).host : undefined;
      if (typeof first === "object" && first !== null && !("path" in first) && !isLoopbackHost(host)) outside.push(String(host));
      return (original as (...rest: unknown[]) => net.Socket).apply(this, args);
    } as typeof net.Socket.prototype.connect;
    try {
      for (const question of assistantSeedQuestions()) {
        const result = await askMock(running, question.question, { token: running.identity.issueToken(U2), runCredential: run.runCredential });
        expect(result.ask?.status, question.questionId).toBe(200);
      }
    } finally {
      net.Socket.prototype.connect = original;
    }
    expect(outside).toEqual([]);
  }, 60_000);

  it("imports only Node's own modules, the yaml reader and repository files: no model or network package", () => {
    const files = sourceFiles("mocks/assistant");
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      for (const imported of importsOf(file)) expect(imported.startsWith("node:") || imported.startsWith(".") || imported === "yaml", `${file} imports ${imported}`).toBe(true);
    }
  });
});

describe("T-MCK-02 only this run's mock token, with the run credential, is accepted", () => {
  const question = () => assistantSeedQuestions()[0].question;

  it("a valid mock token with the run credential is accepted (grant)", async () => {
    expect((await askMock(running, question(), { token: running.identity.issueToken(U1), runCredential: run.runCredential })).ask?.status).toBe(200);
  });

  it("a real-shaped Entra token gets 401", async () => {
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const realShaped = `${part({ alg: "RS256", typ: "JWT", kid: "nOo3ZDrODXEK1jKWhXslHR_KXEg" })}.${part({ aud: "https://api.powerplatform.com", oid: U1, scp: "CopilotStudio.Copilots.Invoke", exp: Math.floor(Date.now() / 1000) + 3600 })}.c2lnbmF0dXJl`;
    expect((await askMock(running, question(), { token: realShaped, runCredential: run.runCredential })).start.status).toBe(401);
  });

  it("a missing run credential, or one the mock did not issue, gets 401", async () => {
    expect((await askMock(running, question(), { token: running.identity.issueToken(U1), runCredential: undefined })).start.status).toBe(401);
    expect((await askMock(running, question(), { token: running.identity.issueToken(U1), runCredential: "MOCK-TOKEN-not-issued" })).start.status).toBe(401);
  });

  it("a mock token of another run's identity gets 401", async () => {
    const otherRun = createStandaloneIdentity();
    expect((await askMock(running, question(), { token: otherRun.issueToken(U1), runCredential: run.runCredential })).start.status).toBe(401);
  });

  it("a mock token for another audience (the hub's) gets 401", async () => {
    expect((await askMock(running, question(), { token: running.identity.issueToken(U1, { audience: "api://srih-backend" }), runCredential: run.runCredential })).start.status).toBe(401);
  });
});

describe("T-TLS-01 (mock part) TLS 1.2 or higher only", () => {
  it("completes a TLS 1.2 handshake, refuses TLS 1.1 and refuses plain http", async () => {
    const port = Number(new URL(running.url).port);
    expect(await handshake("TLSv1.2", port)).toBe(true);
    expect(await handshake("TLSv1.1", port)).toBe(false);
    expect(await plainHttp(port, "/_srih/health")).toBe("refused");
  });
});

describe("T-MCK-09 the mock stays apart from product code and is never deployed", () => {
  it.each(["connectors", "services", "packages"])("no file under %s imports from mocks/", (directory) => {
    for (const file of sourceFiles(directory)) {
      for (const imported of importsOf(file)) expect(/(^|\/)mocks\//.test(imported), `${file} imports ${imported}`).toBe(false);
    }
  });

  it("is named by no client deployment file: the client templates, the package file list or a Dockerfile", () => {
    const modules = existsSync("infra/modules") ? readdirSync("infra/modules").filter((name) => name.endsWith(".bicep") && !name.includes("mock-")).map((name) => join("infra/modules", name)) : [];
    for (const file of ["infra/main.bicep", "infra/environment.bicep", ...modules]) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/mocks\/assistant|assistant-mock|3447/);
    }
    const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as { files?: string[] };
    expect((packageJson.files ?? []).some((entry) => entry.includes("mocks"))).toBe(false);
    if (existsSync("Dockerfile")) expect(readFileSync("Dockerfile", "utf8")).not.toMatch(/COPY[^\n]*mocks/);
  });
});
