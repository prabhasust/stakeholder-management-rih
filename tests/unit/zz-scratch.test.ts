import { it } from "vitest";
import { identitySeed, recordsOf, rowsOf, scopeOf, sensitivityOf } from "../support/register-pack";
import { readJsonIfThere } from "../support/register-pack";

it("lists", () => {
  const config = readJsonIfThere<{ outlook: { castToHubUser: Record<string, string> } }>("data/synthetic/config/pack.json")!;
  const accounts = identitySeed().records;
  for (const [cast, userId] of Object.entries(config.outlook.castToHubUser)) {
    const account = accounts.find((record) => JSON.stringify(record).includes(userId));
    console.log("CAST", cast, userId.slice(-12), JSON.stringify(account?.realInterfaceForm.mail ?? account?.mockSeedForm.mail));
  }
  for (const row of rowsOf("contacts").filter((entry) => entry.srih_persontype !== "external")) console.log("INTERNAL", JSON.stringify([row.contactid, row.fullname, row.emailaddress1, scopeOf(row), sensitivityOf(row)]));
  const hubOnly = recordsOf("srih_interactions").filter((record) => !/^INT-/.test(record.itemId));
  console.log("HUBINT", hubOnly.length, JSON.stringify(Object.keys(hubOnly[0].mockSeedForm)));
  console.log("LINK", JSON.stringify(recordsOf("srih_links").slice(-1)[0]));
  console.log("REC", JSON.stringify(recordsOf("srih_interactions").slice(-1)[0]));
});
