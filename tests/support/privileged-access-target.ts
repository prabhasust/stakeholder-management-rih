// What the conformance tests need to run CON-14 against the privileged access mock (T085): how to mount the mock,
// build the connector, make one sample call, and read the mock's state.
import { PrivilegedAccessConnector } from "../../connectors/privileged-access";
import { mountPrivilegedAccessMock } from "../../mocks/sys-012-privileged-access";
import type { ConformanceConnector, ConformanceConnectorOptions, SampleOptions, TargetHooks } from "./conformance-targets";

/** The same every call, so repeating the sample is repeating the same request and the tool makes one, not two. */
const SAMPLE_KEY = "sample-request-0001";
const SAMPLE_REQUEST = { user: "STAFF-UST-SUPPORT-01", role: "placeholder-support-role-a", reason: "Synthetic sample request", minutes: 60 };

/** Reads from the mock's own routes with the run's credential. */
async function readFromMock(run: { runAddress: string; bearer: string }, path: string): Promise<unknown> {
  const response = await fetch(`${run.runAddress}${path}`, { headers: { authorization: `Bearer ${run.bearer}` } });
  if (response.status !== 200) throw new Error(`The privileged access mock answered ${response.status} for ${path}`);
  return response.json();
}

function connectorFor(options: ConformanceConnectorOptions): ConformanceConnector {
  const connector = new PrivilegedAccessConnector({
    address: options.address,
    bearer: options.bearer,
    environment: options.environment,
    mode: options.mode,
    limits: options.limits,
    clock: options.clock,
  });

  return {
    health: () => connector.health(),
    capabilities: () => connector.capabilities(),
    diagnostics: () => connector.diagnostics(),
    async exerciseSample(sample: SampleOptions = {}) {
      // Fields a caller tries to add: the connector must drop them before anything is sent.
      const request = { ...SAMPLE_REQUEST, ...sample.extraFields };
      const { toolRequestId } = await connector.createRequest(request, SAMPLE_KEY, { requestIdentifier: sample.requestIdentifier });
      const held = await connector.listChangedAfter(undefined, undefined, { requestIdentifier: sample.requestIdentifier });
      return { sentItemIds: [toolRequestId], takenItemIds: held.items.map((item) => item.id) };
    },
  };
}

export const privilegedAccessHooks: TargetHooks = {
  mountMock: (router, runs) => mountPrivilegedAccessMock(router, runs),
  createConnector: connectorFor,
  async readMockState(run) {
    // The list's cursor is left out on purpose: a reset starts a new cursor generation so that old cursors are refused,
    // which is wanted, and means the cursor of an empty list differs after a reset while everything the mock holds is the same.
    const listed = (await readFromMock(run, "/pam/requests?pageSize=200")) as { requests: unknown[] };
    return {
      status: await readFromMock(run, "/pam/status"),
      requests: listed.requests,
      receivedFields: await readFromMock(run, "/pam/received-fields"),
    };
  },
};
