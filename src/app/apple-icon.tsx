import { ImageResponse } from "next/og";

// Apple touch icon: a white ring on the deep brand color, matching src/app/icon.svg.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0E1A2B",
        }}
      >
        <div
          style={{
            display: "flex",
            width: 104,
            height: 104,
            borderRadius: 52,
            border: "20px solid #FFFFFF",
          }}
        />
      </div>
    ),
    size
  );
}
