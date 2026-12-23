export type League = { slug: string; name: string; country: string; /** Codigo en la base de datos, si ya hay datos. */ code?: string };

export const LEAGUE_GROUPS: { name: string; leagues: League[] }[] = [
  {
    name: "Ligas Populares",
    leagues: [
      { slug: "champions-league", name: "Champions League", country: "Europa" },
      { slug: "europa-league", name: "Europa League", country: "Europa" },
      { slug: "premier-league", name: "Premier League", country: "Inglaterra", code: "PL" },
      { slug: "laliga", name: "LaLiga", country: "España" },
      { slug: "serie-a", name: "Serie A", country: "Italia" },
      { slug: "bundesliga", name: "Bundesliga", country: "Alemania" },
      { slug: "eredivisie", name: "Eredivisie", country: "Países Bajos" },
      { slug: "mls", name: "MLS", country: "Estados Unidos" },
    ],
  },
  {
    name: "Internacional",
    leagues: [
      { slug: "copa-del-mundo", name: "Copa del Mundo", country: "Mundo" },
      { slug: "eurocopa", name: "Eurocopa", country: "Europa" },
      { slug: "copa-america", name: "Copa América", country: "América" },
    ],
  },
];

const ALL = LEAGUE_GROUPS.flatMap((g) => g.leagues);
export const DEFAULT_LEAGUE = ALL.find((l) => l.code === "PL")!;
export const leagueBySlug = (slug: string) => ALL.find((l) => l.slug === slug) ?? DEFAULT_LEAGUE;
export const leagueByCode = (code: string) => ALL.find((l) => l.code === code) ?? DEFAULT_LEAGUE;
