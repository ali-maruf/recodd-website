import { ImageResponse } from "next/og";
import { getContent } from "@/lib/content";

export const alt = "REC ODD STUDIOS — website design and build, Sydney based, working worldwide";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The link preview card for every share of the site. Generated from the
 * live content, so it always matches what the admin says.
 */
export default async function OpengraphImage() {
  const { site } = await getContent();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0A0A0A",
          padding: 72,
          fontFamily: "Helvetica, Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 26, height: 26, background: "#FF1A1A" }} />
          <div style={{ color: "#FF1A1A", fontSize: 26, letterSpacing: 6, fontWeight: 700 }}>REC</div>
          <div style={{ color: "#FFE800", fontSize: 26, letterSpacing: 6, fontWeight: 700 }}>ODD</div>
          <div style={{ color: "#FAFAFA", fontSize: 26, letterSpacing: 6 }}>STUDIOS</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ color: "#FAFAFA", fontSize: 96, fontWeight: 800, lineHeight: 1.04, letterSpacing: -3 }}>
            {site.cardHeadline || site.tagline}
          </div>
          <div style={{ display: "flex", marginTop: 34, height: 10 }}>
            <div style={{ flex: 1, background: "#FF1A1A" }} />
            <div style={{ flex: 1, background: "#FFE800" }} />
            <div style={{ flex: 2, background: "#FAFAFA" }} />
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ color: "#FAFAFA", fontSize: 30, maxWidth: 760, lineHeight: 1.3 }}>
            {site.shortDescription}
          </div>
          <div style={{ color: "#FFE800", fontSize: 24, letterSpacing: 4 }}>
            {`${site.baseCity.toUpperCase()}, ${site.baseState}`}
          </div>
        </div>
      </div>
    ),
    size
  );
}
