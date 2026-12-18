// Everything on Home that holds data (F-051 FR-041, FR-064; design-system.md 10), in a three-column grid of panels
// (owner, 15 Dec 2026) led by the engagement trend. It is its own chunk, loaded when Home is
// drawn, so the first load every page pays stays inside its size budget.
import type { ReactNode } from "react";
import { useCaptureHomeCard } from "../../../capture/use-capture-home-card";
import { useOptionalRegisterClient } from "../../../register/register-session";
import { useNeedsAttentionRow } from "../../../relationships/use-needs-attention-row";
import { useDueSoonCard } from "../../../commitments/use-due-soon-card";
import { useHomeInteractionCards } from "../../../interactions/use-home-interaction-cards";
import { HomeHeroLine } from "./HomeHeroLine";
import { useOpenRisksCard } from "../../../risks/use-open-risks-card";
import { TypeCountCard, useOrganisationTypeCounts } from "./HomeCounts";
import { HomeTrendPanel } from "./HomeTrend";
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
      {children}
      {/* Owner, 15 Dec 2026: three columns. The trend panel and upcoming engagement on top; then attention, risks and
          commitments; then recent interactions, capture and the type rings. A block with nothing to show is one slim
          line, and the stylesheet moves it to the end. */}
      <div className="home-grid">
        <HomeTrendPanel counts={counts} />
        {/* The interactions the user may open that are still ahead, soonest first (design-system.md 10). */}
        <HomeRowCard row="upcoming-engagement" />
        <HomeRowCard row="needs-attention" />
        <HomeRiskCard />
        <HomeRowCard row="due-soon" />
        {/* The interactions the user may open that have happened, newest first (F-016 supplies them). */}
        <HomeRowCard row="recent-interactions" />
        {waiting === undefined ? <HomeRowCard row="to-confirm" /> : <HomeWaitingCard load={waiting} />}
        <TypeCountCard kind="stakeholders" state={counts} />
        <TypeCountCard kind="organisations" state={counts} />
        <HomeRowCard row="recent-changes" />
        <HomeBlock title="Weekly digest" area="Briefings" icon="briefings" emptyText="A weekly summary of what changed will appear here.">
          {() => null}
        </HomeBlock>
      </div>
    </>
  );
}
