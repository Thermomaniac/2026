import type { ScreenCopy, ScreenId } from "./types.ts";

/** Every word on the page. Figures are {metric-id} placeholders, filled by lib/fill.ts. */

export const HERO = {
  /** The last word is set in the accent. */
  line: "This year felt like a", storm: "tornado",
  year: "2026",
  buttons: { story: "See what it hit", outlook: "Skip to 2027" },
};

export const PARTS_COPY = {
  one: { name: "2026 in data", line: "This is what happened in 2026." },
  two: { name: "2027 forecasts", line: "This is what experts expect in 2027. They can be wrong." },
  three: { name: "Your card", line: "How was your 2026? Put it on a card." },
};

export const COPY: Record<ScreenId, ScreenCopy> = {
  oil: {
    headline: "Oil cost far more in 2026",
    main: { metric: "oil-peak-2026", unit: "a barrel", label: "Brent oil's highest price of 2026, on 7 April.", silent: true },
    note: "Each bar, and each coin in the opening storm, is one trading day. Magenta means $100 or more.",
    plainNote: "Each bar is one trading day. Taller means a higher price. Magenta means $100 or more.",
    more: [
      { metric: "oil-low-2026", unit: "a barrel", label: "Lowest price of 2026, on 7 January." },
      { metric: "oil-average-2026", unit: "a barrel", label: "Average in 2026. In 2025: {oil-average-2026.before}." },
      { metric: "oil-over-100-2026", unit: "days", label: "Trading days at $100 or more, 2026." },
    ],
    axis: { x: "Month, 2026", y: "Price per barrel" },
    word: "BARREL",
  },
  gulf: {
    headline: "Seven Gulf economies shrank in 2026",
    main: { metric: "kuwait-2026", label: "Kuwait's economy, the biggest fall of the seven." },
    note: "Each coin is 1 point of shrinking. All 2026 figures are IMF estimates.",
    plainNote: "Longer bars mean a bigger fall. All 2026 figures are IMF estimates.",
    more: [{ metric: "iran-2026", label: "Iran's economy, 2026 estimate. In 2025: {iran-2026.before}." }, { metric: "oman-2026", label: "Oman's 2026 estimate. It grew, so it isn't charted." }],
    axis: { y: "Change in the size of the economy, 2026" },
    word: "SHRINK",
  },
  politics: {
    headline: "Democrats won a majority in the US House",
    main: { metric: "house-dem-2027", unit: "seats", label: "Won by Democrats in November 2026." },
    note: "Each coin is one seat. A party needs 218 for a majority.",
    plainNote: "A party needs 218 seats for a majority.",
    more: [
      { metric: "house-rep-2027", unit: "seats", label: "Won by Republicans.", tone: "ink" },
      { metric: "conflicts-2025", label: "Armed conflicts involving a government, worldwide, 2025." },
      { metric: "refugees-2025", unit: "million", label: "Refugees in the UN refugee agency's care, end 2025." },
    ],
    word: "VOTES",
  },
  prices: {
    headline: "Prices rose faster in 2026",
    main: { metric: "inflation-2026", label: "Average price rise worldwide, 2026 estimate. In 2025: {inflation-2026.before}." },
    note: "Each coin is 0.1 points. World price figures for 2026 are IMF estimates.",
    plainNote: "World price figures for 2026 are IMF estimates.",
    more: [
      { metric: "inflation-advanced-2026", label: "Richer economies, 2026 estimate." },
      { metric: "inflation-emerging-2026", label: "Emerging and developing economies, 2026 estimate." },
      { metric: "petrol-2026", unit: "a gallon", label: "US petrol, 2026 average. In 2025: {petrol-2026.before}." },
    ],
    axis: { x: "Year", y: "Price rise in a year (%)" },
    word: "PRICES",
  },
  growth: {
    headline: "The world economy grew more slowly",
    main: { metric: "growth-2026", label: "World economic growth, 2026 estimate. In 2025: {growth-2026.before}." },
    note: "Each coin is 0.1 points. Below zero means shrinking. 2026 figures are estimates.",
    plainNote: "Below zero means shrinking. 2026 figures are estimates.",
    more: [{ metric: "unemployment-2026", label: "World unemployment, 2026 estimate. In 2025: {unemployment-2026.before}." }],
    axis: { x: "Year", y: "Economic growth in a year (%)" },
    word: "GROWTH",
  },
  markets: {
    headline: "US share prices rose again in 2026",
    main: { metric: "sp500-2026", label: "S&P 500 index of big US companies, to 30 December." },
    note: "Each coin is 1 point. Below zero means prices fell. Dividends are not counted.",
    plainNote: "Below zero means prices fell. Dividends are not counted.",
    more: [
      { metric: "msci-world-2026", label: "Richer countries' shares, to 30 November, with dividends." },
      { metric: "fed-rate-2026", label: "Top US central bank interest rate, 30 December 2026." },
    ],
    axis: { x: "Year", y: "Change in share prices (%)" },
    word: "SHARES",
  },
  tech: {
    headline: "Four US tech giants spent record sums",
    main: { metric: "tech-spend-2026", unit: "billion", label: "Amazon, Google, Microsoft, Meta: equipment and property, January to September 2026." },
    note: "Each coin is $10 billion. Not all is for AI. 2026 covers nine months.",
    plainNote: "Not all of this is for AI. 2026 covers nine months.",
    more: [
      { metric: "ai-adoption-2025", label: "Surveyed organizations that used AI, 2025." },
      { metric: "internet-2025", label: "People worldwide who used the internet, 2025." },
      { metric: "data-centre-power-2025", unit: "TWh", label: "Electricity used by the world's data centres, 2025." },
    ],
    axis: { x: "Year", y: "Spending on equipment (US$ billion)" },
    word: "TECH",
  },
  jobs: {
    headline: "Fewer US job cuts, more blamed on AI",
    main: { metric: "cuts-change-2026", label: "Announced US job cuts to November, against same months of 2025." },
    note: "Slices show the reasons employers gave, January to November 2026. An announced cut is a plan.",
    plainNote: "Bars show the reasons employers gave, January to November 2026. An announced cut is a plan.",
    more: [
      { metric: "ai-cuts-change-2026", label: "Announced US job cuts blamed on AI, same months." },
      { metric: "cuts-2026", label: "All announced US job cuts, January to November 2026." },
      { metric: "us-jobs-2026", label: "US jobs added, January to November 2026. In 2025: {us-jobs-2026.before}." },
      { metric: "us-unemployment-2026", label: "US unemployment, November 2026. A year earlier: {us-unemployment-2026.before}." },
    ],
    word: "JOBS",
  },
  "ai-jobs": {
    headline: "Employers blamed AI for far more cuts",
    main: { metric: "ai-cuts-2026", unit: "job cuts", label: "Announced US job cuts blamed on AI, January to November 2026." },
    note: "Both slices cover January to November: {ai-cuts-2026.before} in 2025, {ai-cuts-2026} in 2026.",
    plainNote: "Both bars cover January to November.",
    more: [
      { metric: "tech-cuts-2026", unit: "job cuts", label: "Announced by US tech employers, January to November 2026." },
      { metric: "tech-layoffs-2026", unit: "people", label: "Tech layoffs worldwide in 2026, one tracker's count." },
    ],
    word: "WORK",
  },
  disasters: {
    headline: "Natural disasters cost less money in 2026",
    main: { metric: "disaster-losses-2026", unit: "billion", label: "Estimated losses worldwide." },
    note: "Each block is $5 billion. Lower cost doesn't mean fewer lives lost. 2026 is estimated.",
    plainNote: "Lower cost doesn't mean fewer lives lost. 2026 is estimated.",
    more: [
      { metric: "disaster-insured-2026", unit: "billion", label: "The part covered by insurance, 2026." },
      { metric: "renewables-2025", label: "World electricity that came from renewables, 2025." },
    ],
    axis: { y: "Money lost (US$ billion)" },
    word: "LOSSES",
  },
  forecast: {
    headline: "2027 has forecasts, not data",
    main: { metric: "growth-2027", label: "World growth forecast for 2027. In 2026: {growth-2027.before}." },
    note: "Solid coins are 2026 estimates. Coins with gaps are 2027 forecasts.",
    plainNote: "Solid bars are 2026 estimates. Striped bars are 2027 forecasts.",
    more: [],
    word: "FORECAST",
  },
  "forecast-more": {
    headline: "Cheaper oil and more AI spending expected",
    main: { metric: "oil-2027", unit: "a barrel", label: "Average oil forecast, 2027. In 2026: {oil-2027.before}." },
    note: "Each oil coin is $2.5, each AI coin $0.1 trillion. Both AI years are forecasts. Election dates can change.",
    plainNote: "Striped bars are 2027 forecasts. Both AI years are forecasts. Election dates can change.",
    more: [],
    word: "OUTLOOK",
  },
};

