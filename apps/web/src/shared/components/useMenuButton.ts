// The keyboard behaviour of a button that opens a short menu (F-027 FR-025): focus moves into the menu when it opens,
// the arrow keys move through it, Escape closes it and gives focus back to the button, and Tab leaves it.
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

const MENU_ITEMS = '[role^="menuitem"]';

export function useMenuButton() {
  const [isOpen, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  // On open, focus moves to the first choice, so the keyboard can use the menu at once.
  useEffect(() => {
    if (isOpen) menuRef.current?.querySelector<HTMLElement>(MENU_ITEMS)?.focus();
  }, [isOpen]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") return close();
    // Tab leaves the menu as it would any control; the menu closes behind it.
    if (event.key === "Tab") return setOpen(false);
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>(MENU_ITEMS) ?? []);
    const step = event.key === "ArrowDown" ? 1 : -1;
    items[(items.indexOf(document.activeElement as HTMLElement) + step + items.length) % items.length]?.focus();
  };

  return { isOpen, toggle: () => setOpen(!isOpen), close, buttonRef, menuRef, onKeyDown };
}
