// The mail mock's scenario engine intake (mail-mock.md "Scenario engine intake"; F-043 Q2 option A). `SYS-002` /
// `mail.send` with action `send` or `reply` puts one copy of the played item, as a Graph message, in the mailbox of each
// addressed seeded engager. A refusal names its reason, so nothing is dropped silently:
//   class-above-target  an item above `sensitive` (OM-07, DEC-F017-15), checked first so nothing above the ceiling is held;
//   bad-payload         an item with no subject, or an action this intake does not know;
//   unknown-recipient   no addressed person is a seeded engager.
import type { EngineEvent, EngineEventItem } from "../shared/engine-event";
import type { IntakeReply } from "../shared/engine-intake-registry";
import { MAIL_FOOTER } from "../../data/synthetic/mail-calendar-forms";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { isAboveMailCeiling, seededUserOfPerson } from "./access-rules";
import type { GraphMessage, MailboxStore } from "./mailbox-store";

const ACTIONS = new Set(["send", "reply"]);
const ADDRESSED_ROLES = new Set(["to"]);
// An id part made only of the characters GraphId allows.
const safeIdPart = (value: string): string => value.replace(/[^A-Za-z0-9-]/g, "-");

function isEngager(userId: string): boolean {
  return seededUsers().some((user) => user.hubUserId === userId && user.personaKey === "engager");
}

function recipientOf(person: { personId: string; address: string }) {
  return { emailAddress: { name: "SIMULATED DATA", address: person.address } };
}

/** The Graph message one engager receives for one played item. */
function messageFor(event: EngineEvent, item: EngineEventItem, ownerUserId: string, conversationId: string): GraphMessage {
  const content = item.content;
  const from = event.people.find((person) => person.role === "from");
  const to = event.people.filter((person) => person.role === "to");
  const internetMessageId = `<${safeIdPart(item.itemId)}@${from?.address.split("@")[1] ?? "gov-sim.example"}>`;
  const id = `AAMkAD-ENGINE-${safeIdPart(item.itemId)}-${safeIdPart(ownerUserId).slice(-12)}`;
  return {
    id,
    internetMessageId,
    conversationId,
    subject: String(content.subject),
    sentDateTime: new Date(Date.parse(event.simulatedTime) - 60_000).toISOString(),
    receivedDateTime: new Date(Date.parse(event.simulatedTime)).toISOString(),
    from: recipientOf(from ?? { personId: "", address: "unknown@gov-sim.example" }),
    toRecipients: to.map(recipientOf),
    ccRecipients: [],
    body: { contentType: "text", content: `${String(content.body ?? "")}\n\n${MAIL_FOOTER}` },
    attachments: [],
  };
}

/** Takes one `mail.send` event into the run's mailboxes, or refuses it with a reason. */
export function takeInMail(event: EngineEvent, store: MailboxStore): IntakeReply {
  if (event.items.some(isAboveMailCeiling)) return { outcome: "refused", reason: "class-above-target" };
  if (!event.action || !ACTIONS.has(event.action)) return { outcome: "refused", reason: "bad-payload" };
  if (event.items.length === 0 || event.items.some((item) => typeof item.content.subject !== "string")) {
    return { outcome: "refused", reason: "bad-payload" };
  }
  const owners = [...new Set(event.people
    .filter((person) => ADDRESSED_ROLES.has(person.role))
    .map(seededUserOfPerson)
    .filter((userId): userId is string => userId !== undefined && isEngager(userId)))];
  if (owners.length === 0) return { outcome: "refused", reason: "unknown-recipient" };
  for (const item of event.items) {
    // A reply joins the conversation of the message it answers, when the mock holds it.
    const thread = event.action === "reply" ? event.references?.thread : undefined;
    const conversationId = (thread ? store.conversationOf(thread) : undefined) ?? `AAMkAD-CONV-${safeIdPart(thread ?? item.itemId)}`;
    for (const owner of owners) store.add(owner, messageFor(event, item, owner, conversationId), "scenario-engine");
  }
  return { outcome: "accepted" };
}
