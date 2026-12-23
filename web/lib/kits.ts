/** Camisetas propias: colores y patron de cada club, sin escudos ni marcas. */
type Kit = { code: string; body: string; second: string; sleeve: string; pattern: "plain" | "stripes" | "halves" };

const kit = (code: string, pattern: Kit["pattern"], body: string, second: string, sleeve = body): Kit => ({
  code, pattern, body, second, sleeve,
});

const KITS: Record<string, Kit> = {
  Arsenal: kit("ARS", "plain", "#e2202c", "#ffffff", "#ffffff"),
  "Aston Villa": kit("AVL", "plain", "#7a1f3d", "#93c5ea", "#93c5ea"),
  Bournemouth: kit("BOU", "stripes", "#d71920", "#1b1b1f"),
  Brentford: kit("BRE", "stripes", "#e30613", "#ffffff"),
  "Brighton & Hove Albion": kit("BHA", "stripes", "#0b5cc4", "#ffffff"),
  Chelsea: kit("CHE", "plain", "#1547b8", "#ffffff"),
  "Coventry City": kit("COV", "plain", "#79b8ea", "#ffffff"),
  "Crystal Palace": kit("CRY", "halves", "#1b458f", "#d2232a"),
  Everton: kit("EVE", "plain", "#174ea6", "#ffffff"),
  Fulham: kit("FUL", "plain", "#f4f4f4", "#1b1b1f"),
  "Hull City": kit("HUL", "stripes", "#f5a12d", "#1b1b1f"),
  "Ipswich Town": kit("IPS", "plain", "#2457b5", "#ffffff", "#ffffff"),
  "Leeds United": kit("LEE", "plain", "#f4f4f4", "#ffcd00", "#ffcd00"),
  Liverpool: kit("LIV", "plain", "#c8102e", "#ffffff"),
  "Manchester City": kit("MCI", "plain", "#7fbfe9", "#ffffff"),
  "Manchester United": kit("MUN", "plain", "#d81920", "#1b1b1f", "#d81920"),
  "Newcastle United": kit("NEW", "stripes", "#f4f4f4", "#1b1b1f"),
  "Nottingham Forest": kit("NFO", "plain", "#cf1020", "#ffffff"),
  Sunderland: kit("SUN", "stripes", "#ffffff", "#e0161f"),
  "Tottenham Hotspur": kit("TOT", "plain", "#f4f4f4", "#1a2350", "#1a2350"),
};

const SHORT: Record<string, string> = {
  "Brighton & Hove Albion": "Brighton", "Coventry City": "Coventry", "Hull City": "Hull", "Ipswich Town": "Ipswich",
  "Leeds United": "Leeds", "Manchester City": "Man. City", "Manchester United": "Man. United",
  "Newcastle United": "Newcastle", "Nottingham Forest": "Nottingham", "Tottenham Hotspur": "Tottenham",
};

export const kitOf = (name: string): Kit => KITS[name] ?? kit(name.slice(0, 3).toUpperCase(), "plain", "#5c719f", "#ffffff");
export const shortName = (name: string) => SHORT[name] ?? name;

/** Estadios revisados a mano: los de football-data.org estan desactualizados. */
const VENUES: Record<string, [stadium: string, city: string]> = {
  Arsenal: ["Emirates Stadium", "Londres"], "Aston Villa": ["Villa Park", "Birmingham"], Bournemouth: ["Vitality Stadium", "Bournemouth"],
  Brentford: ["Gtech Community Stadium", "Londres"], "Brighton & Hove Albion": ["Amex Stadium", "Brighton"], Chelsea: ["Stamford Bridge", "Londres"],
  "Coventry City": ["Coventry Building Society Arena", "Coventry"], "Crystal Palace": ["Selhurst Park", "Londres"],
  Everton: ["Hill Dickinson Stadium", "Liverpool"], Fulham: ["Craven Cottage", "Londres"], "Hull City": ["MKM Stadium", "Hull"],
  "Ipswich Town": ["Portman Road", "Ipswich"], "Leeds United": ["Elland Road", "Leeds"], Liverpool: ["Anfield", "Liverpool"],
  "Manchester City": ["Etihad Stadium", "Mánchester"], "Manchester United": ["Old Trafford", "Mánchester"],
  "Newcastle United": ["St James' Park", "Newcastle"], "Nottingham Forest": ["City Ground", "Nottingham"],
  Sunderland: ["Stadium of Light", "Sunderland"], "Tottenham Hotspur": ["Tottenham Hotspur Stadium", "Londres"],
};
export const venueOf = (name: string) => VENUES[name] ?? null;
