/** What the navbar lists. `id` is the section on the page, `surface` is the colour behind the navbar there. */
export type Surface = "pale" | "pink" | "dark";
export type Chapter = { id: string; name: string; surface: Surface };
export type Part = { name: string; short: string; chapters: Chapter[] };

export const PARTS: Part[] = [
  {
    name: "2026 in data", short: "2026",
    chapters: [
      { id: "energy", name: "Oil", surface: "pale" },
      { id: "world", name: "World", surface: "pale" },
      { id: "economy", name: "Economy", surface: "pale" },
      { id: "tech", name: "Tech", surface: "pale" },
      { id: "jobs", name: "Jobs", surface: "pink" },
      { id: "disasters", name: "Disasters", surface: "pale" },
    ],
  },
  { name: "2027 forecasts", short: "2027", chapters: [{ id: "outlook", name: "2027 forecasts", surface: "dark" }] },
  { name: "Your card", short: "Card", chapters: [{ id: "card", name: "Make your card", surface: "dark" }] },
];
