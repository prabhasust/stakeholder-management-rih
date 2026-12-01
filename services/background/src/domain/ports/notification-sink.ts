// Port: where a job's notification goes. There is no port that sends outside the client (FR-007, NFR-001).
export interface NotificationIntent {
  /** Class `general` text for the synthetic test job. Never logged. */
  text: string;
  /** Hub users only, after the recipient guard (class `general-personal`). Never logged. */
  recipients: string[];
}

export interface NotificationSink {
  deliver(intent: NotificationIntent): Promise<void>;
}
