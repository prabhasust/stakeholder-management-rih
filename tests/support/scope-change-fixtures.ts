// The records a scope change is tested on (T064, T068; FR-013, FR-014; spec Story 3 scenario 5, test-strategy T-SCH-04 and
// T-SCH-06). They are made through CON-08 as the executive alias SEED-USER-004, who may see every scope and level: the
// making is arrangement only, so the records mock's create rules are not what these tests prove. Synthetic data only.
import { RecordStoreConnector, type CallContext } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { ok, seedRoleId } from "./records-model-fixtures";
import type { RunningRecordsMock } from "./records-mock-client";
import { sample } from "./records-samples";

const MAKER = "SEED-USER-004";

/** Story 3 scenario 5: a `network` / General position, two versions that belong to it, and three links. */
export interface ScenarioFiveRecords {
  positionId: string;
  /** The version the scope change must send as If-Match. */
  positionVersion: string;
  versionIds: [string, string];
  /** The link to a person in each scope: `network`, `retail-facing` and `hub-wide`. */
  linkToNetworkPerson: string;
  linkToRetailPerson: string;
  linkToHubWidePerson: string;
}

/** T-SCH-06: a `network` / General person linked to one `network` / General Document. */
export interface PersonWithDocument {
  personId: string;
  personVersion: string;
  documentId: string;
  linkId: string;
}

function makerOf(records: RunningRecordsMock): { connector: RecordStoreConnector; context: () => CallContext } {
  const connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: records.baseUrl, caCertificatePem: records.certificatePem });
  const context = (): CallContext => ({
    identity: { kind: "signed-in", reference: MAKER }, userToken: records.run.tokens[MAKER], requestContext: createRequestContext(),
  });
  return { connector, context };
}

/** Makes the records of Story 3 scenario 5 in the mock's run. */
export async function arrangeScenarioFive(records: RunningRecordsMock): Promise<ScenarioFiveRecords> {
  const { connector, context } = makerOf(records);
  const position = ok(await connector.createRecord(context(), "position", sample.position()));
  const version = (versionNumber: number) => ({ position: position.id, versionNumber, body: "Synthetic position text" });
  const firstVersion = ok(await connector.createRecord(context(), "position-version", version(1)));
  const secondVersion = ok(await connector.createRecord(context(), "position-version", version(2)));
  const linkTo = async (scope: string): Promise<string> => {
    const person = ok(await connector.createRecord(context(), "person", sample.person({ scope })));
    const link = { person: person.id, artefact: `position:${position.id}`, role: seedRoleId("stakeholder"), roleSource: "user" };
    return ok(await connector.createRecord(context(), "link", link)).id;
  };
  return {
    positionId: position.id,
    positionVersion: position.version,
    versionIds: [firstVersion.id, secondVersion.id],
    linkToNetworkPerson: await linkTo("network"),
    linkToRetailPerson: await linkTo("retail-facing"),
    linkToHubWidePerson: await linkTo("hub-wide"),
  };
}

/** Makes a person who links to one Document, both `network` / General. */
export async function arrangePersonWithDocument(records: RunningRecordsMock): Promise<PersonWithDocument> {
  const { connector, context } = makerOf(records);
  const person = ok(await connector.createRecord(context(), "person", sample.person()));
  const documentFields = { title: "Synthetic briefing note", url: "https://evo-sim.example/docs/synthetic-note", scope: "network", sensitivity: "general", responsiblePerson: sample.person().responsiblePerson };
  const document = ok(await connector.createRecord(context(), "document", documentFields));
  const link = { person: person.id, artefact: `document:${document.id}`, role: seedRoleId("stakeholder"), roleSource: "user" };
  const linkId = ok(await connector.createRecord(context(), "link", link)).id;
  return { personId: person.id, personVersion: person.version, documentId: document.id, linkId };
}
