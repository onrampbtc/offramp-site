import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Shared Open Graph card for offrampgold.com, in the Estate look:
 * limestone ground, charcoal serif, oxblood mark, bronze label.
 * Used by the route-level opengraph-image files and /api/og.
 */

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const GROUND = "#EAE3D5";
const INK = "#1D1B18";
const INK_DIM = "#5A554C";
const BRONZE = "#775830";
const OXBLOOD = "#5A1F24";
const RULE = "#C4B79F";

async function loadFonts() {
  const dir = path.join(process.cwd(), "src/assets/fonts");
  const [regular, semibold] = await Promise.all([
    readFile(path.join(dir, "SourceSerif4-Regular.ttf")),
    readFile(path.join(dir, "SourceSerif4-SemiBold.ttf")),
  ]);
  return [
    { name: "Source Serif 4", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Source Serif 4", data: semibold, weight: 600 as const, style: "normal" as const },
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
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 58,
              height: 58,
              borderRadius: 29,
              border: `2px solid ${OXBLOOD}`,
              color: INK,
              fontSize: 32,
              fontWeight: 600,
            }}
          >
            O
          </div>
          <div style={{ display: "flex", color: INK, fontSize: 40, fontWeight: 600, letterSpacing: "0.01em" }}>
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
                color: BRONZE,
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
          <div style={{ display: "flex", width: 44, height: 1, backgroundColor: OXBLOOD }} />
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
