/** The site's line icons, drawn at one weight. Decorative: the words beside them carry the meaning. */
const PATHS = {
  arrow: "M3 12h17m-7-7 7 7-7 7",
  up: "M5 19 19 5M6 5h13v13",
  back: "M21 12H4m7-7-7 7 7 7",
  camera: "M3 7h4l2-3h6l2 3h4q1 0 1 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 1-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z",
  phone:
    "M5.4 3h2c.7 0 1 .4 1.2 1l1.2 4c.2.6 0 1-.4 1.4l-1.6 1.5c1.1 2.4 3 4.2 5.3 5.3l1.5-1.6c.4-.4.8-.6 1.4-.4l4 1.2c.7.2 1 .6 1 1.3v2.2c0 1.3-1 2.3-2.4 2.1C10.3 20 4 13.7 3 5.4 2.8 4 4 3 5.4 3Z",
  text: "M4 4.5h16q1 0 1 1v11q0 1-1 1h-9l-5 4v-4H4q-1 0-1-1v-11q0-1 1-1ZM8 9.5h8M8 13h5",
  person: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21c.6-4.4 3.600-6.500 8-6.500s7.400 2.100 8 6.500",
  mail: "M3 5.500h18v13H3zM3.500 6l8.500 7 8.500-7",
  calendar: "M4 5.500h16v15H4zM4 10h16M8.500 3v4.500M15.500 3v4.500",
  plus: "M12 4v16M4 12h16",
  ask: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9.4 9.6c.2-1.5 1.200-2.300 2.700-2.300 1.500 0 2.600.9 2.600 2.300 0 1.900-2.600 2-2.600 3.900M12.050 16.300v.3",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg className={`ico ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
