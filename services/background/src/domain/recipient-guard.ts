// Recipient guard: a job may tell hub users only (FR-007, NFR-001, D20, D-B1, FS-AIG-05, BRU-12).
// It returns the recipients who may be told and a count of the rest. It never returns, stores or logs who was
// refused, and it refuses everyone when the hub-user list cannot be read (fails closed).
import type { HubUserDirectory } from "./ports/hub-user-directory";

export interface GuardedRecipients {
  /** Hub users only. Class `general-personal`; handed to the notification port and nowhere else. */
  allowed: string[];
  refusedCount: number;
}

export class RecipientGuard {
  public constructor(private readonly directory: HubUserDirectory) {}

  public async check(recipients: readonly string[]): Promise<GuardedRecipients> {
    const allowed: string[] = [];
    for (const recipient of recipients) {
      if (await this.isHubUser(recipient)) allowed.push(recipient);
    }
    return { allowed, refusedCount: recipients.length - allowed.length };
  }

  private async isHubUser(recipient: string): Promise<boolean> {
    try {
      return await this.directory.isHubUser(recipient);
    } catch {
      return false;
    }
  }
}
