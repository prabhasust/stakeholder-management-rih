// Everything on Home that holds data (F-051 FR-041, FR-064; design-system.md 10): the stat strip, what needs attention
// on the left, and engagement, the type charts and open risks on the right. It is its own chunk, loaded when Home is
// drawn, so the first load every page pays stays inside its size budget.
import type { ReactNode } from "react";
import { useCaptureHomeCard } from "../../../capture/use-capture-home-card";
import { useOptionalRegisterClient } from "../../../register/register-session";
import { useDueSoonCard } from "../../../commitments/use-due-soon-card";
import { HomeHeroLine } from "./HomeHeroLine";
import { useOpenRisksCard } from "../../../risks/use-open-risks-card";
import { Card } from "../../../../shared/theme-components/Card";
import { EmptyNote } from "../../../../shared/theme-components/EmptyNote";
import { HomeStats, TypeCountCard, useOrganisationTypeCounts } from "./HomeCounts";
import { HomeRiskCard, HomeRowCard, HomeWaitingCard } from "./HomeRowCards";

/** `children` sit between the stat strip and the two columns: the shortcut tiles. */
export default function HomeBoard({ children }: { children: ReactNode }) {
  const counts = useOrganisationTypeCounts(useOptionalRegisterClient());
  useOpenRisksCard();
  // Before the children render, so the hero part and the card are registered when they first ask (F-021, CR-F021-05).
  useDueSoonCard();
  const waiting = useCaptureHomeCard();
  return (
    <>
      <HomeHeroLine />
      <HomeStats state={counts} />
      {children}
      <div className="home-columns">
        <div className="home-column">
          <HomeRowCard row="needs-attention" />
          {/* Empty until F-016 supplies the table (design-system.md 10). */}
          <Card title="Recent interactions">
            <EmptyNote icon="interactions" text="Your recent interactions with stakeholders will appear here." />
          </Card>
          <HomeRowCard row="due-soon" />
          <HomeRowCard row="recent-changes" />
          {waiting === undefined ? <HomeRowCard row="to-confirm" /> : <HomeWaitingCard load={waiting} />}
        </div>
        <div className="home-column">
          <Card title="Upcoming engagement">
            <EmptyNote icon="interactions" text="Your next meetings with stakeholders will appear here." />
          </Card>
          <Card title="Weekly digest">
            <EmptyNote icon="briefings" text="A weekly summary of what changed will appear here." />
          </Card>
          <TypeCountCard kind="stakeholders" state={counts} />
          <TypeCountCard kind="organisations" state={counts} />
          <HomeRiskCard />
        </div>
      </div>
    </>
  );
}
