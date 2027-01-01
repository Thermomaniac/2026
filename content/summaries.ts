import type { ScreenId, Summary } from "./types.ts";

/** What the source panel says. [[ ]] marks the underlined words. */
export const SUMMARIES: Record<ScreenId, Summary> = {
  oil: {
    title: "Oil prices in 2026",
    lines: [
      "Brent, a main world oil price, peaked at {oil-peak-2026} a barrel on 7 April.",
      "The IMF says war [[effectively closed a key oil route]], the Strait of Hormuz, in March.",
      "A first ceasefire came on 8 April and a second deal in June, but [[fighting returned in July]].",
      "On {oil-swing-days-2026} trading days, oil moved [[more than 5%]]. In 2025: {oil-swing-days-2026.before} days.",
    ],
    sources: ["eia-brent", "imf-weo-text", "un-news-iran", "commons-library-iran", "un-news-july"],
    metrics: ["oil-peak-2026", "oil-low-2026", "oil-average-2026", "oil-over-100-2026", "oil-swing-days-2026"],
  },
  gulf: {
    title: "The Gulf economies",
    lines: [
      "All seven economies on this chart [[shrank in 2026]], based on IMF estimates.",
      "Shrinking means a country [[produced less]] than the year before.",
      "Kuwait fell the most, at {kuwait-2026}. [[Oman grew]] ({oman-2026}), so it is not on the chart.",
      "The IMF says the war [[effectively closed the Strait of Hormuz]], a key sea route, in March.",
    ],
    sources: ["imf-growth", "imf-weo-text"],
    metrics: ["kuwait-2026", "iran-2026", "oman-2026"],
  },
  politics: {
    title: "US elections and the wider world",
    lines: [
      "Democrats won [[{house-dem-2027} House seats]], Republicans {house-rep-2027}. The new Congress starts in 2027.",
      "The Senate changed hands too: [[Democrats have {senate-dem-2027} seats]].",
      "News organizations called these results. They are [[not certified yet]].",
      "Researchers counted {conflicts-2025} armed conflicts involving governments in 2025, the most since 1946.",
      "{refugees-2025} million refugees were in the [[UN refugee agency's care]] in 2025. That isn't everyone displaced.",
    ],
    sources: ["rollcall-house", "house-history", "ap-npr-senate", "senate-history", "ucdp-conflicts", "unhcr-refugees", "un-news-refugees"],
    metrics: ["house-dem-2027", "house-rep-2027", "senate-dem-2027", "conflicts-2025", "refugees-2025"],
  },
  prices: {
    title: "Prices around the world",
    lines: [
      "Prices rose {inflation-2026} worldwide in 2026, so [[the same money bought less]].",
      "[[Emerging and developing economies felt it more]]: {inflation-emerging-2026}, against {inflation-advanced-2026} in richer ones.",
      "In the US, petrol averaged [[{petrol-2026} a gallon]], up from {petrol-2026.before} in 2025.",
      "The world figures are [[IMF estimates]] and can still change.",
    ],
    sources: ["imf-inflation", "fred-petrol"],
    metrics: ["inflation-2026", "inflation-advanced-2026", "inflation-emerging-2026", "petrol-2026"],
  },
  growth: {
    title: "Growth and jobs worldwide",
    lines: [
      "The world economy [[still grew in 2026]], by {growth-2026}, just more slowly than in 2025.",
      "On this chart, the world economy [[only shrank in 2020]].",
      "World unemployment [[barely moved]], at {unemployment-2026}.",
      "These are estimates from the IMF and the ILO, the UN's labour agency.",
    ],
    sources: ["imf-growth", "ilo-unemployment"],
    metrics: ["growth-2026", "unemployment-2026"],
  },
  markets: {
    title: "Shares and interest rates",
    lines: [
      "The S&P 500, which tracks big US companies, [[rose {sp500-2026.size}]] to 30 December.",
      "Shares in richer countries [[returned {msci-world-2026.size}]] to 30 November, counting dividends.",
      "US interest rates [[went up]]: the top rate moved from {fed-rate-2026.before} to {fed-rate-2026}.",
      "A good year for shares [[doesn't promise another one]].",
    ],
    sources: ["fred-sp500", "msci-world-factsheet", "fred-fed-rate"],
    metrics: ["sp500-2026", "msci-world-2026", "fed-rate-2026"],
  },
  tech: {
    title: "Tech spending and AI",
    lines: [
      "Amazon, Google, Microsoft and Meta spent [[{tech-spend-2026} billion]] on equipment and property, January to September.",
      "That is [[more than in all of 2025]]. Not all of it is for AI.",
      "In a 2025 survey, [[{ai-adoption-2025} of organizations]] said they use AI.",
      "Data centres, buildings full of computers, used {data-centre-power-2025} terawatt-hours of electricity in 2025.",
      "{internet-2025} of people worldwide [[used the internet]] in 2025.",
    ],
    sources: ["sec-capex", "stanford-ai-index-2026", "iea-ai-energy", "worldbank-internet"],
    metrics: ["tech-spend-2026", "ai-adoption-2025", "data-centre-power-2025", "internet-2025"],
  },
  jobs: {
    title: "US jobs and job cuts",
    lines: [
      "Announced US job cuts [[fell {cuts-change-2026.size}]], comparing January to November with 2025.",
      "[[Far fewer US government cuts]] explain much of that: {gov-cuts-2026}, against {gov-cuts-2026.before}.",
      "But US cuts [[blamed on AI rose {ai-cuts-change-2026.size}]]. That's employers' stated reason, not proof.",
      "The US added {us-jobs-2026} jobs from January to November, against {us-jobs-2026.before} in 2025.",
      "US unemployment was [[{us-unemployment-2026}]] in November, down from {us-unemployment-2026.before} a year earlier.",
    ],
    sources: ["challenger-2026-11", "fred-payrolls", "fred-us-unemployment"],
    metrics: ["cuts-change-2026", "ai-cuts-change-2026", "cuts-2026", "gov-cuts-2026", "us-jobs-2026", "us-unemployment-2026"],
  },
  "ai-jobs": {
    title: "US job cuts blamed on AI",
    lines: [
      "US employers blamed AI for [[{ai-cuts-2026} announced job cuts]] from January to November.",
      "An announced cut is [[a plan]]. It doesn't show who has left yet.",
      "US tech employers announced [[{tech-cuts-2026} cuts]] for all reasons, not only AI.",
      "Worldwide, one tracker counted {tech-layoffs-2026} tech layoffs in 2026. [[Don't add these counts together]].",
    ],
    sources: ["challenger-2026-11", "layoffs-fyi-2026", "layoffs-fyi-2025"],
    metrics: ["ai-cuts-2026", "tech-cuts-2026", "tech-layoffs-2026"],
  },
  disasters: {
    title: "What natural disasters cost",
    lines: [
      "Natural disasters cost an estimated [[{disaster-losses-2026} billion]] in 2026, down from {disaster-losses-2026.before} billion.",
      "Insurance covered {disaster-insured-2026} billion. [[The rest wasn't insured]].",
      "Less money lost [[doesn't mean fewer lives lost]]. Death counts for 2026 are disputed.",
      "Separately, renewables like solar and wind made [[{renewables-2025} of world electricity]] in 2025.",
    ],
    sources: ["swissre-2026-12", "ember-electricity"],
    metrics: ["disaster-losses-2026", "disaster-insured-2026", "renewables-2025"],
  },
  forecast: {
    title: "What experts expect in 2027",
    lines: [
      "These are [[forecasts, not facts]]. New events can change them.",
      "The IMF expects the world economy to [[grow {growth-2027}]], but sees more risk of worse.",
      "It expects prices to rise {inflation-2027}: [[still rising, just more slowly]].",
      "The ILO, the UN's labour agency, expects [[little change in unemployment]].",
    ],
    sources: ["imf-growth", "imf-inflation", "ilo-unemployment"],
    metrics: ["growth-2027", "inflation-2027", "unemployment-2027"],
  },
  "forecast-more": {
    title: "Oil, AI spending and elections",
    lines: [
      "The US energy agency expects oil to [[average {oil-2027} a barrel]] in 2027.",
      "Gartner, a research firm, expects [[{ai-spend-2027} trillion]] of world AI spending in 2027.",
      "Its 2026 AI figure, {ai-spend-2027.before} trillion, is [[also a forecast]].",
      "The election dates are [[already scheduled]], but they can still move.",
    ],
    sources: ["eia-steo", "gartner-ai-spend", "inec-nigeria", "france-presidential", "ine-mexico", "iebc-kenya", "argentina-electoral-code"],
    metrics: ["oil-2027", "ai-spend-2027"],
  },
};
