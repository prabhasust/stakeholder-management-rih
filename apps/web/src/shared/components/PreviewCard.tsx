// The hover preview card's content (F-050 FR-016, FR-027; UI-30). A person shows an avatar, name, position title, organisation,
// status, primary owner and the trust strip; an organisation shows a type icon, name, type, the organisation it is part of,
// status and the trust strip. A field the user may not see is "Hidden" with a lock icon and its value is not here at all.
// How the card opens, closes and is placed is PreviewLink's; this file only draws what it was given.
import { RECORD_NOT_FOUND, HIDDEN_WORD } from "../design-messages";
import { problemMessage } from "../records/problem-messages";
import type { ProblemKind } from "../records/problem-messages";
import { Avatar } from "./Avatar";
import { ErrorState } from "./ErrorState";
import { Icon } from "./Icon";
import type { PreviewData } from "./preview-context";
import { Skeleton } from "./Skeleton";
import { StatusPill } from "./StatusPill";
import { TrustStrip } from "./TrustStrip";
import "./primitives.css";

/** Where a preview is in its one request. */
export type PreviewState =
  | { status: "loading" }
  | { status: "ready"; data: PreviewData }
  | { status: "failed"; kind: ProblemKind };

/** "Hidden" with the lock, for a field the user may not see. */
function HiddenField() {
  return <span className="preview-hidden"><Icon name="lock" /><span>{HIDDEN_WORD}</span></span>;
}

/** The field's text, or "Hidden" when masked, or nothing when there is nothing to say. */
function Field({ masked, children }: { masked: boolean; children: string | null | undefined }) {
  if (masked) return <HiddenField />;
  return children === null || children === undefined || children === "" ? null : <span>{children}</span>;
}

/** The accessible name of the card: the record's name when it is shown to this user, else a plain word. */
export function previewName(state: PreviewState): string {
  return state.status === "ready" && state.data.name !== null && !state.data.maskedFields.includes("displayName") ? state.data.name : "Preview";
}

function PreviewFacts({ data }: { data: PreviewData }) {
  const masked = (field: string) => data.maskedFields.includes(field);
  const isPerson = data.kind === "person";
  return (
    <>
      <div className="preview-who">
        {isPerson && data.name !== null ? <Avatar name={data.name} besideName /> : <span className="avatar"><Icon name="directory" /></span>}
        <div>
          <p className="preview-name"><Field masked={masked("displayName")}>{data.name}</Field></p>
          {isPerson ? (
            <>
              <p className="preview-line"><Field masked={masked("positionTitle")}>{data.positionTitle}</Field></p>
              <p className="preview-line"><Field masked={masked("organisation")}>{data.organisationName}</Field></p>
            </>
          ) : (
            <>
              <p className="preview-line"><Field masked={masked("organisationType")}>{data.organisationType}</Field></p>
              {(data.parentName !== null && data.parentName !== undefined) || masked("organisation")
                ? <p className="preview-line">{masked("organisation") ? <HiddenField /> : <span>{`Part of ${data.parentName}`}</span>}</p>
                : null}
            </>
          )}
        </div>
      </div>
      <p className="preview-line">
        {data.status !== undefined && <StatusPill tone={data.status.tone} word={data.status.word} />}
        {isPerson && data.ownerName !== null && data.ownerName !== undefined && <span>{`Owner: ${data.ownerName}`}</span>}
      </p>
      <TrustStrip sensitivity={data.sensitivity} trust={data.trust} linkSource={false} />
    </>
  );
}

/** What the card holds for each state. A 404 is the not-found words and nothing else, whatever the cause (FS-ACC-04). */
export function PreviewBody({ state }: { state: PreviewState }) {
  if (state.status === "loading") return <Skeleton shape="card" rows={3} />;
  if (state.status === "failed") {
    if (state.kind === "not_found") return <p>{RECORD_NOT_FOUND}</p>;
    return <ErrorState message={problemMessage(state.kind, "read").lines.join(" ")} />;
  }
  return <PreviewFacts data={state.data} />;
}
