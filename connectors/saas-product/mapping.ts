// Between the hub's field names and the product's (FR-003). The product's names are used nowhere else.
import type { FilteredFields, SaasRecord } from "../../packages/saas-domain/types";

/** A record as the product's contract gives it. */
export interface ProductRecord {
  id: string;
  subject: string;
  occursOn: string;
  contactRef: string;
  modifiedAt: string;
}

export function toSaasRecord(record: ProductRecord): SaasRecord {
  return {
    productId: record.id,
    title: record.subject,
    date: record.occursOn,
    linkedStakeholderRef: record.contactRef,
    changedAt: record.modifiedAt,
  };
}

/** The offer holds only what the filter kept. The linked stakeholder reference has no product field here. */
export function toRecordOffer(kept: FilteredFields): Record<string, unknown> {
  return {
    ...(kept.title === undefined ? {} : { subject: kept.title }),
    ...(kept.date === undefined ? {} : { occursOn: kept.date }),
    ...(kept.customFields === undefined ? {} : { customFields: kept.customFields }),
  };
}
