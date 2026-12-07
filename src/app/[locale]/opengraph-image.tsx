import { ImageResponse } from "next/og";

// The preview card when a Spaak link is shared (WhatsApp, LinkedIn, Slack)
export const alt = "Spaak — bike parts and accessories";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TAGLINE = {
  nl: "Fietsonderdelen en accessoires voor de dagelijkse fiets",
  en: "Bike parts and accessories for your everyday bike",
} as const;

export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const tagline = TAGLINE[locale === "en" ? "en" : "nl"];
  const spoke = (rotate: number) => (
    <div style={{ position: "absolute", left: 99, top: 30, width: 6, height: 144, background: "#EFEEEA", transform: `rotate(${rotate}deg)` }} />
  );

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 64, padding: 96, background: "#EFEEEA" }}>
        <div style={{ position: "relative", display: "flex", width: 204, height: 204, borderRadius: 48, background: "#A83A2B" }}>
          <div style={{ position: "absolute", left: 30, top: 30, width: 144, height: 144, borderRadius: 999, border: "14px solid #EFEEEA" }} />
          {[0, 45, 90, 135].map(spoke)}
          <div style={{ position: "absolute", left: 88, top: 88, width: 28, height: 28, borderRadius: 999, background: "#EFEEEA" }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 740 }}>
          <div style={{ fontSize: 120, fontWeight: 800, letterSpacing: 4, color: "#1A1A1A" }}>SPAAK</div>
          <div style={{ fontSize: 40, color: "#5E5D58", lineHeight: 1.3 }}>{tagline}</div>
          <div style={{ display: "flex", marginTop: 12, fontSize: 26, color: "#A83A2B" }}>Demo shop · portfolio project</div>
        </div>
      </div>
    ),
    size,
  );
}
