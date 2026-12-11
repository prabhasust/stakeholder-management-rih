// The dashboards as one of the probe's doors (F-027 T077): the four ways report data is handed out are tried as every
// Retail-facing user of the plan, and the seven-door run's `reports` rows say what came back. The words of the Network
// records come from the plan, because only test code may read the seeds (F-013 FR-042). Early warning only (NFR-INT-11).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import { inflateRawSync } from "node:zlib";
import {
  probeReportDoors, REPORTS_DOOR_ID, type DoorRegistration, type DoorReply, type ReportDoorReply, type ReportDoorSender,
} from "./door-registry";

/** Written by the test harness (`writeReportsDoorPlan`, mode 0600): it holds each Retail-facing user's token. */
export interface ReportsDoorPlan {
  backendUrl: string;
  certificatePath: string;
  users: Array<{ user: string; token: string }>;
  /** Ids, names and titles of records those users may not see. */
  phrases: string[];
}

const LOOPBACK_HOSTS = ["127.0.0.1", "[::1]"];
const CALL_TIMEOUT_MILLISECONDS = 30_000;
const DEFLATED = 8;

/** The text of every XML part of an export file, read from the zip's central directory, with the tags taken out. */
function wordsInside(file: Buffer): string {
  const end = file.length - 22; // The hub's files carry no zip comment, so the directory's end record is the last 22 bytes.
  let at = file.readUInt32LE(end + 16);
  const words: string[] = [];
  for (let index = 0; index < file.readUInt16LE(end + 10); index += 1) {
    const method = file.readUInt16LE(at + 10);
    const packed = file.readUInt32LE(at + 20);
    const nameLength = file.readUInt16LE(at + 28);
    const name = file.toString("utf8", at + 46, at + 46 + nameLength);
    const local = file.readUInt32LE(at + 42);
    const start = local + 30 + file.readUInt16LE(local + 26) + file.readUInt16LE(local + 28);
    const raw = file.subarray(start, start + packed);
    if (name.endsWith(".xml")) words.push((method === DEFLATED ? inflateRawSync(raw) : raw).toString("utf8"));
    at += 46 + nameLength + file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32);
  }
  return words.join("\n").replace(/<[^>]*>/g, "\n")
    .replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", "\"").replaceAll("&apos;", "'").replaceAll("&amp;", "&");
}

/** One HTTPS call as a user. Every POST has its own `Idempotency-Key`, so no reply is a repeat of an earlier one. */
function reportsSender(backendUrl: string, certificate: Buffer): ReportDoorSender {
  return (method, path, token, body) => new Promise<ReportDoorReply>((resolve, reject) => {
    const text = body === undefined ? undefined : JSON.stringify(body);
    const headers: Record<string, string> = { authorization: `Bearer ${token}`, "x-request-id": randomUUID() };
    if (text !== undefined) Object.assign(headers, { "content-type": "application/json", "idempotency-key": randomUUID() });
    const sent = httpsRequest(`${backendUrl}${path}`, {
      method, headers, ca: certificate, signal: AbortSignal.timeout(CALL_TIMEOUT_MILLISECONDS),
    }, (reply) => {
      const chunks: Buffer[] = [];
      reply.on("data", (chunk: Buffer) => chunks.push(chunk));
      reply.on("end", () => {
        const bytes = Buffer.concat(chunks);
        const isFile = bytes.subarray(0, 2).toString() === "PK";
        resolve({ status: reply.statusCode ?? 0, text: isFile ? wordsInside(bytes) : bytes.toString("utf8") });
      });
    });
    sent.once("error", reject);
    sent.end(text);
  });
}

/** The door's one answer: refused only when every attempt was refused, reached when any attempt gave something away. */
async function tryEveryWay(plan: ReportsDoorPlan, certificate: Buffer): Promise<DoorReply> {
  const tokens = new Map(plan.users.map((entry) => [entry.user, entry.token]));
  const report = await probeReportDoors({
    send: reportsSender(plan.backendUrl, certificate),
    users: [...tokens.keys()],
    tokenFor: async (user) => tokens.get(user) ?? "",
    phrases: plan.phrases,
  });
  if (report.result === "pass") return { status: 403, body: undefined };
  if (report.attempts.some((attempt) => attempt.result === "reached")) return { status: 200, body: { reached: true } };
  return { status: 0, body: undefined };
}

/**
 * The door of the plan's system, to register in the run's door registry. The ways are tried here, before the run: there
 * are far more calls than the run's wait for one door allows. A plan that cannot be read, names another computer or
 * lists no user or phrase, or a backend that does not answer, leaves the door with no address: "not tested".
 */
export async function reportsDoorFromPlan(planPath: string): Promise<DoorRegistration> {
  try {
    const plan = JSON.parse(readFileSync(planPath, "utf8")) as ReportsDoorPlan;
    const onThisComputer = LOOPBACK_HOSTS.includes(new URL(plan.backendUrl).hostname);
    if (!onThisComputer || plan.users.length === 0 || plan.phrases.length === 0) return { door: REPORTS_DOOR_ID, address: null };
    const answer = await tryEveryWay(plan, readFileSync(plan.certificatePath));
    return { door: REPORTS_DOOR_ID, address: plan.backendUrl, adapter: async () => answer };
  } catch {
    return { door: REPORTS_DOOR_ID, address: null };
  }
}
