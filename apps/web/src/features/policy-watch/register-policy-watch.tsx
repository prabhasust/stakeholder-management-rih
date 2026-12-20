// Registers the Policy watch page and its linked sections when this file is first loaded. The shell fetches it just after it is shown (as it
// does the command palette), so none of it is in the app's first load (F-010's budget; F-045 pr feedback 3). Loaded once, so it registers once.
import { registerPolicyWatch } from "./policy-watch-registrations";

registerPolicyWatch();
