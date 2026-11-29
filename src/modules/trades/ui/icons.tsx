// Lucide icon used by the trade pack screens (brand guideline: one icon set, Lucide). Inlined so no icon library is added;
// modules on the same level do not share UI files, so each keeps its own copy.

/** "Back" in an RTL interface: Lucide chevron-left turned around, as in the design. */
export function BackIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable={false}
      style={{ transform: 'rotate(180deg)' }}
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}
