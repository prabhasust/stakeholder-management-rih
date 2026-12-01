// Data-class filtering for FR-004 and FR-016.

export interface DataClassFilterResult<T> {
  value: T;
  omittedFieldNames: string[];
  refused: boolean;
}

export interface DataClassFilterInput<T extends Record<string, unknown>> {
  value: T;
  approvedDataClasses: Record<string, string>;
  targetApprovedDataClasses: string[];
  processingLocation: "Australia" | undefined;
}

/** Drops fields not approved for the target and refuses unknown transfer location. */
export function filterDataClasses<T extends Record<string, unknown>>(
  input: DataClassFilterInput<T>,
): DataClassFilterResult<T> {
  if (input.processingLocation !== "Australia") {
    return { value: {} as T, omittedFieldNames: Object.keys(input.value), refused: true };
  }

  const omittedFieldNames: string[] = [];
  const filtered: Record<string, unknown> = {};
  for (const [fieldName, fieldValue] of Object.entries(input.value)) {
    const dataClass = input.approvedDataClasses[fieldName];
    if (dataClass && input.targetApprovedDataClasses.includes(dataClass)) {
      filtered[fieldName] = fieldValue;
    } else {
      omittedFieldNames.push(fieldName);
    }
  }
  return {
    value: filtered as T,
    omittedFieldNames,
    refused: omittedFieldNames.length > 0,
  };
}

/** Alias for callers that filter a field map directly. */
export function filterDataClassFields<T extends Record<string, unknown>>(
  value: T,
  approvedDataClasses: Record<string, string>,
  targetApprovedDataClasses: string[],
  processingLocation: "Australia" | undefined,
): DataClassFilterResult<T> {
  return filterDataClasses({
    value,
    approvedDataClasses,
    targetApprovedDataClasses,
    processingLocation,
  });
}
