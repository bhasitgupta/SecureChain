const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

/**
 * Ref callback for modal dialogs. Moves focus into the dialog, keeps Tab
 * inside it, and returns focus to the control that opened it on close.
 */
export default function dialogRef(node) {
  if (!node) return undefined;
  const opener = document.activeElement;
  node.focus();

  const onKeyDown = (e) => {
    if (e.key !== 'Tab') return;
    const items = [...node.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
    if (items.length === 0) { e.preventDefault(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === node)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  node.addEventListener('keydown', onKeyDown);
  return () => {
    node.removeEventListener('keydown', onKeyDown);
    if (opener instanceof HTMLElement) opener.focus();
  };
}
