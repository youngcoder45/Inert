interface BrandMarkProps {
  className?: string;
}

/** Compact mark: two linked card anchors on the dot grid. */
export default function BrandMark({ className = '' }: BrandMarkProps) {
  return (
    <span
      className={`relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-surface ${className}`}
      aria-hidden="true"
    >
      <span className="dot-grid absolute inset-0 opacity-70" />
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--color-signal)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 7h16M4 17h16" strokeOpacity="0.35" />
        <circle cx="9" cy="7" r="2.4" fill="var(--color-signal)" stroke="none" />
        <circle cx="15" cy="17" r="2.4" fill="var(--color-velocity)" stroke="none" />
        <path d="M11 7h4M9 17h4" strokeOpacity="0.7" />
      </svg>
    </span>
  );
}
