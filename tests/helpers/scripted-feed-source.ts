// A throwaway loopback source that serves the two paged reads of the feeds contract from a list a test controls
// (F-037 tests of the read position, FR-013, ADR-F037-03). The feeds mock cannot be given items at one instant or a
// page size of its own choosing, and a seed is never edited for a test, so this stands in for "a real source".
// It follows the contract's paging: inclusive time, oldest first, at most `limit` items, `hasMore`.
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { DirectoryChange } from "../../connectors/public-sources/port";

export const SCRIPTED_ORGANISATION = "City and Environment Directorate";

export interface ScriptedFeedOptions {
  /** The most items one reply holds, whatever `limit` asks for (default: the connector's 200). */
  pageSize?: number;
}

export interface ScriptedFeedSource {
  /** Scheme, host and port, with no path. */
  address: string;
  /** Directory elements as the source holds them. A test may put an element that breaks the contract in this list. */
  directory: unknown[];
  policy: unknown[];
  /** How many requests have arrived. */
  requestCount(): number;
  close(): Promise<void>;
}

/** A directory change that fits the contract, with the fields a test cares about overridden. */
export function sampleDirectoryChange(itemId: string, changedAt: string, overrides: Partial<DirectoryChange> = {}): DirectoryChange {
  return {
    itemId,
    personName: "Test Person",
    workEmail: "test.person@gov-sim.example",
    organisationName: SCRIPTED_ORGANISATION,
    branch: "Planning Coordination Branch",
    positionTitle: "Policy Officer",
    acting: false,
    changeKind: "move",
    changedAt,
    ...overrides,
  };
}

const timeOf = (element: unknown, field: string): number => Date.parse(String((element as Record<string, unknown>)[field]));
const idOf = (element: unknown): string => String((element as Record<string, unknown>).itemId);

/** The page a source gives: elements at or after `since`, oldest first, then by id, cut at the page size. */
function pageOf(elements: unknown[], timeField: string, since: number, pageSize: number): { items: unknown[]; hasMore: boolean } {
  const due = elements
    .filter((element) => timeOf(element, timeField) >= since)
    .sort((a, b) => timeOf(a, timeField) - timeOf(b, timeField) || idOf(a).localeCompare(idOf(b)));
  return { items: due.slice(0, pageSize), hasMore: due.length > pageSize };
}

export async function startScriptedFeedSource(options: ScriptedFeedOptions = {}): Promise<ScriptedFeedSource> {
  let requests = 0;
  const source: ScriptedFeedSource = {
    address: "", directory: [], policy: [],
    requestCount: () => requests,
    close: () => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }),
  };
  const server: Server = createServer((request, response) => {
    requests += 1;
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    const limit = Number(url.searchParams.get("limit") ?? 200);
    const pageSize = Math.min(limit, options.pageSize ?? 200);
    let page: { items: unknown[]; hasMore: boolean } = { items: [], hasMore: false };
    if (url.pathname === "/directory/people") {
      const organisation = url.searchParams.get("org");
      const inOrganisation = source.directory.filter((element) => (element as { organisationName?: string }).organisationName === organisation);
      page = pageOf(inOrganisation, "changedAt", Date.parse(url.searchParams.get("changedSince") ?? ""), pageSize);
    } else if (url.pathname === "/policy/items") {
      page = pageOf(source.policy, "publishedAt", Date.parse(url.searchParams.get("since") ?? ""), pageSize);
    }
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify(page));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  source.address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return source;
}
