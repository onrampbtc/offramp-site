/*
  Offramp wordmark: a double ring with an O, and the name in Aileron Bold.
  Aileron is used here and nowhere else.
*/

export function Seal({ size = 26, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={`shrink-0 ${className}`}>
      <circle cx="32" cy="32" r="30" fill="none" stroke="var(--seal, #5A1F24)" strokeWidth="2.4" />
      <circle cx="32" cy="32" r="24" fill="none" stroke="var(--seal, #5A1F24)" strokeWidth="1" opacity="0.55" />
      <circle cx="32" cy="32" r="9.5" fill="none" stroke="currentColor" strokeWidth="5" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={className}
      style={{ fontFamily: 'var(--font-aileron), "Helvetica Neue", Arial, sans-serif', fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1 }}
    >
      Offramp
    </span>
  );
}

export function Lockup({ textClass = "text-[1.625rem]" }: { sealSize?: number; textClass?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Seal />
      <Wordmark className={textClass} />
    </span>
  );
}
