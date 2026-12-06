// The web app's entry (FR-001, FR-002): builds the one sign-in client and the backend client, then renders the app.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { createBffClient } from "./shared/api/bff-client";
import { readWebSettings } from "./shared/config/web-settings";
import { createSignInClient } from "./shared/direct/msal-client";
import { readTeamsHost, type ShellTheme } from "./shared/shell/teams-host";
import { applyTokens } from "./shared/theme/apply-tokens";
import "./shared/theme/layout.css";
import "./shared/theme/base.css";
import "./shared/theme/component-tokens.css";
import "./shared/theme/motion.css";
import "./shared/theme/density.css";
import "./shared/shell/shell.css";

// The Teams `theme` value names a token set; outside Teams the light set is used (F-010 FR-028, contracts/shell-ui.md 5).
const TOKEN_SET_FOR_THEME = { default: "light", dark: "dark", contrast: "contrast" } as const satisfies Record<ShellTheme, string>;

async function start(): Promise<void> {
  const settings = readWebSettings();
  // Before the first render, so no page is ever shown without its colours (F-010 FR-017).
  const { theme } = readTeamsHost(window.location.search);
  applyTokens(TOKEN_SET_FOR_THEME[theme], settings.shell.theme);
  const client = await createSignInClient(settings);
  const bff = createBffClient({ getToken: client.getToken, onRefused: client.clearCache });
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App deps={{ settings, client, bff }} />
    </StrictMode>,
  );
}

void start();
