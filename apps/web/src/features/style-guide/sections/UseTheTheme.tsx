// The "Use the theme" section of the style guide (F-051 FR-058): how a new screen is composed, drawn with the shared
// parts themselves. It sits inside the page's preview, so the value set and spacing controls change it too. Every
// example word comes from the theme sample.
import { StatusPill } from "../../../shared/components/StatusPill";
import { Card, type RecordKind } from "../../../shared/theme-components/Card";
import { CountBars } from "../../../shared/theme-components/CountBars";
import { Page } from "../../../shared/theme-components/Page";
import type { StatusTone } from "../../../shared/components/status-tones";
import { THEME_SAMPLE } from "../style-guide-sample";

export function UseTheTheme() {
  const { cards, chips, donut } = THEME_SAMPLE;
  return (
    <section aria-labelledby="style-guide-theme" data-testid="section-theme">
      <h2 id="style-guide-theme">Use the theme</h2>
      <p>Build a screen from <code>Page</code> and <code>Card</code>. A card’s heading is a <code>SectionTitle</code>.</p>
      <Page>
        {cards.map((card) => (
          <Card key={card.title} title={card.title} kind={card.kind as RecordKind | undefined}>
            <p>{card.body}</p>
          </Card>
        ))}
        <Card title={donut.title}>
          <CountBars groups={donut.groups} total={donut.total} />
        </Card>
        <ul className="style-guide-row">
          {chips.map((chip) => <li key={chip.word}><StatusPill tone={chip.tone as StatusTone} word={chip.word} /></li>)}
        </ul>
      </Page>
    </section>
  );
}
