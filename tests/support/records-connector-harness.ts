// Starts the records mock and a CON-08 connector that talks to it, so a test calls the connector as a seeded user
// (F-005). The mock is real (loopback HTTPS); only the clock and the waits can be replaced by a test.
import { createRequestContext } from "../../connectors/shared/request-context";
import { RecordStoreConnector, type CallContext } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS, type RecordStoreConnectorSettings } from "../../connectors/record-store/settings";
import { startRecordsMock, type RunningRecordsMock, type StartOptions } from "./records-mock-client";

export interface ConnectorHarness {
  running: RunningRecordsMock;
  connector: RecordStoreConnector;
  /** The call context for one seeded user: their own mock token, never a service token. */
  as(personaId: string): CallContext;
  close(): Promise<void>;
}

export async function startConnectorHarness(
  mockOptions: StartOptions = {},
  settings: Partial<RecordStoreConnectorSettings> = {},
): Promise<ConnectorHarness> {
  const running = await startRecordsMock(mockOptions);
  const connector = new RecordStoreConnector({
    ...DEFAULT_CONNECTOR_SETTINGS,
    baseUrl: running.baseUrl,
    caCertificatePem: running.certificatePem,
    ...settings,
  });
  return {
    running,
    connector,
    as: (personaId) => ({
      identity: { kind: "signed-in", reference: personaId },
      userToken: running.run.tokens[personaId],
      requestContext: createRequestContext(),
    }),
    close: () => running.close(),
  };
}

/** The mock's request log for the run: empty when the connector sent nothing. */
export function requestLogOf(harness: ConnectorHarness): readonly { outcome: string; fieldNames: string[]; requestIdentifier: string }[] {
  return harness.running.manager.status(harness.running.run.runId)?.requestLog ?? [];
}
