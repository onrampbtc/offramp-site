import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Offramp",
    short_name: "Offramp",
    description:
      "See what your gold holds from its karat stamp and weight, and talk with a real person in Austin, Texas.",
    start_url: "/",
    display: "standalone",
    theme_color: "#1D1B18",
    background_color: "#F8F5EE",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
