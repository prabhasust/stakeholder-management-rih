// The Tokens section of the style guide (F-050 FR-002, FR-045, UI-81): every token of the chosen value set with its name, its
// value and its tier. Base values come from the base file; a semantic value from the set; a component token has the value of
// the semantic token it refers to. A colour value also gets a swatch, so the table can be read at a glance.
import { BASE_TOKENS, baseValue } from "../../../../../../packages/design-tokens/base";
import { COMPONENT_TOKENS, DESIGN_TOKENS, SEMANTIC_TOKEN_NAMES, type TokenSetName } from "../../../../../../packages/design-tokens";

interface TokenRowData {
  name: string;
  tier: "base" | "semantic" | "component";
  value: string;
}

/** Every token of one set, base first, then semantic, then component. */
export function tokenRowsOf(set: TokenSetName): TokenRowData[] {
  return [
    ...Object.keys(BASE_TOKENS).map((name) => ({ name, tier: "base" as const, value: baseValue(name as keyof typeof BASE_TOKENS, set) })),
    ...SEMANTIC_TOKEN_NAMES.map((name) => ({ name, tier: "semantic" as const, value: DESIGN_TOKENS.sets[set][name].value })),
    ...Object.entries(COMPONENT_TOKENS).map(([name, { ref }]) => ({ name, tier: "component" as const, value: DESIGN_TOKENS.sets[set][ref].value })),
  ];
}

const IS_COLOUR = /^#[0-9A-Fa-f]{6}$/;

export function TokensSection({ set }: { set: TokenSetName }) {
  return (
    <section aria-labelledby="style-guide-tokens" data-testid="section-tokens">
      <h2 id="style-guide-tokens">Tokens</h2>
      <p>Every token of the chosen set, with its tier. The values are placeholders, not a brand.</p>
      <table className="list-table style-guide-tokens">
        <caption className="visually-hidden">Tokens in the {set} set</caption>
        <thead>
          <tr><th scope="col">Name</th><th scope="col">Value</th><th scope="col">Tier</th></tr>
        </thead>
        <tbody>
          {tokenRowsOf(set).map((row) => (
            <tr key={row.name} data-testid="token-row" data-token={row.name} data-tier={row.tier}>
              <th scope="row" data-testid="token-name">{row.name}</th>
              <td>
                {IS_COLOUR.test(row.value) && <span className="style-guide-swatch" style={{ background: row.value }} aria-hidden="true" />}
                <span data-testid="token-value">{row.value}</span>
              </td>
              <td data-testid="token-tier">{row.tier}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
