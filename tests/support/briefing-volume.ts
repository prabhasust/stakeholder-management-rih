// F-030 (FR-030, DEC-F030-COORD-SWEEP): the very long subject's rows, for the FR-030 volume runs only.
// BRF-LONG-01 holds 400 confirmed interactions, 200 open commitments, 200 open risks and 800 links (the read cap is 500). They are not in the
// shared pack, so no earlier feature's sweep reads them. A volume run adds them to the records mock, after it has started, with `addSeedRows`
// (as F-015's volume runs do), and `records.reset()` takes them away again. The rows are made from the same plan file and the same layout as
// the answer key, so the key's BRF-LONG-01 entries describe exactly these rows. Test-only: nothing here is loaded by the hub or a mock.
import { briefingVolumeItemsOf } from "../../data/synthetic/briefing-items";
import { layoutBriefing } from "../../data/synthetic/briefing-layout";
import { hubUsers, type Row } from "./register-pack";
import { briefingKey, type KeyEntry } from "./briefing-pack";

/** The subject the volume rows belong to (data-model section 13). The shared-pack runs leave its key entries out. */
export const VOLUME_SUBJECT_KEY = "BRF-LONG-01";

export interface VolumeRows { all: Row[]; interactions: Row[]; commitments: Row[]; risks: Row[]; links: Row[] }

const entitySetOf = (row: Row): string => String(row["@srih.entitySet"] ?? "");

/** The volume rows, in the form the records mock stores them (the `mockSeedForm` of each pack item). */
export function volumeRows(): VolumeRows {
  const all = briefingVolumeItemsOf(layoutBriefing(hubUsers() as never)).map((item) => item.mockSeedForm as Row);
  const of = (entitySet: string): Row[] => all.filter((row) => entitySetOf(row) === entitySet);
  return { all, interactions: of("srih_interactions"), commitments: of("srih_commitments"), risks: of("srih_risks"), links: of("srih_links") };
}

/** The key's entries for the volume subject: one for each requester and filter case, including the ones that are refused. */
export const volumeEntries = (): KeyEntry[] => briefingKey().entries.filter((entry) => entry.subjectKey === VOLUME_SUBJECT_KEY);
