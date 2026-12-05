// CON-02, the Outlook mail connector: MailPort over Microsoft Graph (FR-001 to FR-004, FR-013; contracts/outlook-ports.md).
// It reads one message the signed-in user chose to save, from their own mailbox, and a file attached to it. Every call
// goes: the common refusals (who is calling, then the inputs) -> the Graph request(s) -> the reply checked against the
// contract -> the one mapping to hub names. A failure at any step becomes a ConnectorResult with a shared category.
//
// Not here yet (Assumption A-T3): retry, the attempt time-out budget, the circuit breaker, the data-class filter, the
// request limiter and diagnostics come with T031 to T036. Until T036 each request sends a new request identifier.
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import { checkReply, GraphClient } from "./graph-client";
import { toAttachmentContent, toSavedMessage, type GraphAttachment, type GraphMessage } from "./mapping";
import {
  MAIL_PORT_CAPABILITIES,
  type AttachmentContent,
  type CallContext,
  type HealthReport,
  type MailCapability,
  type MailPort,
  type SavedMessage,
} from "./port";
import type { OutlookMailSettings } from "./settings";
import { asFailure, failureOfReply, makeFailure } from "./vendor-errors";

/** The fields `getMessage` asks for, and the attachment list with them (contract `$select`, `$expand`). */
const MESSAGE_SELECT = "id,internetMessageId,conversationId,subject,sentDateTime,receivedDateTime,from,toRecipients,ccRecipients,body";
const MESSAGE_EXPAND = "attachments($select=id,name,contentType,size,isInline)";
/** A Graph id: the contract's GraphId (1 to 512 characters). */
const GRAPH_ID = /^[A-Za-z0-9=+/_-]{1,512}$/;
const MAX_TOKEN_LENGTH = 8_192;

export class OutlookMailConnector implements MailPort {
  /** The Graph client. Public so the test harness can watch requests leave; nothing else uses it. */
  public readonly client: GraphClient;

  public constructor(private readonly settings: OutlookMailSettings) {
    this.client = new GraphClient(settings);
  }

  public async readSavedMessage(context: CallContext, messageRef: string): Promise<ConnectorResult<SavedMessage>> {
    return this.run("readSavedMessage", async () => {
      this.refuseCaller(context);
      this.refuseReference(messageRef, "messageRef");
      return toSavedMessage(await this.getMessage(context, messageRef));
    });
  }

  public async readAttachment(context: CallContext, messageRef: string, attachmentRef: string): Promise<ConnectorResult<AttachmentContent>> {
    return this.run("readAttachment", async () => {
      this.refuseCaller(context);
      this.refuseReference(messageRef, "messageRef");
      this.refuseReference(attachmentRef, "attachmentRef");
      // The attachment list comes with the message, so the kind and size are known before any content is asked for.
      const message = await this.getMessage(context, messageRef);
      const listed = message.attachments.find((attachment) => attachment.id === attachmentRef);
      if (!listed) throw makeFailure("not_found");
      // An attached message or a link is listed, never read (FR-004, Q6).
      if (listed["@odata.type"] !== "#microsoft.graph.fileAttachment") throw makeFailure("forbidden", { ruleId: "not_read" });
      if (listed.size > this.settings.attachmentCeilingBytes) throw makeFailure("bad_data", { ruleId: "attachment_too_large" });

      const attachment = await this.getAttachment(context, messageRef, attachmentRef);
      if (attachment["@odata.type"] !== "#microsoft.graph.fileAttachment") throw makeFailure("bad_data");
      const content = toAttachmentContent(attachment);
      // The listed size is what Graph says; the decoded size is what was sent. Both must be within the ceiling.
      if (content.content.length > this.settings.attachmentCeilingBytes) throw makeFailure("bad_data", { ruleId: "attachment_too_large" });
      return content;
    });
  }

  /** A stub until T036: it always reports unavailable, and sends nothing. */
  public async health(): Promise<HealthReport> {
    return { state: "unavailable", breaker: "closed" };
  }

  public capabilities(): readonly MailCapability[] {
    return [...MAIL_PORT_CAPABILITIES];
  }

  /** Runs one operation and turns what it returns or throws into a ConnectorResult. */
  private async run<T>(operation: string, step: () => Promise<T>): Promise<ConnectorResult<T>> {
    const started = performance.now();
    try {
      const value = await step();
      return createSuccessResult({ operation, value, durationMilliseconds: performance.now() - started, retryCount: 0 });
    } catch (error) {
      const failure = asFailure(error);
      return createFailureResult({
        operation,
        category: failure.category,
        durationMilliseconds: performance.now() - started,
        retryCount: 0,
        retryAfterMilliseconds: failure.retryAfterMilliseconds,
        fieldName: failure.fieldName,
        ruleId: failure.ruleId,
      });
    }
  }

  /** Only a signed-in user with their own token may read mail (FR-001, Q2): a service identity is refused. */
  private refuseCaller(context: CallContext): void {
    const token = context.userToken;
    if (context.identity.kind !== "signed-in" || !token || token.length > MAX_TOKEN_LENGTH) throw makeFailure("unauthorised");
  }

  private refuseReference(reference: string, fieldName: string): void {
    if (typeof reference !== "string" || !GRAPH_ID.test(reference)) throw makeFailure("bad_data", { fieldName });
  }

  /** Sends one GET and returns its body checked against the contract, or throws the failure the reply stands for. */
  private async get(context: CallContext, operationId: string, path: string, query?: Record<string, string>): Promise<unknown> {
    const reply = await this.client.send({
      method: "GET",
      path,
      query,
      token: context.userToken,
      tokenKind: "delegated",
      requestIdentifier: randomUUID(),
      attemptTimeoutMilliseconds: this.settings.limits.attemptTimeoutMilliseconds,
    });
    const failure = failureOfReply(reply);
    if (failure) throw failure;
    return checkReply(operationId, reply.status, reply.body);
  }

  private async getMessage(context: CallContext, messageRef: string): Promise<GraphMessage> {
    const path = `/me/messages/${encodeURIComponent(messageRef)}`;
    return (await this.get(context, "getMessage", path, { $select: MESSAGE_SELECT, $expand: MESSAGE_EXPAND })) as GraphMessage;
  }

  private async getAttachment(context: CallContext, messageRef: string, attachmentRef: string): Promise<GraphAttachment> {
    const path = `/me/messages/${encodeURIComponent(messageRef)}/attachments/${encodeURIComponent(attachmentRef)}`;
    return (await this.get(context, "getAttachment", path)) as GraphAttachment;
  }
}
