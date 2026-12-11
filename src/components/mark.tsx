export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 font-sans text-[15px] leading-[18px] font-semibold tracking-[-0.02em] text-foreground ${className ?? ""}`}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3 shrink-0">
        <path
          fill="var(--color-primary)"
          fillRule="evenodd"
          d="M0 0h16v16H0zM2 2v12h12V2zM4 4h8v8H4z"
        />
      </svg>
      UI Arcade
    </span>
  );
}
