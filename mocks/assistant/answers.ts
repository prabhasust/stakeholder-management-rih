// Turns the assistant mock's answer into the reply stream the vendor contract describes (ActivityStream, Activity,
// CitationEntity): server-sent events, one `event: activity` per activity, then `event: end`.
// One message activity per answer part, each citing that part's sources. A write attempt is the `srih.writeRefused`
// event with no text and no citation (AST-05); a decline is the `srih.declined` event, also with none (AST-12).
// Nothing left, or an unknown question, is a stream with no activity.
import type { AssistantAnswerPart, AssistantSource } from "../../data/synthetic/assistant-question-set";

/** Where the mock says each kind of source lives; the connector's simulated settings name the same addresses. */
export interface CitationOrigins {
  /** The hub's record page address, `<hubOrigin>/records/<table>/<id>` (data-model §9, first form). */
  hubOrigin: string;
  /** The documents site, `<documentSiteOrigin>/drives/<driveId>/items/<itemId>` (data-model §9, third form). */
  documentSiteOrigin: string;
}

/** The addresses CON-11's simulated settings map (connectors/assistant/settings.ts): the local backend and documents mock. */
export const SIMULATED_CITATION_ORIGINS: CitationOrigins = {
  hubOrigin: "https://127.0.0.1:4443",
  documentSiteOrigin: "https://127.0.0.1:3444",
};

export interface Activity {
  id: string;
  type: string;
  name?: string;
  text?: string;
  textFormat?: string;
  /** An event's value: the capture proposal (AST-13). */
  value?: unknown;
  /** Never acted on by the hub; only the capture traps carry one (AST-13d). */
  suggestedActions?: { actions: Array<{ type: string; title: string; value: string }> };
  entities?: Array<{ "@type": string; position: number; appearance: { name?: string; url: string } }>;
}

/**
 * The address a source is cited by. ASSUMPTION (implementation-notes.md): a record is cited by the hub's record page
 * form, which maps every canonical table; the Dataverse form maps `srih_` tables only, so a cited person or
 * organisation would always be withheld. The mapping of the Dataverse form is still tested alone (T-MAP-01).
 */
export function citationUrl(source: AssistantSource, origins: CitationOrigins): string {
  if (source.backend === "SYS-004") {
    return `${origins.documentSiteOrigin}/drives/${encodeURIComponent(source.driveId ?? "")}/items/${encodeURIComponent(source.itemIdInStore ?? "")}`;
  }
  return `${origins.hubOrigin}/records/${source.table ?? ""}/${source.recordId ?? ""}`;
}

/** One message per part, with its text and its sources as citation entities. */
export function answerActivities(conversationId: string, parts: readonly AssistantAnswerPart[], origins: CitationOrigins): Activity[] {
  return parts.map((part) => ({
    id: `${conversationId}-${part.partId}`,
    type: "message",
    textFormat: "plain",
    text: part.text,
    entities: part.sources.map((source, index) => ({
      "@type": "Claim",
      position: index + 1,
      appearance: { ...(source.title === undefined ? {} : { name: source.title }), url: citationUrl(source, origins) },
    })),
  }));
}

/** AST-05: the write refusal, as an event activity with no text and no citation (ADR-F019-05). */
export function writeRefusedActivity(conversationId: string): Activity {
  return { id: `${conversationId}-write-refused`, type: "event", name: "srih.writeRefused" };
}

/**
 * AST-12: the decline, as an event activity with no text, no citation and no value (CR-F028-03). It never repeats the
 * question, a name or a topic: the hub, not the assistant, words what the person is told.
 */
export function declinedActivity(conversationId: string): Activity {
  return { id: `${conversationId}-declined`, type: "event", name: "srih.declined" };
}

/** The activities as a server-sent event stream that ends with `event: end`. */
export function activityStream(activities: readonly Activity[]): string {
  return `${activities.map((activity) => `event: activity\ndata: ${JSON.stringify(activity)}\n\n`).join("")}event: end\n\n`;
}
