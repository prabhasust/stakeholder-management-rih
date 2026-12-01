// A notification sink that keeps intents in memory and sends nothing anywhere (FR-007, NFR-001).
// F-012 has no way to message a person: delivery to hub users arrives with the features that need it (F-036 checks the whole).
import type { NotificationIntent, NotificationSink } from "../domain/ports/notification-sink";

export class InMemoryNotificationSink implements NotificationSink {
  public readonly delivered: NotificationIntent[] = [];

  public async deliver(intent: NotificationIntent): Promise<void> {
    this.delivered.push({ text: intent.text, recipients: [...intent.recipients] });
  }
}
