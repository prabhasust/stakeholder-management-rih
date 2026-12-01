// What the sign-in screens need from outside: the settings, the one sign-in client and the backend client.
// Passed in, so a test can give fakes and the app gives the real ones.
import type { BffClient } from "../../shared/api/bff-client";
import type { WebSettings } from "../../shared/config/web-settings";
import type { SignInClient } from "../../shared/direct/msal-client";

export interface AppDeps {
  settings: WebSettings;
  client: SignInClient;
  bff: BffClient;
}
