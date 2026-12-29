/**
 * Offramp wordmark. The house system uses a text wordmark set in Aileron,
 * with no seal and no serif. Seal and Lockup are kept as names so older
 * imports keep working; both render plain house shapes.
 */

export function Seal({ size = 24, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="14" fill="#0E1A2B" />
      <circle cx="32" cy="32" r="15" fill="none" stroke="#FFFFFF" strokeWidth="7" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`font-display font-bold text-ink ${className}`}
      style={{ letterSpacing: "-0.01em" }}
    >
      Offramp
    </span>
  );
}

export function Lockup({ textClass = "text-[1.3125rem]" }: { sealSize?: number; textClass?: string }) {
  return <Wordmark className={textClass} />;
}
