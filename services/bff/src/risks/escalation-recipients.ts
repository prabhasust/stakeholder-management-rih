// F-023 T062 (FR-014): who an escalation tells. Being a contact grants nothing: a contact who may not open the risk,
// or is no longer a hub user, is left out and only counted.
export interface Recipients {
  recipients: string[];
  notNotifiedCount: number;
  noContactsSet: boolean;
}

/**
 * @param contacts the hub user ids set for the level
 * @param mayOpen whether that user may open the risk, judged on their own access
 */
export function recipientsOf(contacts: readonly string[], mayOpen: (hubUserId: string) => boolean): Recipients {
  const recipients = contacts.filter(mayOpen);
  return { recipients, notNotifiedCount: contacts.length - recipients.length, noContactsSet: contacts.length === 0 };
}
