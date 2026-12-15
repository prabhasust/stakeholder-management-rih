// Everything on Home that holds data (F-051 FR-041, FR-064; design-system.md 10): the stat strip, what needs attention
// on the left, and engagement, the type charts and open risks on the right. It is its own chunk, loaded when Home is
// drawn, so the first load every page pays stays inside its size budget.
import type { ReactNode } from "react";
import { useCaptureHomeCard } from "../../../capture/use-capture-home-card";
import { useOptionalRegisterClient } from "../../../register/register-session";
import { useNeedsAttentionRow } from "../../../relationships/use-needs-attention-row";
import { useDueSoonCard } from "../../../commitments/use-due-soon-card";
import { useHomeInteractionCards } from "../../../interactions/use-home-interaction-cards";
import { HomeHeroLine } from "./HomeHeroLine";
import { useOpenRisksCard } from "../../../risks/use-open-risks-card";
import { EmptyNote } from "../../../../shared/theme-components/EmptyNote";
import { HomeStats, TypeCountCard, useOrganisationTypeCounts } from "./HomeCounts";
import { HomeRiskCard, HomeRowCard, HomeWaitingCard } from "./HomeRowCards";
import { HomeBlock } from "./HomeBlock";

/** `children` sit between the stat strip and the two columns: the shortcut tiles. */
export default function HomeBoard({ children }: { children: ReactNode }) {
  const counts = useOrganisationTypeCounts(useOptionalRegisterClient());
  useOpenRisksCard();
  useNeedsAttentionRow();
  // Before the children render, so the hero part and the card are registered when they first ask (F-021, CR-F021-05).
  useDueSoonCard();
  useHomeInteractionCards();
  const waiting = useCaptureHomeCard();
  return (
    <>
      <HomeHeroLine />
      <HomeStats state={counts} />
      {children}
      <div className="home-columns">
        <div className="home-column">
          <HomeRowCard row="needs-attention" />
          {/* The interactions the user may open that have happened, newest first (F-016 supplies them; design-system.md 10). */}
          <HomeRowCard row="recent-interactions" />
          <HomeRowCard row="due-soon" />
          <HomeRowCard row="recent-changes" />
          {waiting === undefined ? <HomeRowCard row="to-confirm" /> : <HomeWaitingCard load={waiting} />}
        </div>
        <div className="home-column">
          {/* The interactions the user may open that are still ahead, soonest first (design-system.md 10). */}
          <HomeRowCard row="upcoming-engagement" />
          <HomeBlock title="Weekly digest" area="Briefings" icon="briefings">
            {() => <EmptyNote icon="briefings" text="A weekly summary of what changed will appear here." />}
          </HomeBlock>
          <TypeCountCard kind="stakeholders" state={counts} />
          <TypeCountCard kind="organisations" state={counts} />
          <HomeRiskCard />
        </div>
      </div>
    </>
  );
}
