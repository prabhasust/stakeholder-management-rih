// F-016 T029 (FR-023, FR-024; contracts/interaction-bff.openapi.yaml): the two source doors, both reads.
//   GET /api/v1/interactions/{id}/source          getInteractionSource: "View source"
//   GET /api/v1/interactions/source-documents     listSourceDocuments: the documents a source may be chosen from
//
// "View source" reads the interaction as the user first (a hidden, removed or missing one is the same 404, FS-ACC-04),
// then the source through its gateway as the same user. The list asks the documents gateway, which checks every folder
// against the user's confirmed groups before the store is asked, so a folder the user may not open is never listed.
// Both answer 503 when the gateways are not built (fail closed). Nothing is kept: no body, no cache, no copy.
import { refusal } from "../../../../packages/access-model";
import type { DocumentPointer, FolderRef } from "../../../../connectors/document-store/port";
import { isRemoved } from "../interactions/interaction-view";
import { viewSource } from "../interactions/source-view";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import { hubUserNamesOf } from "../register/register-facts";
import { TimelineReadFailure } from "../timeline/entry-kinds";
import { asOneRead, type InteractionDoorCall } from "./interaction-doors";
import { problemOfStoreFailure } from "./register-problems";
import type { RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problem, refused, refusedAndLogged, unavailable } from "./register-write-doors";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The most documents the chooser lists (contract SourceDocumentPage). */
const MOST_DOCUMENTS = 100;
/** The most folders asked about for one list, so one request cannot fan out without end. */
const MOST_FOLDERS = 40;
/**
 * Only what "View source" uses, and no text field: reading notes or stakeholder views here would write an access-log
 * entry for opinion the user was never shown (FR-011, FR-016).
 */
const SOURCE_FIELDS = ["sourceType", "sourceLink", "responsiblePerson", "removal", "state"];

/** GET /interactions/{id}/source. */
export async function getInteractionSourceDoor(services: RegisterDoorServices, call: InteractionDoorCall & { id: string }): Promise<RegisterDoorOutcome> {
  if (!UUID.test(call.id)) return refused("id");
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  return asOneRead(reader, "getInteractionSource", () => sourceOfInteraction(services, call, reader));
}

async function sourceOfInteraction(
  services: RegisterDoorServices, call: InteractionDoorCall & { id: string }, reader: RegisterReader,
): Promise<RegisterDoorOutcome> {
  const problemOf = (failure: Parameters<typeof problemOfStoreFailure>[0]): RegisterDoorOutcome =>
    ({ kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, "one") });

  const read = await reader.readOne("interaction", call.id.toLowerCase(), SOURCE_FIELDS);
  if (!read.ok) return problemOf(read.failure);
  if (read.value === undefined || isRemoved(read.value)) return problem("not_found");
  // The gateways are checked after the interaction, so a user who may not open it learns nothing about the source.
  const gateways = services.access.sources;
  if (gateways === undefined) return unavailable;

  const interaction = read.value;
  const user = await reader.user();
  const ownerId = typeof interaction.responsiblePerson === "string" ? interaction.responsiblePerson : "";
  try {
    const body = await viewSource(gateways, call.claims, call.requestId, {
      sourceType: typeof interaction.sourceType === "string" ? interaction.sourceType : null,
      sourceLink: typeof interaction.sourceLink === "string" ? interaction.sourceLink : null,
      userIsOwner: ownerId !== "" && ownerId === user.hubUserId,
      ownerName: async () => {
        const names = await hubUserNamesOf(reader, [ownerId]);
        if (!names.ok) throw new TimelineReadFailure(names.failure);
        return names.value(ownerId).displayName;
      },
    });
    return { kind: "ok", body };
  } catch (error) {
    // The owner's name could not be read: the whole answer fails, never a part of it (FR-006).
    if (error instanceof TimelineReadFailure) return problemOf(error.failure);
    throw error;
  }
}

/** The contract's SourceDocument: the header fields of one document and the reference to send back as the source. */
const sourceDocumentOf = (document: DocumentPointer) => ({
  sourceLink: `${document.ref.driveId}/${document.ref.itemId}`,
  fileName: document.title.slice(0, 255),
  documentType: (document.documentType ?? "Document").slice(0, 100),
  date: new Date(Date.parse(document.documentDate)).toISOString(),
});

const isUsableDate = (document: DocumentPointer): boolean => !Number.isNaN(Date.parse(document.documentDate));

/** GET /interactions/source-documents. */
export async function listSourceDocumentsDoor(services: RegisterDoorServices, call: Omit<InteractionDoorCall, "body">): Promise<RegisterDoorOutcome> {
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return { kind: "problem", problem: problemOfStoreFailure(storeFailure, "many") };
  // A user whose groups give no role is refused like any other read (FS-ACC-03).
  if (user.roles.length === 0) return refusedAndLogged(reader, "listSourceDocuments", "create", "interaction", refusal("no_role"));
  const documents = services.access.sources?.documentsFor(call.claims, call.requestId);
  if (documents === undefined) return unavailable;

  const folders = await documents.listFolders();
  if (folders.status === "failure") return unavailable;
  const found: DocumentPointer[] = [];
  let complete = folders.value.length <= MOST_FOLDERS;
  for (const folder of folders.value.slice(0, MOST_FOLDERS) as FolderRef[]) {
    const page = await documents.listDocuments(folder, { size: MOST_DOCUMENTS });
    if (page.status === "failure") return unavailable;
    found.push(...page.value.documents);
    if (page.value.nextCursor !== undefined) complete = false;
  }
  const usable = found.filter(isUsableDate).sort((first, second) => Date.parse(second.documentDate) - Date.parse(first.documentDate));
  if (usable.length > MOST_DOCUMENTS) complete = false;
  return { kind: "ok", body: { documents: usable.slice(0, MOST_DOCUMENTS).map(sourceDocumentOf), complete } };
}
