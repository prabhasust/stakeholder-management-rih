// Where the user is in a short task of fixed steps (F-018; design-system.md 12.3, 12.5). The done step shows a tick,
// the current step is filled and marked `aria-current`, and each says its state in words for screen readers.
import { Icon } from "../components/Icon";
import "./theme-components.css";

interface StepperProps {
  steps: readonly string[];
  /** The position of the current step, from 0. The steps before it are done. */
  current: number;
}

export function Stepper({ steps, current }: StepperProps) {
  return (
    <ol className="stepper" aria-label="Steps">
      {steps.map((step, index) => (
        <li key={step} className={index === current ? "step step-current" : "step"} aria-current={index === current ? "step" : undefined}>
          <span className="step-mark" aria-hidden="true">{index < current ? <Icon name="good" /> : index + 1}</span>
          {step}
          {index < current && <span className="visually-hidden"> (done)</span>}
        </li>
      ))}
    </ol>
  );
}
