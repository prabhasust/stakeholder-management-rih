// A button that shows only an icon; its accessible name and tooltip say what it does (design-system.md 3 and 8).
import type { Ref } from "react";
import { Icon } from "../components/Icon";
import type { IconName } from "../components/icon-name";
import "./theme-components.css";

interface IconButtonProps {
  label: string;
  icon: IconName;
  onClick: () => void;
  className?: string;
  buttonRef?: Ref<HTMLButtonElement>;
  testId?: string;
}

export function IconButton({ label, icon, onClick, className, buttonRef, testId }: IconButtonProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={className === undefined ? "button-icon" : `button-icon ${className}`}
      aria-label={label}
      title={label}
      data-testid={testId}
      onClick={onClick}
    >
      <Icon name={icon} />
    </button>
  );
}
