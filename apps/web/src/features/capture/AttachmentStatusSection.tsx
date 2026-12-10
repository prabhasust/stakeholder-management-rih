// The "Documents" section of an interaction's page (F-018 FR-021, FR-024; CR-F018-04 part C). Everyone who may open the
// interaction sees its documents. The user who confirmed it also sees their own files that are not stored, in words.
// An interaction with neither has no section.
import { InAppLink } from "../../shared/components/InAppLink";
import { SensitivityBadge, type SensitivityLevel } from "../../shared/components/SensitivityBadge";
import { formatDate } from "../../shared/format/date-time";
import { isDocumentPagePath } from "../documents/document-paths";
import { useInteractionClient } from "../interactions/interaction-session";
import { useRegisterRead } from "../register/useRegisterRead";
import { createCaptureClient, type AttachmentStatusList } from "./capture-client";
import { DOCUMENT_WORDS } from "./capture-messages";
import { useCaptureSignIn } from "./capture-sign-in";

/** The line for one file that is not stored, or undefined for a state the page says nothing about. */
function fileLine({ name, state }: AttachmentStatusList["attachments"][number]): string | undefined {
  const words = DOCUMENT_WORDS.states[state];
  return words === undefined ? undefined : `${name}: ${words}`;
}

/** The line for files that have no name on the hub yet. */
function moreFilesLine(more: NonNullable<AttachmentStatusList["moreFiles"]>): string | undefined {
  if (more.state === "interaction_closed") return undefined;
  return more.state === "waiting" ? DOCUMENT_WORDS.moreWaiting(more.count) : DOCUMENT_WORDS.moreFailed(more.count);
}

export default function AttachmentStatusSection({ interactionId }: { interactionId: string }) {
  const interactions = useInteractionClient();
  const signIn = useCaptureSignIn();
  const { state } = useRegisterRead(`documents:${interactionId}:${signIn !== undefined}`, async () => {
    const [list, status] = await Promise.all([
      interactions.listInteractionDocuments(interactionId),
      // Only a user of capture can have confirmed an item, so no one else asks.
      signIn === undefined ? undefined : createCaptureClient(signIn).getAttachmentStatus(interactionId),
    ]);
    return { documents: list.documents, status };
  });
  if (state.status === "loading") return null;
  if (state.status === "failed") return <p role="status">{DOCUMENT_WORDS.loadFailed}</p>;

  const { documents, status } = state.value;
  const lines = [
    ...(status?.attachments ?? []).map(fileLine),
    status?.moreFiles && moreFilesLine(status.moreFiles),
  ].filter((line): line is string => typeof line === "string");
  if (documents.length === 0 && lines.length === 0) return null;

  return (
    <section aria-label={DOCUMENT_WORDS.title} className="theme-card interaction-card">
      <h3>{DOCUMENT_WORDS.title}</h3>
      {documents.length > 0 && (
        <ul>
          {documents.map((document) => (
            <li key={document.id}>
              {/* F-024 CR-F024-06: a stored attachment opens its document page in the hub. */}
              {isDocumentPagePath(document.openUrl)
                ? <InAppLink path={document.openUrl}>{document.title}</InAppLink>
                : <span>{document.title}</span>}
              {` · ${formatDate(document.documentDate)} `}
              {document.sensitivity !== "general" && <SensitivityBadge level={document.sensitivity as SensitivityLevel} />}
            </li>
          ))}
        </ul>
      )}
      {/* A file can be listed twice by name, so the place in the list is its key. */}
      {lines.length > 0 && <ul>{lines.map((line, place) => <li key={place}>{line}</li>)}</ul>}
    </section>
  );
}
