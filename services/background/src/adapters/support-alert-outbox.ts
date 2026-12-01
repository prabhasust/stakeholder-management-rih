// The support alert outbox (FR-005, ADR-003). An alert stays here until CON-13 accepts it, and is
// re-sent under the same alertId, so each held-aside item still gives exactly one alert (SC-002).
import type { AlertDelivery, SupportAlert, SupportAlertSink } from "../domain/ports/support-alert-sink";

interface OutboxEntry {
  alert: SupportAlert;
  accepted: boolean;
}

export class SupportAlertOutbox implements SupportAlertSink {
  private readonly entries = new Map<string, OutboxEntry>();
  private lastDeliveryFailed = false;

  public constructor(private readonly delivery: AlertDelivery) {}

  public async raise(alert: SupportAlert): Promise<void> {
    if (this.entries.has(alert.alertId)) return;
    const entry: OutboxEntry = { alert: { ...alert }, accepted: false };
    this.entries.set(alert.alertId, entry);
    await this.send(entry);
  }

  public async flush(): Promise<void> {
    for (const entry of this.entries.values()) {
      if (!entry.accepted) await this.send(entry);
    }
  }

  public pendingCount(): number {
    return [...this.entries.values()].filter((entry) => !entry.accepted).length;
  }

  public readiness(): "ok" | "circuit-open" {
    return this.lastDeliveryFailed ? "circuit-open" : "ok";
  }

  private async send(entry: OutboxEntry): Promise<void> {
    try {
      const result = await this.delivery.deliver(entry.alert);
      entry.accepted = result.status === "accepted";
      this.lastDeliveryFailed = !entry.accepted;
    } catch {
      this.lastDeliveryFailed = true;
    }
  }
}
