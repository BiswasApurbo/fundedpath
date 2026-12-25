import { ImageResponse } from "next/og";
export const alt = "FundedPath: see every scholarship you are actually eligible for";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0c1311", color: "#e9f0eb", padding: 80 }}>
      <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>Funded<span style={{ color: "#6fdcae" }}>Path</span></div>
      <div style={{ display: "flex", fontSize: 72, lineHeight: 1.12, maxWidth: 980 }}>See every scholarship you are actually eligible for.</div>
      <div style={{ display: "flex", fontSize: 32, color: "#a3b3ab" }}>With the proof, the deadline, and the exact reason if you are not.</div>
    </div>, size);
}
