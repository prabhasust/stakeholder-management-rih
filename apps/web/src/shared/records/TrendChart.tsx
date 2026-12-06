// The trend chart of a grouped section (F-050 FR-058, UI-26): a small line over time, drawn as inline SVG with no chart
// library. It is an image with a label, and a visually hidden table holds the same values, so a person who cannot see the
// line, or the colour, reads the same numbers. Its colour comes from the chart tokens through the `trend-line` class.
import "./records.css";

export interface TrendPoint {
  period: string;
  count: number;
}

interface TrendChartProps {
  label: string;
  points: readonly TrendPoint[];
}

// The drawing's own coordinate space; the stylesheet sizes the SVG on the page, so these are not lengths.
const WIDTH = 240;
const HEIGHT = 80;
const MARGIN = 8;

/** Where each point sits: spread along the width, with the largest count at the top. */
function placed(points: readonly TrendPoint[]): Array<{ x: number; y: number }> {
  const most = Math.max(1, ...points.map((point) => point.count));
  const step = points.length > 1 ? (WIDTH - 2 * MARGIN) / (points.length - 1) : 0;
  return points.map((point, index) => ({
    x: MARGIN + index * step,
    y: HEIGHT - MARGIN - (point.count / most) * (HEIGHT - 2 * MARGIN),
  }));
}

export function TrendChart({ label, points }: TrendChartProps) {
  if (points.length === 0) return null;
  const spots = placed(points);
  return (
    <figure className="trend-chart">
      <svg role="img" aria-label={label} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="trend-svg">
        <polyline className="trend-line" fill="none" points={spots.map((spot) => `${spot.x},${spot.y}`).join(" ")} />
        {spots.map((spot, index) => <circle key={points[index].period} className="trend-dot" cx={spot.x} cy={spot.y} r={3} />)}
      </svg>
      <div className="visually-hidden">
        <table aria-label={label}>
          <thead><tr><th scope="col">Period</th><th scope="col">Count</th></tr></thead>
          <tbody>
            {points.map((point) => <tr key={point.period}><th scope="row">{point.period}</th><td>{point.count}</td></tr>)}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
