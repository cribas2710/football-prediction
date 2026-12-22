const FILES = (process.env.LEAGUE_LOGOS ?? "").split(",").filter(Boolean);

const MARKS: Record<string, [letters: string, color: string]> = {
  "premier-league": ["PL", "#8b5cf6"], "champions-league": ["CL", "#4f8bff"], "europa-league": ["EL", "#f97316"],
  laliga: ["LL", "#f43f5e"], "serie-a": ["SA", "#38bdf8"], bundesliga: ["BL", "#ef4444"], eredivisie: ["ED", "#94a3b8"],
  mls: ["ML", "#60a5fa"], "copa-del-mundo": ["CM", "#eab308"], eurocopa: ["EU", "#22d3ee"], "copa-america": ["CA", "#34d399"],
};

export function LeagueLogo({ slug, size = 24 }: { slug: string; size?: number }) {
  const file = FILES.find((f) => f.replace(/\.\w+$/, "") === slug);
  // eslint-disable-next-line @next/next/no-img-element
  if (file) return <img src={`/logos/leagues/${file}`} alt="" width={size} height={size} className="shrink-0 object-contain" style={{ width: size, height: size }} />;
  const [letters, color] = MARKS[slug] ?? [slug.slice(0, 2).toUpperCase(), "#94a3b8"];
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="shrink-0">
      <path d="M12 1 21.5 4.5V12c0 5.4-3.8 9-9.5 11-5.7-2-9.5-5.6-9.5-11V4.5Z" fill={color} fillOpacity=".16" stroke={color} strokeWidth="1.3" strokeLinejoin="round" />
      <text x="12" y="15" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={color}>{letters}</text>
    </svg>
  );
}
