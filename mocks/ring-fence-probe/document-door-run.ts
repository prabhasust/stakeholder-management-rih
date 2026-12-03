// The four document doors in `npm run probe` (F-007 FR-019, US7-s12, NFR-RF-04; task T098). It starts one documents
// mock on a free loopback port, on the simulation environment's run manager, and the document store connector (CON-05)
// in simulated mode pointed at it. One seeded user in each placeholder scope then tries each door for every seeded
// document in a folder that user may not open (`probeDocumentDoors`). A reply that carries the document is a leak, and
// the probe run fails. Early warning against placeholder rules, never evidence (NFR-INT-11).
//
// The probe only reads. No label is written: CON-12 is not part of this run, so a document's details carry an unknown
// label check, which does not change whether the document came back.
import { createDocumentStoreConnector } from "../../connectors/document-store";
import { loadFolderLayout } from "../../connectors/document-store/folder-layout";
import type { DocumentStorePort } from "../../connectors/document-store/port";
import { createDocumentsMock } from "../document-store/server";
import type { DocumentsStore } from "../document-store/store";
import { documentsPersona, mayOpen } from "../document-store/access-rules";
import { listSeededUsers } from "../shared/persona";
import type { MockRunManager } from "../shared/run-manager";
import { probeDocumentDoors, type DocumentDoorReport, type DocumentDoorTarget, type DocumentDoorUser } from "./door-registry";

export interface DocumentDoorRunOptions {
  manager: MockRunManager;
  /** Test-only: wraps the connector, so a test can make one door leak and see the probe fail. */
  wrapPort?: (port: DocumentStorePort) => DocumentStorePort;
}

/** A CON-12 stand-in for a read-only run: no label is ever applied, and every read finds none. */
const noLabelService = {
  applyLabels: async (): Promise<void> => { throw new Error("The ring-fence probe never writes a label."); },
  readLabels: async () => ({ sensitivityLabelId: undefined, retentionLabelName: undefined }),
};

/** One seeded user per placeholder scope, the first by persona id: the identities the document doors are tried as. */
function oneUserPerScope(scopes: readonly string[]): string[] {
  const users = listSeededUsers().sort((a, b) => a.personaId.localeCompare(b.personaId));
  return scopes.flatMap((scope) => users.find((user) => (user.scopes as readonly string[]).includes(scope))?.personaId ?? []);
}

/** The seeded documents the persona may not open, each with its folder and the phrases that would show it came back. */
function hiddenDocumentsFor(store: DocumentsStore, personaId: string): DocumentDoorTarget[] {
  const persona = documentsPersona(personaId);
  if (!persona) return [];
  const targets: DocumentDoorTarget[] = [];
  for (const file of store.files.values()) {
    const scope = store.drives.get(file.driveId)?.scope;
    const level = store.permissionFolderOf(file.parentId)?.level;
    const folder = level ? store.levelFolder(file.driveId, level) : undefined;
    if (!scope || !level || !folder || mayOpen(persona, scope, level)) continue;
    targets.push({
      ref: { driveId: file.driveId, itemId: file.id },
      folder: { scope, sensitivity: level as DocumentDoorTarget["folder"]["sensitivity"], driveId: file.driveId, folderItemId: folder.id },
      phrases: [file.name, file.bytes.toString("utf8")],
    });
  }
  return targets;
}

/** Runs the four document doors against the documents mock and returns their attempts and result. */
export async function runDocumentDoorProbe(options: DocumentDoorRunOptions): Promise<DocumentDoorReport> {
  const layout = loadFolderLayout();
  const mock = createDocumentsMock({ manager: options.manager, layout });
  const listening = await mock.listen(0);
  try {
    const personaIds = oneUserPerScope(layout.scopes.map((entry) => entry.scope));
    const run = mock.createRun(personaIds[0] ?? "SEED-USER-001");
    const store = options.manager.getBackendState<DocumentsStore>(run.runId);
    if (!store) throw new Error("The documents run of the probe has no state.");
    const connector = createDocumentStoreConnector({
      environment: "developer", mode: "simulated", simulatedUrl: listening.url, processingLocation: "Australia",
      caCertificatePem: listening.certificatePem, labels: noLabelService, layout,
    });
    const users: DocumentDoorUser[] = personaIds.map((personaId) => ({
      personaId,
      context: () => ({
        identity: { kind: "signed-in", reference: personaId },
        userToken: run.tokens[personaId] ?? "",
        userGroups: run.groups[personaId] ?? [],
        requestContext: { requestIdentifier: `probe-${personaId}` },
      }),
    }));
    return await probeDocumentDoors({
      port: options.wrapPort ? options.wrapPort(connector) : connector,
      users,
      targetsFor: (personaId) => hiddenDocumentsFor(store, personaId),
    });
  } finally {
    await listening.close();
  }
}