export const CONTROLS = {
  reason: { label: "Reasons employers gave", unit: "job cuts" },
  year: { restore: "Restore 2026", move: "Move the storm across 2026", drag: "Drag" },
  spin: { label: "Spin the storm" },
  sound: { label: "Storm sound", on: "Turn sound on", off: "Turn sound off" },
};

export const LABELS = {
  parties: { dem: "Democrats", rep: "Republicans" },
  seats: "seats",
  majority: "218 makes a majority",
  towers: { average: "Average, 2016–2025", last: "2025", now: "2026 estimate" },
  insured: "Insured",
  uninsured: "Not insured",
  estimate: "2026 estimate",
  forecast: "2027 forecast",
  /** AI spending has a forecast for both years. */
  aiNow: "2026 forecast",
  partYear: "2026, January to September",
  events: { war: "Iran war begins, 28 February", ceasefire: "First ceasefire, 8 April" },
  oilPeak: "Highest price, 7 April",
  oilMark: "$100 or more",
  pairs: { growth: "Economic growth", inflation: "Price rises", unemployment: "Unemployment", oil: "Oil price per barrel", ai: "AI spending" },
  change: { up: "Up", down: "Down", same: "No change", points: "points" },
  axes: {
    month: "Month, 2026",
    year: "Year",
    oil: "Price per barrel (US$)",
    gulf: "Change in the economy, 2026 estimate (%)",
    prices: "Price rise in a year (%)",
    growth: "Economic growth in a year (%)",
    markets: "Change in share prices (%)",
    tech: "Spending (US$ billion)",
    disasters: "Money lost (US$ billion)",
  },
};

export const FORECAST_LINES = {
  growth: "The world economy is expected to grow a bit faster.",
  inflation: "Prices are expected to keep rising, but more slowly.",
  unemployment: "About the same share of people may be out of work.",
  oil: "Oil is expected to cost less than in 2026.",
  ai: "The world is expected to spend much more on AI.",
};

export const ELECTIONS = {
  heading: "Elections already on the 2027 calendar",
};

export const CLOSING = {
  headline: "That was 2026. What was yours?",
  line: "Pick a word and a storm for your year.",
  card: "Make my card",
  sources: "Check every source",
  top: "Back to the storm",
};

export const FOOTER = {
  storm: ["The storm", "is a drawing."],
  numbers: ["The numbers", "have sources."],
  project: "A non-commercial project.",
  data: "Data up to 31 December 2026.",
  ways: "Where to go next",
  sources: "All sources",
};
