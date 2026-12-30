import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Offramp",
    short_name: "Offramp",
    description:
      "See what the gold in your jewelry, coins and scrap is worth, and ask a person in Austin, Texas.",
    start_url: "/",
    display: "standalone",
    theme_color: "#0E1A2B",
    background_color: "#FFFFFF",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
