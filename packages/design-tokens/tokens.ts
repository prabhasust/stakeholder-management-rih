// The FS §9.2 design tokens, in three value sets (F-010 FR-017, FR-018).
// Every value is a PLACEHOLDER: neutral greys and one blue-grey accent, taken from no organisation's brand (FS §9.1
// caution 1). The client's real values arrive later as profile settings (shell.theme), never as a code change.
// The web app applies these as CSS custom properties; F-027 reuses the same package for the Power BI theme.
// The shape matches specs/010-web-app-shell/contracts/design-tokens.schema.json.

export const TOKEN_NAMES = [
  "color.brand.primary",
  "color.brand.dark",
  "color.brand.onPrimary",
  "color.surface",
  "color.surface.alt",
  "color.text",
  "color.text.muted",
  "color.link",
  "color.status.good",
  "color.status.steady",
  "color.status.cooling",
  "color.status.risk",
  "color.alert.overdue",
  "color.ai",
  "font.family",
  "font.size.body",
  "radius.card",
  "space.unit",
  "button.primary.case",
] as const;

export type TokenName = (typeof TOKEN_NAMES)[number];

/** `light` is the default; `dark` and `contrast` are the Teams themes (FR-028). */
export type TokenSetName = "light" | "dark" | "contrast";
export const TOKEN_SET_NAMES: readonly TokenSetName[] = ["light", "dark", "contrast"];

export interface TokenEntry {
  value: string;
  /** True until the design lead records the client's brand value (FR-018, OI-03). */
  placeholder: boolean;
}

export type TokenSetValues = Record<TokenName, TokenEntry>;

/** Overrides for one value set: only token names, only the values `isSafeTokenValue` accepts. */
export type TokenOverrides = Partial<Record<string, string>>;

const placeholder = (value: string): TokenEntry => ({ value, placeholder: true });

/** The five tokens that are not colours are the same in every set. */
const SHARED = {
  "font.family": placeholder('system-ui, "Segoe UI"'),
  "font.size.body": placeholder("15px"),
  "radius.card": placeholder("8px"),
  "space.unit": placeholder("8px"),
  "button.primary.case": placeholder("uppercase"),
} as const;

const light: TokenSetValues = {
  "color.brand.primary": placeholder("#3F5B73"),
  "color.brand.dark": placeholder("#2B3F50"),
  "color.brand.onPrimary": placeholder("#FFFFFF"),
  "color.surface": placeholder("#FFFFFF"),
  "color.surface.alt": placeholder("#F2F4F6"),
  "color.text": placeholder("#1F2933"),
  "color.text.muted": placeholder("#52606D"),
  "color.link": placeholder("#1F5FA8"),
  "color.status.good": placeholder("#2E7D32"),
  "color.status.steady": placeholder("#546E7A"),
  "color.status.cooling": placeholder("#B26A00"),
  "color.status.risk": placeholder("#B3261E"),
  "color.alert.overdue": placeholder("#8E1B1B"),
  "color.ai": placeholder("#5B4B9A"),
  ...SHARED,
};

const dark: TokenSetValues = {
  "color.brand.primary": placeholder("#8FB3D1"),
  "color.brand.dark": placeholder("#6F97B8"),
  "color.brand.onPrimary": placeholder("#0F1A24"),
  "color.surface": placeholder("#1B1F23"),
  "color.surface.alt": placeholder("#262C33"),
  "color.text": placeholder("#F1F3F5"),
  "color.text.muted": placeholder("#B8C1CA"),
  "color.link": placeholder("#7DB3E8"),
  "color.status.good": placeholder("#6FCF74"),
  "color.status.steady": placeholder("#9DB4C0"),
  "color.status.cooling": placeholder("#F2B35A"),
  "color.status.risk": placeholder("#FF8A80"),
  "color.alert.overdue": placeholder("#FF9E9E"),
  "color.ai": placeholder("#B8A9F0"),
  ...SHARED,
};

const contrast: TokenSetValues = {
  "color.brand.primary": placeholder("#FFFF66"),
  "color.brand.dark": placeholder("#FFD400"),
  "color.brand.onPrimary": placeholder("#000000"),
  "color.surface": placeholder("#000000"),
  "color.surface.alt": placeholder("#0A0A0A"),
  "color.text": placeholder("#FFFFFF"),
  "color.text.muted": placeholder("#E6E6E6"),
  "color.link": placeholder("#8CD9FF"),
  "color.status.good": placeholder("#66FF8C"),
  "color.status.steady": placeholder("#CCE0F5"),
  "color.status.cooling": placeholder("#FFC857"),
  "color.status.risk": placeholder("#FF9494"),
  "color.alert.overdue": placeholder("#FFB3B3"),
  "color.ai": placeholder("#D9CCFF"),
  ...SHARED,
};

export const DESIGN_TOKENS = {
  tokenSetVersion: "1.0.0",
  valueStatusNote: "Placeholder values, not a brand (FS §9.1 caution 1). Replaced by the client's values as settings.",
  sets: { light, dark, contrast } as Record<TokenSetName, TokenSetValues>,
} as const;

const HEX_COLOUR = /^#[0-9A-Fa-f]{6}$/;

/** What a profile may set each token to. Mirrors the profile schema's `tokenOverrides`; the apply step checks it again (T-08). */
const SAFE_VALUE: Record<"font.family" | "font.size.body" | "radius.card" | "space.unit" | "button.primary.case", RegExp> = {
  "font.family": /^[A-Za-z0-9 ,'-]{1,120}$/,
  "font.size.body": /^1[4-6]px$/,
  "radius.card": /^[0-9]{1,2}px$/,
  "space.unit": /^8px$/,
  "button.primary.case": /^uppercase$/,
};

export function isTokenName(name: string): name is TokenName {
  return (TOKEN_NAMES as readonly string[]).includes(name);
}

/** True when `value` is safe to set as the token `name`: a six-digit hex for a colour, a strict pattern for the rest. */
export function isSafeTokenValue(name: string, value: unknown): boolean {
  if (typeof value !== "string" || !isTokenName(name)) return false;
  if (name.startsWith("color.")) return HEX_COLOUR.test(value);
  return SAFE_VALUE[name as keyof typeof SAFE_VALUE].test(value);
}
