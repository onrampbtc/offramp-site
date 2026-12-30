import { ImageResponse } from "next/og";
import { MOON } from "@/components/Logo";

// Apple touch icon: the engraved moon on oxblood, matching src/app/icon.svg.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#5A1F24" }}>
        <svg width="118" height="118" viewBox="0 0 64 64">
          <path fill="#F0D7A8" d={MOON} />
        </svg>
      </div>
    ),
    size
  );
}
