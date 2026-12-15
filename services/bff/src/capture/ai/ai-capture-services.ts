// F-020 (FR-029; F-018 FR-029): what the AI capture doors need beyond F-018's own, in a file of its own. F-018's door files
// (`api/capture-door-call.ts` and the others) hold only this type's name, so that none of them imports the assistant: capture
// works with no assistant, and a test of F-018 (`tests/system/capture-ai-off.test.ts`) checks that no capture door names it.
import type { AssistantServices } from "../../assistant/ask-route";

export interface AiCaptureServices {
  /** CON-11 and the user's assistant token (F-019). Without it the proposal door answers `not_available` (fail closed). */
  assistant: AssistantServices;
}
