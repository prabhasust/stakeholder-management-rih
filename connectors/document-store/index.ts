// CON-05, the document store connector: the factory (FR-015, FR-016, NFR-004; connector specification §8).
// This is the one place the connector mode is read. Everything else is the same code in simulated and sandbox mode;
// only the address differs. Live mode is refused on every path, and so is any processing location but Australia
// (settings.ts).
import { readFileSync } from "node:fs";
import { DocumentStoreConnector, type DocumentLabelsPort, type LabelMapping } from "./document-store-connector";
import { LABEL_SETTINGS_PATH, loadFolderLayout, type FolderLayout } from "./folder-layout";
import { buildDocumentStoreSettings, type DocumentStoreOptions } from "./settings";

export { DocumentStoreConnector } from "./document-store-connector";
export type { DocumentLabelsPort, LabelMapping } from "./document-store-connector";
export type { DocumentStorePort } from "./port";

export interface DocumentStoreConnectorOptions extends DocumentStoreOptions {
  /** CON-12's label calls (F-008's `AuditLabelsPort`), wired in by the gateway. */
  labels: DocumentLabelsPort;
  /** F-008's level-to-label mapping; read from F-008's label settings file when not given. */
  labelMapping?: LabelMapping;
  /** The folder layout setting; the hub's committed setting when not given. */
  layout?: FolderLayout;
  /** The hub service identity's credential, for folder set-up only (a run-bound mock token in simulated mode). */
  serviceCredential?: string;
}

/**
 * Reads F-008's label mapping from its label settings file: one label per level, as F-008's own reader works it out
 * from `sensitivityLabels`. No copy is written anywhere (DEC-F007-10).
 */
export function loadLabelMapping(path: string = LABEL_SETTINGS_PATH): LabelMapping {
  const settings = JSON.parse(readFileSync(path, "utf8")) as { sensitivityLabels?: Array<{ id: string; level: string }> };
  const idOf = (level: string): string => {
    const found = settings.sensitivityLabels?.filter((label) => label.level === level) ?? [];
    if (found.length !== 1) throw new Error(`The label settings must name exactly one sensitivity label for ${level}.`);
    return found[0].id;
  };
  return { general: idOf("general"), sensitive: idOf("sensitive"), restricted: idOf("restricted") };
}

/** Builds the connector for the mode, or refuses with an explicit error. */
export function createDocumentStoreConnector(options: DocumentStoreConnectorOptions): DocumentStoreConnector {
  return new DocumentStoreConnector({
    settings: buildDocumentStoreSettings(options),
    layout: options.layout ?? loadFolderLayout(),
    labels: options.labels,
    labelMapping: options.labelMapping ?? loadLabelMapping(),
    serviceCredential: options.serviceCredential,
  });
}
