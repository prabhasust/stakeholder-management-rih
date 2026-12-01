// Port: who is a hub user. A recipient who is not on the list is refused (FR-007, D-B1).
export interface HubUserDirectory {
  /** Rejects when the list cannot be read; the guard then refuses every recipient (fails closed). */
  isHubUser(recipient: string): Promise<boolean>;
}
