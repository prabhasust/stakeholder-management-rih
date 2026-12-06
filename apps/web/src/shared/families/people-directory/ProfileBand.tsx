// The profile band of a person page or an organisation page (F-050 FR-023, FR-028, FR-053; UI-21, UI-41, UI-42): the header band
// of the record page, given the words it shows. A person has an avatar; an organisation has the type icon of the directory in its
// place. It takes plain props and imports nothing from a feature, so the same band serves every screen of the family.
import type { TrustFacts } from "../../records/records-client";
import { HeaderBand, type BandFact } from "../../records/RecordHeader";
import type { StatusTone } from "../../components/status-tones";

interface ProfileBandProps {
  kind: "person" | "organisation";
  name: string;
  positionTitle?: string;
  /** The organisation a person works in, as a link. */
  organisation?: { name: string; path: string };
  /** Left out when the page draws the record's status with its other marks, so it is not shown twice. */
  status?: { tone: StatusTone; word: string };
  owners?: readonly string[];
  sensitivity: string;
  trust: TrustFacts;
  /** Highlight facts; the band shows at most 4 and never repeats what it already shows. */
  facts: readonly BandFact[];
}

export function ProfileBand({ kind, ...band }: ProfileBandProps) {
  return <HeaderBand {...band} typeIcon={kind === "organisation" ? "directory" : undefined} />;
}
