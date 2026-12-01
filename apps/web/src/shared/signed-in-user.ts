// The signed-in user as the backend returns it, from the generated contract types.
// Kept outside shared/api/ so a render-only component can name the type without importing an api module.
import type { components } from "./api/bff-types";

export type SignedInUser = components["schemas"]["SignedInUser"];
