// The web app's entry (FR-001, FR-002): builds the one sign-in client and the backend client, then renders the app.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { createBffClient } from "./shared/api/bff-client";
import { readWebSettings } from "./shared/config/web-settings";
import { createSignInClient } from "./shared/direct/msal-client";
import "./shared/design-tokens.css";

async function start(): Promise<void> {
  const settings = readWebSettings();
  const client = await createSignInClient(settings);
  const bff = createBffClient({ getToken: client.getToken, onRefused: client.clearCache });
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App deps={{ settings, client, bff }} />
    </StrictMode>,
  );
}

void start();
