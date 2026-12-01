// Security tests: the proxy is not an open relay. FR-027, NFR-INT-06, SIM-DIR-03, TM-04, T-SEC-PROXY-LIST, SC-005.
import { afterEach, describe, expect, it } from "vitest";
import { startProxy, type RunningProxy } from "../../mocks/direct-call-proxy/proxy-server";
import { settingsWith, startStandIn, type StandIn } from "../helpers/stand-in";

const CONTROL = "MOCK-TOKEN-proxy-list-test";
let proxy: RunningProxy | undefined;
const standIns: StandIn[] = [];
afterEach(async () => {
  await proxy?.close(); proxy = undefined;
  await Promise.all(standIns.splice(0).map((standIn) => standIn.close()));
});

describe("F-043 proxy direct-call list", () => {
  it("TM-04 with an empty list identity is forwarded, and sys-002 and anything else get 403 and reach no upstream", async () => {
    const identity = await startStandIn();
    standIns.push(identity);
    proxy = await startProxy({ settings: settingsWith({ identityServiceMockUrl: identity.url, directCallList: [] }), controlCredential: CONTROL, port: 0 });
    expect((await fetch(`${proxy.url}/direct/identity/x`)).status).toBe(207);
    for (const service of ["sys-002", "anything", "files"]) {
      const refused = await fetch(`${proxy.url}/direct/${service}/x`);
      expect(refused.status, service).toBe(403);
      expect((await refused.json()).category).toBe("not_on_direct_call_list");
    }
    expect(identity.hits).toHaveLength(1);
  });

  it("FR-027 a service on the list is forwarded to its own stand-in", async () => {
    const identity = await startStandIn();
    const files = await startStandIn();
    standIns.push(identity, files);
    proxy = await startProxy({
      settings: settingsWith({ identityServiceMockUrl: identity.url, directCallList: [{ service: "files", targetUrl: files.url, reason: "Test only: a synthetic file service stand-in" }] }),
      controlCredential: CONTROL, port: 0,
    });
    expect((await fetch(`${proxy.url}/direct/files/doc`)).status).toBe(207);
    expect(files.hits).toHaveLength(1);
    expect(identity.hits).toHaveLength(0);
  });

  it("FR-027 a refusal is logged as refused, with the service name and no address", async () => {
    proxy = await startProxy({ settings: settingsWith({}), controlCredential: CONTROL, port: 0 });
    await fetch(`${proxy.url}/direct/sys-002/x`);
    expect(proxy.log.read()[0]).toMatchObject({ service: "sys-002", outcome: "refused", status: 403 });
  });

  it("NFR-INT-06 a catalogue system in the list stops the proxy starting", async () => {
    const files = await startStandIn();
    standIns.push(files);
    for (const service of ["sys-002", "sys-021", "sys-013"]) {
      await expect(startProxy({
        settings: settingsWith({ directCallList: [{ service, targetUrl: files.url, reason: "Test only" }] }), controlCredential: CONTROL, port: 0,
      }), service).rejects.toThrow(/integration catalogue/);
    }
  });

  it("FR-027 the status lists the identity service first, then the list's services", async () => {
    const files = await startStandIn();
    standIns.push(files);
    proxy = await startProxy({
      settings: settingsWith({ directCallList: [{ service: "files", targetUrl: files.url, reason: "Test only" }] }), controlCredential: CONTROL, port: 0,
    });
    const status = await (await fetch(`${proxy.url}/v1/proxy/status`, { headers: { authorization: `Bearer ${CONTROL}` } })).json();
    expect(status.services).toEqual(["identity", "files"]);
  });
});
