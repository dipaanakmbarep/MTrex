import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MeTrex — Personal Money Tracker",
    short_name: "MeTrex",
    description: "Know Your Money. Control Your Moves.",
    start_url: "/",
    display: "standalone",
    background_color: "#08070D",
    theme_color: "#8B5CF6",
    orientation: "portrait",
    icons: [
      {
        src: "/metrex.png",
        sizes: "723x715",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
