// F-025 T065 (FR-009, FR-011, FS-PRI-02): the priority order. A stakeholder's weighted sum is each weight times the
// matching score of its latest assessment, added up. The sum is a whole number and is only used to order: it is never
// returned (data-model.md section 2). It orders the same as the weighted average, because the total weight is the same
// for everyone. Ties break by display name (en-AU), then by id, so the order never depends on how the store answered.

export interface PriorityWeights { power: number; proximity: number; interest: number; urgency: number }

/** A stakeholder with the four scores of its latest assessment. */
export interface Scored { id: string; name: string; power: number; proximity: number; interest: number; urgency: number }

export const weightedSumOf = (weights: PriorityWeights, scores: Scored): number =>
  weights.power * scores.power + weights.proximity * scores.proximity + weights.interest * scores.interest + weights.urgency * scores.urgency;

/** A copy of the list in priority order, each with its 1-based position. The list given is not changed. */
export function inPriorityOrder<Item extends Scored>(weights: PriorityWeights, items: readonly Item[]): Array<Item & { position: number }> {
  const sums = new Map(items.map((item) => [item.id, weightedSumOf(weights, item)]));
  return [...items]
    .sort((a, b) => sums.get(b.id)! - sums.get(a.id)! || a.name.localeCompare(b.name, "en-AU") || a.id.localeCompare(b.id))
    .map((item, index) => ({ ...item, position: index + 1 }));
}
