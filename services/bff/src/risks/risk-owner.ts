// F-023 T036 (FR-007, FS-DM-08): who may be named the owner of a risk. The rule is the shared one in
// `access/may-own.ts` (F-021 CR-F021-08); this name stays so F-023's doors read as before.
import type { RecordFacts, UserAccess } from "../../../../packages/access-model";
import { mayOwnRecord } from "../access/may-own";

/** `facts` are the risk's, with the named person as its responsible person. */
export function mayOwnRisk(named: UserAccess, facts: RecordFacts): boolean {
  return mayOwnRecord(named, facts);
}
