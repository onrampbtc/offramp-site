/*
  The Offramp logo: an engraved moon, and the name in Aileron Bold.
  The moon is one crescent cut into seven lines, the way a banknote or a coin is
  engraved. All lines are exact arcs on a 64 grid (circle r30, cut r24).
  Under 20px use MOON_SMALL: five heavier lines, so they don't close up.
  Colour comes from --seal: oxblood on paper, gilt on black.
  Master files: Brain, reports/2026-12-30-logo/final. Aileron is used here and nowhere else.
*/

export const MOON =
  "M30.05 2.06A24 24 0 0 0 25.33 7.81H14.26A30 30 0 0 1 30.05 2.06ZM10.54 11.03H23.74A24 24 0 0 0 22.21 16.84H6.11A30 30 0 0 1 10.54 11.03ZM4.48 20.06H22A24 24 0 0 0 22.73 25.87H2.63A30 30 0 0 1 4.48 20.06ZM2.14 29.1H23.79A24 24 0 0 0 27.19 34.9H2.14A30 30 0 0 1 2.14 29.1ZM2.63 38.13H30.27A24 24 0 0 0 44.24 43.94H4.48A30 30 0 0 1 2.63 38.13ZM61.29 38.5A30 30 0 0 1 59.52 43.94H47.76A24 24 0 0 0 61.29 38.5ZM6.11 47.16H57.89A30 30 0 0 1 53.46 52.97H10.54A30 30 0 0 1 6.11 47.16ZM14.26 56.19H49.74A30 30 0 0 1 32 62A30 30 0 0 1 14.26 56.19Z";

export const MOON_SMALL =
  "M30.05 2.06A24 24 0 0 0 23.93 10.57H11A30 30 0 0 1 30.05 2.06ZM7.38 14.86H22.56A24 24 0 0 0 22.25 23.43H3.25A30 30 0 0 1 7.38 14.86ZM2.31 27.71H23.27A24 24 0 0 0 28.37 36.29H2.31A30 30 0 0 1 2.31 27.71ZM3.25 40.57H33.64A24 24 0 0 0 58.36 40.57H60.75A30 30 0 0 1 56.62 49.14H7.38A30 30 0 0 1 3.25 40.57ZM11 53.43H53A30 30 0 0 1 32 62A30 30 0 0 1 11 53.43Z";

export function Moon({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path fill="var(--seal, #5A1F24)" d={size < 20 ? MOON_SMALL : MOON} />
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

export function Lockup({ textClass = "text-[1.625rem]" }: { textClass?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Moon />
      <Wordmark className={textClass} />
    </span>
  );
}
