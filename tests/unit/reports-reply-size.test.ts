// F-027 T059 (T-FLT-08; FR-030): a reply longer than CON10_MAX_REPLY_BYTES is refused whole, and reading stops at the
// limit, so a huge reply never fills the hub's memory. The view part (502 with the words) is in
// tests/system/reports-fault-bad-data.test.ts.
import { createServer, type Server } from "node:https";
import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { Readable } from "node:stream";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createReportsConnector } from "../../connectors/reports";
import { readReplyBody } from "../../connectors/reports/powerbi-client";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

const CHUNK = 1_000;

/** A reply of `chunks` chunks that counts how much of it was taken. */
function countedReply(chunks: number) {
  let taken = 0;
  let left = chunks;
  const source = new Readable({
    highWaterMark: 0,
    read() {
      if (left === 0) return void this.push(null);
      left -= 1;
      taken += CHUNK;
      this.push(Buffer.alloc(CHUNK, "x"));
    },
  });
  return { source, taken: () => taken };
}

describe("T-FLT-08 reading stops at the limit", () => {
  it("fr_030 accepts a body of exactly the limit", async () => {
    const { source } = countedReply(5);
    expect(await readReplyBody(source, 5 * CHUNK)).toHaveLength(5 * CHUNK);
  });

  it("fr_030 refuses one byte more, having taken no more than the limit and one chunk", async () => {
    const { source, taken } = countedReply(100);
    expect(await readReplyBody(source, 5 * CHUNK - 1)).toBeUndefined();
    expect(taken()).toBeLessThanOrEqual(5 * CHUNK - 1 + CHUNK);
    expect(source.destroyed).toBe(true);
  });
});

describe("T-FLT-08 through the connector", () => {
  // Few rows with long strings: the row limit alone would not stop it.
  const body = JSON.stringify({ results: [{ tables: [{ rows: [], note: "n".repeat(50_000) }] }] });
  let server: Server;
  let address: string;
  let certificate: string;
  beforeAll(async () => {
    const local = createLocalCertificate();
    certificate = readFileSync(local.certificatePath, "utf8");
    server = createServer({ cert: certificate, key: readFileSync(local.keyPath) }, (_request, response) => response.end(body));
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    address = `https://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => { server.close(); });

  const readWithLimit = (limit: number) => createReportsConnector({
    variables: { CON10_SIMULATED_URL: address, CON10_MAX_REPLY_BYTES: String(limit) },
    trustedCertificatePem: certificate,
  }).getViewerRows({ kind: "user", hubUserId: "user-a", token: "test-only-token", requestId: "request-1" }, "Organisations");

  it("fr_030 a body one byte over is bad_data, with no row", async () => {
    const result = await readWithLimit(Buffer.byteLength(body) - 1);
    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    expect(result).not.toHaveProperty("value");
  });

  it("fr_030 a body of exactly the limit is read and judged by the contract", async () => {
    // The long extra property is not in the contract, so only a body that was read whole can be refused for it.
    const accepted = await readWithLimit(Buffer.byteLength(body));
    expect(accepted.status === "success" || accepted.error.fieldName !== undefined).toBe(true);
  });
});
