// The real clock. Tests use a fake one.
import type { Clock } from "../domain/ports/clock";

export const systemClock: Clock = {
  now: () => new Date(),
  wait: (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
};
