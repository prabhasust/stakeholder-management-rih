/** The hub's clock (decision D-CLK). Rules ask this port for the time, so tests can move it. */
export interface Clock {
  now(): Date;
}
