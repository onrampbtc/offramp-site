import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { MOON } from "@/components/Logo";

/**
 * Shared Open Graph card for offrampgold.com, in the Estate look:
 * the front page's black, white serif, the engraved moon and label in gilt.
 * Used by the route-level opengraph-image files and /api/og.
 */

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const GROUND = "#0C0B0A";
const INK = "#FFFFFF";
const INK_DIM = "#C9C4BA";
const GILT = "#E3C188";
const RULE = "#4A4640";

async function loadFonts() {
  const dir = path.join(process.cwd(), "src/assets/fonts");
  const [regular, semibold, aileron] = await Promise.all([
    readFile(path.join(dir, "SourceSerif4-Regular.ttf")),
    readFile(path.join(dir, "SourceSerif4-SemiBold.ttf")),
    readFile(path.join(dir, "Aileron-Bold.otf")),
  ]);
  return [
    { name: "Source Serif 4", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Source Serif 4", data: semibold, weight: 600 as const, style: "normal" as const },
    { name: "Aileron", data: aileron, weight: 700 as const, style: "normal" as const },
  ];
}

export async function renderOgCard({
  kicker,
  headline,
}: {
  kicker?: string;
  headline: string;
}) {
  const fonts = await loadFonts();
  const long = headline.length > 72;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: GROUND,
          padding: "64px 76px 56px",
          fontFamily: '"Source Serif 4"',
        }}
      >
        {/* Wordmark row */}
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <svg width="64" height="64" viewBox="0 0 64 64">
            <path fill={GILT} d={MOON} />
          </svg>
          <div style={{ display: "flex", color: INK, fontFamily: "Aileron", fontSize: 50, fontWeight: 700, letterSpacing: "-0.03em", marginLeft: -8 }}>
            Offramp
          </div>
          <div style={{ display: "flex", flex: 1, height: 1, backgroundColor: RULE }} />
        </div>

        {/* Headline block */}
        <div style={{ display: "flex", flexDirection: "column", gap: 26, maxWidth: 980 }}>
          {kicker ? (
            <div
              style={{
                display: "flex",
                color: GILT,
                fontSize: 24,
                fontWeight: 400,
                letterSpacing: "0.12em",
              }}
            >
              {kicker.toUpperCase()}
            </div>
          ) : null}
          <div
            style={{
              display: "flex",
              color: INK,
              fontSize: long ? 62 : 78,
              fontWeight: 400,
              lineHeight: 1.16,
              letterSpacing: "-0.02em",
            }}
          >
            {headline}
          </div>
        </div>

        {/* Footer row */}
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ display: "flex", width: 44, height: 1, backgroundColor: GILT }} />
          <div
            style={{
              display: "flex",
              color: INK_DIM,
              fontSize: 21,
              letterSpacing: "0.12em",
            }}
          >
            OFFRAMPGOLD.COM
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts }
  );
}
