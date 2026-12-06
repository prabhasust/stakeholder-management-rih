// F-017 T028: a stand-in for F-018's notification receiving route (DEC-F017-04), for tests only. It is built only from
// the calendar connector's `answerAddressCheck` and `takeNotification`: it echoes the address check through the one,
// and hands each notification body, with the test's lookup, to the other. It never reads the Graph body itself.
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import type { CalendarPort, NotificationOutcome, SubscriptionLookup } from "../../connectors/outlook-calendar/port";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

export interface NotificationReceiver {
  /** The receiving address to give the calendar connector (`notificationAddress`). */
  url: string;
  /** What `takeNotification` returned for each body that reached the receiver, in order. */
  outcomes: NotificationOutcome[];
  /** Bodies that reached the receiver, whatever the connector made of them. */
  received: number;
  /** The connector the receiver answers with; set once the connector is built with this receiver's address. */
  connector: CalendarPort | undefined;
  /** The caller's lookup (F-018 holds the subscriptions); a test sets it. Unknown when not set. */
  lookup: SubscriptionLookup;
  close(): Promise<void>;
}

const MAX_BODY_BYTES = 128 * 1024;

export async function startNotificationReceiver(): Promise<NotificationReceiver> {
  const files = createLocalCertificate();
  const receiver = { outcomes: [], received: 0, connector: undefined, lookup: async () => null } as unknown as NotificationReceiver;
  const server: Server = createServer({ key: readFileSync(files.keyPath), cert: readFileSync(files.certificatePath), minVersion: "TLSv1.2" }, (request, response) => {
    const chunks: Buffer[] = [];
    let size = 0;
    request.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size <= MAX_BODY_BYTES) chunks.push(chunk);
    });
    request.on("end", () => {
      void answer(new URL(request.url ?? "/", "https://127.0.0.1"), Buffer.concat(chunks)).then(({ status, text }) => {
        response.writeHead(status, text === undefined ? {} : { "Content-Type": "text/plain" });
        response.end(text);
      });
    });
  });

  async function answer(url: URL, body: Buffer): Promise<{ status: number; text?: string }> {
    const connector = receiver.connector;
    if (!connector) return { status: 503 };
    const validationToken = url.searchParams.get("validationToken");
    if (validationToken !== null) {
      const checked = await connector.answerAddressCheck(validationToken);
      return checked.status === "success" ? { status: 200, text: checked.value.echo } : { status: 400 };
    }
    receiver.received += 1;
    let notification: unknown;
    try {
      notification = JSON.parse(body.toString("utf8"));
    } catch {
      return { status: 400 };
    }
    const taken = await connector.takeNotification({ notification, lookup: (reference) => receiver.lookup(reference) });
    if (taken.status !== "success") return { status: 400 };
    receiver.outcomes.push(taken.value);
    // Graph is told only that the body was taken, never what the hub made of it.
    return { status: 202 };
  }

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  receiver.url = `https://127.0.0.1:${(server.address() as AddressInfo).port}/outlook/notifications`;
  receiver.close = () => new Promise<void>((resolve) => server.close(() => resolve()));
  return receiver;
}
