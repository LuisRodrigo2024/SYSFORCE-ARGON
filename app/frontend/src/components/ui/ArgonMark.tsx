/** Original folded summit mark. Decorative: its parent supplies the accessible name. */
export function ArgonMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <path d="M24 3 45 40H32L24 25 16 40H3L24 3Z" fill="currentColor" />
      <path d="m24 3 8 37-8-15-8 15L24 3Z" fill="#8b8b8b" />
      <path d="m24 3 8 37h13L24 3Z" fill="#d7d7d7" />
      <path d="m24 25-8 15h16l-8-15Z" fill="#fff" />
    </svg>
  );
}
