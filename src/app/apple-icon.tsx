import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the REC dot over the ODD mark. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0A0A0A",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          fontFamily: "Helvetica, Arial, sans-serif",
        }}
      >
        <div style={{ width: 52, height: 52, background: "#FF1A1A" }} />
        <div style={{ color: "#FFE800", fontSize: 30, fontWeight: 800, letterSpacing: 4 }}>ODD</div>
        <div style={{ width: 104, height: 8, background: "#FAFAFA" }} />
      </div>
    ),
    size
  );
}
