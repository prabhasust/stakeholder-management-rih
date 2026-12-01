// Port: the time. Tests pass a fake clock so schedules and retry waits need no real waiting.
export interface Clock {
  now(): Date;
  /** Waits; a fake clock moves its time forward instead of sleeping. */
  wait(milliseconds: number): Promise<void>;
}
