// The two reference database calls over HTTPS (contracts/reference-database.openapi.yaml; FR-019, FR-020). This file only sends and
// reads. It holds no mode check and imports no settings (CF-19): it sends the extra headers it is given and the factory in
// index.ts decides what they are. It never logs a token or a reply. The only verbs it can send are GET and POST (T-DB-06).
import { createHttpsSender, type HttpsSender, type HttpsSenderOptions } from "../shared/https-send";
import type { WiderAttempt, WiderResponse } from "../shared/wider-backend";
import type { NamedQueryName } from "./named-queries";
import type { ReferenceTable } from "./port";

/** What the connector needs of a client; a test gives a stand-in. */
export interface DatabaseClient {
  /** `GET /db/reference/{table}?after=`. */
  readReferencePage(attempt: WiderAttempt, table: ReferenceTable, after?: string, timeoutMilliseconds?: number): Promise<WiderResponse>;
  /** `POST /db/queries/{name}`; `body` is the wire body (`wireBodyOf`). */
  runNamedQuery(attempt: WiderAttempt, name: NamedQueryName, body: Record<string, unknown>, timeoutMilliseconds?: number): Promise<WiderResponse>;
}

export interface DatabaseClientOptions extends HttpsSenderOptions {
  /** Headers sent on every call, exactly as given. */
  extraHeaders: Readonly<Record<string, string>>;
}

export function createDatabaseClient(options: DatabaseClientOptions, sender: HttpsSender = createHttpsSender(options)): DatabaseClient {
  /** The fixed headers come last, so an extra header can never replace the token or the request id. */
  const headersFor = (attempt: WiderAttempt): Record<string, string> => ({
    ...options.extraHeaders, accept: "application/json", authorization: `Bearer ${attempt.userToken}`, "x-ms-client-request-id": attempt.requestIdentifier,
  });
  return {
    readReferencePage(attempt, table, after, timeoutMilliseconds) {
      const query = after === undefined ? "" : `?after=${encodeURIComponent(after)}`;
      return sender.send("GET", `/db/reference/${encodeURIComponent(table)}${query}`, headersFor(attempt), undefined, timeoutMilliseconds);
    },
    runNamedQuery(attempt, name, body, timeoutMilliseconds) {
      const payload = Buffer.from(JSON.stringify(body), "utf8");
      return sender.send("POST", `/db/queries/${encodeURIComponent(name)}`, { ...headersFor(attempt), "content-type": "application/json", "content-length": String(payload.length) }, payload, timeoutMilliseconds);
    },
  };
}
