// A SaaS connector against a freshly started SaaS mock (F-041 T018, T035). The approved list `["general"]` is a
// test-only value: nothing approves any class for SYS-017 (DEC-F041-03). A test may change it while it runs.
import { createSaasProductConnector, type SaasConnectorOptions } from "../../connectors/saas-product";
import { simulatedSaasSettings, type SaasSettings } from "../../connectors/saas-product/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import type { SaasMockOptions } from "../../mocks/saas-product/server";
import type { SaasCallContext, SourceRecordReader } from "../../packages/saas-domain/ports";
import type { OutboundRecord } from "../../packages/saas-domain/types";
import { startSaasMock, TEST_SERVICE_KEY, type SaasMockHarness } from "./saas-mock-harness";
import { saasSeed } from "./saas-seed-file";

export interface SaasHarness {
  server: SaasMockHarness;
  connector: ReturnType<typeof createSaasProductConnector>;
  approve(list: string[]): void;
  diagnostics: unknown[];
  context(): SaasCallContext;
  close(): Promise<void>;
}

export async function startSaasHarness(options: {
  mock?: Partial<SaasMockOptions>;
  settings?: Partial<SaasSettings>;
  connector?: SaasConnectorOptions;
} = {}): Promise<SaasHarness> {
  const server = await startSaasMock(options.mock);
  let approved = ["general"];
  const diagnostics: unknown[] = [];
  const settings = simulatedSaasSettings({ baseUrl: server.url, trustedCertificatePem: server.certificate.toString(), ...options.settings });
  const connector = createSaasProductConnector(settings, new LocalVaultStandIn({ "saas-service-key": TEST_SERVICE_KEY }), {
    testOnlyApprovedDataClasses: () => approved,
    ringFencedScopes: async () => ["retail-facing"],
    diagnostics: (line) => diagnostics.push(line),
    ...options.connector,
  });
  return {
    server,
    connector,
    diagnostics,
    approve: (list) => { approved = list; },
    context: () => ({ requestContext: createRequestContext(), actingAs: "service" }),
    close: () => server.close(),
  };
}

/** One seeded item as the hub would hold it: its text, with the item's own scope, sensitivity and class. */
export function seedSourceRecord(itemRef: string): OutboundRecord | "not_found" {
  const item = saasSeed().records.find((entry) => entry.itemId === itemRef);
  if (!item || typeof item.mockSeedForm.title !== "string") return "not_found";
  return {
    title: item.mockSeedForm.title,
    date: new Date(Date.UTC(2026, 11, 1) + item.dateOffset * 86_400_000).toISOString().slice(0, 10),
    linkedStakeholderRef: String(item.mockSeedForm.linkedStakeholderRef),
    source: {
      itemRef,
      scope: item.scope,
      sensitivity: item.sensitivity as OutboundRecord["source"]["sensitivity"],
      dataClass: (item.dataClass ?? "general") as OutboundRecord["source"]["dataClass"],
    },
  };
}

export function seedSourceReader(): SourceRecordReader {
  return { read: async (_caller, itemRef) => seedSourceRecord(itemRef) };
}
