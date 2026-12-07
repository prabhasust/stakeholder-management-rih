// The skeleton of F-050 FR-013 and FR-014 (NFR-UX-10): a quiet placeholder with the shape of what is coming, marked busy,
// announcing "Loading…" politely, and reserving the content's height (rows × the row height token) so the page does not jump
// when the data arrives. There is no shimmer: the blocks are still, and the motion file would stop any movement anyway.
import type { CSSProperties } from "react";
import "./primitives.css";

export type SkeletonShape = "list" | "card" | "header";

interface SkeletonProps {
  shape: SkeletonShape;
  /** How many rows of content it stands for; the reserved height is this many rows. */
  rows: number;
}

export function Skeleton({ shape, rows }: SkeletonProps) {
  const reserved = { "--size-skeleton-rows": rows } as CSSProperties;
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="skeleton" data-testid="skeleton" data-shape={shape} style={reserved}>
      {Array.from({ length: shape === "header" ? 2 : rows }, (_, index) => <span key={index} className="skeleton-block" data-skeleton-block />)}
      <span className="visually-hidden">Loading…</span>
    </div>
  );
}
