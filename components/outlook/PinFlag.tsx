/** A wee flag in a hole, for the hour to aim at. */
export default function PinFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 20" className={className} aria-hidden>
      <path d="M4 19 V1.5" stroke="hsl(var(--foreground))" strokeWidth="2" strokeLinecap="round" />
      <path d="M5 2 L15 5.5 L5 9.5 Z" fill="var(--flag)" />
    </svg>
  );
}
