import type { Metric, Observation } from "../lib/schema.ts";

const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
const round = (value: number, digits: number) => Number(value.toFixed(digits));
const signed = (value: number, digits: number) => `${value > 0 ? "+" : ""}${value.toFixed(digits)}`;

/** The owner approved these sentences in docs/numbers.md. Changing one needs a new approval, so new sentences start without it. */
const APPROVED = "Site owner, 2026-12-31";

export function buildMetrics(observations: Observation[]): Metric[] {
  const find = (series: string, period: string, geography = "World") => {
    const match = observations.find((o) => o.series_id === series && o.period === period && o.geography === geography);
    if (match?.value == null) throw new Error(`No value for ${series}, ${geography}, ${period}`);
    return { ...match, value: match.value };
  };

  /** A single published value, compared with an earlier one. */
  const direct = (
    m: Pick<Metric, "id" | "chapter" | "title" | "unit" | "sentence">,
    current: ReturnType<typeof find>,
    before: ReturnType<typeof find> | null,
    digits: number,
    plus = false,
  ): Metric => {
    const show = (v: number) => (plus ? signed(v, digits) : v.toFixed(digits));
    return {
      ...m,
      value: current.value,
      display: show(current.value),
      period: current.period,
      status: current.status,
      previous: before && { value: before.value, display: show(before.value), period: before.period },
      calculation: "Published value, not recalculated.",
      observation_ids: [current.id, ...(before ? [before.id] : [])],
      approved_by: APPROVED,
    };
  };

  const series = (id: string) => observations.filter((o) => o.series_id === id && o.geography === "World").flatMap((o) => (o.value === null ? [] : [{ ...o, value: o.value }]));

  const oil = series("oil-price").sort((a, b) => a.period.localeCompare(b.period));
  const tradingDays = (year: string) => oil.filter((o) => o.period.startsWith(year));
  const now = tradingDays("2026"), before = tradingDays("2025");
  /** Days that moved more than 5% from the trading day before, which for 1 January is in the year before. */
  const swings = (year: string) =>
    oil.filter((o, i) => i > 0 && o.period.startsWith(year) && Math.abs(o.value / oil[i - 1]!.value - 1) > 0.05).length;
  const lastBefore = (year: string) => oil.filter((o) => o.period < year).at(-1)!;
  const peak = (list: typeof oil) => list.reduce((a, b) => (b.value > a.value ? b : a));
  const low = (list: typeof oil) => list.reduce((a, b) => (b.value < a.value ? b : a));
  const span = (list: typeof oil) => `${list[0]!.period}/${list.at(-1)!.period}`;
  const dollars = (v: number) => `$${v.toFixed(2)}`;

  const facts = {
    swings: [swings("2026"), swings("2025")],
    peak: [peak(now).period, peak(now).value],
    low: [low(now).period, low(now).value],
    average: [round(mean(now.map((o) => o.value)), 2), round(mean(before.map((o) => o.value)), 2)],
    to: now.at(-1)!.period,
  };
  // The oil sentences spell out these figures, so new data has to be read again before it ships.
  const expected = { swings: [50, 6], peak: ["2026-04-07", 138.21], low: ["2026-01-07", 61.08], average: [95.99, 69.14], to: "2026-12-29" };
  if (JSON.stringify(facts) !== JSON.stringify(expected)) {
    throw new Error(`The oil figures changed to ${JSON.stringify(facts)}. Review the Shock sentences.`);
  }

  const HORMUZ = ["imf-weo-text"];
  /** The war and first ceasefire pinned on the oil chart, and the return of fighting in July. */
  const WAR = [...HORMUZ, "commons-library-iran", "un-news-iran", "un-news-july"];
  const oilMetric = (
    m: Pick<Metric, "id" | "title" | "unit" | "value" | "display" | "period" | "calculation" | "sentence">,
    previous: Metric["previous"],
    evidence: typeof oil,
  ): Metric => ({
    ...m,
    chapter: "energy",
    status: "provisional",
    previous,
    observation_ids: evidence.map((o) => o.id),
    approved_by: APPROVED,
    cites: WAR,
  });

  const extreme = (id: string, title: string, pick: typeof peak, sentence: string): Metric => {
    const current = pick(now), prior = pick(before);
    return oilMetric(
      { id, title, unit: "a barrel", value: current.value, display: dollars(current.value), period: current.period, sentence, calculation: `The ${pick === peak ? "highest" : "lowest"} of ${now.length} daily prices in 2026, compared with the same for 2025.` },
      { value: prior.value, display: dollars(prior.value), period: prior.period },
      [current, prior, ...now.filter((o) => o.id !== current.id), ...before.filter((o) => o.id !== prior.id)],
    );
  };

  const shrink = (id: string, country: string, sentence: string): Metric => ({
    ...direct({ id, chapter: "world", title: `${country}'s economy`, unit: "%", sentence }, find("gdp-growth", "2026", country), find("gdp-growth", "2025", country), 1),
    cites: HORMUZ,
  });

  const YTD = "2026-01/2026-11", YTD_BEFORE = "2025-01/2025-11";
  const count = (v: number) => v.toLocaleString("en-US");

  const counted = (
    m: Pick<Metric, "id" | "title" | "unit" | "sentence">,
    current: ReturnType<typeof find>,
    prior: ReturnType<typeof find>,
  ): Metric => ({
    ...m,
    chapter: "jobs",
    value: current.value,
    display: count(current.value),
    period: current.period,
    status: current.status,
    previous: { value: prior.value, display: count(prior.value), period: prior.period },
    calculation: "Published count, not recalculated.",
    observation_ids: [current.id, prior.id],
    approved_by: APPROVED,
  });

  const change = (id: string, title: string, seriesId: string, sentence: string): Metric => {
    const current = find(seriesId, YTD, "US employers"), prior = find(seriesId, YTD_BEFORE, "US employers");
    const percent = round((current.value / prior.value - 1) * 100, 0);
    return {
      id, chapter: "jobs", title, unit: "%", sentence,
      value: percent,
      display: signed(percent, 0),
      period: current.period,
      status: current.status,
      previous: null,
      calculation: `${count(current.value)} divided by ${count(prior.value)} for the same months of 2025, minus one. Our calculation, rounded.`,
      observation_ids: [current.id, prior.id],
      approved_by: APPROVED,
    };
  };

  const us = (seriesId: string) => [find(seriesId, YTD, "US employers"), find(seriesId, YTD_BEFORE, "US employers")] as const;

  /** Sentences the owner approved in a second review. */
  const fresh = (m: Parameters<typeof direct>[0], current: ReturnType<typeof find>, prior: ReturnType<typeof find> | null, digits: number, over: Partial<Metric> = {}): Metric =>
    ({ ...direct(m, current, prior, digits), approved_by: APPROVED, ...over });
  const money = (current: ReturnType<typeof find>, prior: ReturnType<typeof find> | null, digits: number): Partial<Metric> => ({
    display: `$${current.value.toFixed(digits)}`,
    previous: prior && { value: prior.value, display: `$${prior.value.toFixed(digits)}`, period: prior.period },
  });
  const counts = (current: ReturnType<typeof find>, prior: ReturnType<typeof find> | null): Partial<Metric> => ({
    display: count(current.value),
    previous: prior && { value: prior.value, display: count(prior.value), period: prior.period },
  });
  const signs = (current: ReturnType<typeof find>, prior: ReturnType<typeof find>): Partial<Metric> => ({
    display: signed(current.value, 1),
    previous: { value: prior.value, display: signed(prior.value, 1), period: prior.period },
  });

  const over100 = (year: string) => tradingDays(year).filter((o) => o.value >= 100);
  const hundred = { now: over100("2026").length, before: over100("2025").length };
  const overHundred: Metric = {
    ...oilMetric(
      {
        id: "oil-over-100-2026", title: "Days oil cost $100 or more", unit: "days", value: hundred.now, display: String(hundred.now), period: span(now),
        calculation: `Trading days with a price of $100 or more, counted over ${now.length} days in 2026 and ${before.length} in 2025. Our calculation.`,
        sentence: `Brent crude cost $100 a barrel or more on ${hundred.now} trading days to 29 December, against ${hundred.before || "none"} in 2025, in provisional data.`,
      },
      { value: hundred.before, display: String(hundred.before), period: "2025" },
      [...now, ...before],
    ),
    approved_by: APPROVED,
  };

  const COMPANIES = ["Alphabet", "Amazon", "Meta", "Microsoft"];
  const capexNow = COMPANIES.map((c) => find("tech-capex", "2026-01/2026-09", c));
  const capexBefore = COMPANIES.map((c) => find("tech-capex", "2025-01/2025-09", c));
  const sum = (list: { value: number }[]) => round(list.reduce((total, o) => total + o.value, 0), 1);
  const techSpend: Metric = {
    id: "tech-spend-2026", chapter: "tech", title: "Big tech spending on equipment and property", unit: "billion",
    value: sum(capexNow), display: `$${sum(capexNow).toFixed(1)}`, period: "2026-01/2026-09", status: "provisional",
    previous: { value: sum(capexBefore), display: `$${sum(capexBefore).toFixed(1)}`, period: "2025-01/2025-09" },
    calculation: "Sum of cash paid for property and equipment by four companies, January to September of each year. Our calculation.",
    observation_ids: [...capexNow, ...capexBefore].map((o) => o.id),
    sentence: "Alphabet, Amazon, Meta and Microsoft spent $496.7 billion on equipment and property from January to September 2026, in provisional filings.",
    approved_by: APPROVED,
  };
  if (techSpend.value !== 496.7) throw new Error(`Tech spending changed to ${techSpend.value}. Review its sentence.`);

  const seats = (party: string, year: string) => find("house-seats", year === "2026" ? "2026-11-03" : "2024-11-05", `${party}, elected ${year}`);
  const house = (id: string, party: string, sentence: string) =>
    fresh({ id, chapter: "world", title: `US House seats, ${party}`, unit: "seats", sentence }, seats(party, "2026"), seats(party, "2024"), 0,
      { calculation: "Seats as called by news organizations after the 12 December runoffs. Not yet certified." });

  const senate = (party: string, year: string) => find("senate-seats", year === "2026" ? "2026-11-03" : "2024-11-05", `${party}, ${year === "2026" ? "after 2026" : "after 2024"}`);
  const us2 = (seriesId: string) => [find(seriesId, YTD, "US government"), find(seriesId, YTD_BEFORE, "US government")] as const;

  const loss = (series: string, year: string) => find(series, year);
  const losses = (id: string, seriesId: string, title: string, sentence: string) =>
    fresh({ id, chapter: "disasters", title, unit: "billion", sentence }, loss(seriesId, "2026"), loss(seriesId, "2025"), 0, money(loss(seriesId, "2026"), loss(seriesId, "2025"), 0));

  const petrol = [find("petrol-price", "2026", "United States"), find("petrol-price", "2025", "United States")] as const;
  const shares = [find("sp500-return", "2026", "United States"), find("sp500-return", "2025", "United States")] as const;
  const worldShares = [find("msci-world-return", "2026"), find("msci-world-return", "2025")] as const;
  const jobs = [find("us-jobs-added", "2026-01/2026-11", "United States"), find("us-jobs-added", "2025-01/2025-11", "United States")] as const;
  const coal = find("coal-share", "2025");
  const renewables = find("renewables-share", "2025");
  const oilYears = [find("oil-forecast", "2027"), find("oil-forecast", "2026")] as const;
  const ai = [find("ai-spend", "2027"), find("ai-spend", "2026")] as const;

  const added: Metric[] = [
    overHundred,
    house("house-dem-2027", "Democrats", "In provisional results, not yet certified, Democrats won 260 US House seats, up from 215 in 2024."),
    house("house-rep-2027", "Republicans", "In provisional results, not yet certified, Republicans won 175 US House seats, down from 220 in 2024."),
    fresh({ id: "senate-dem-2027", chapter: "world", title: "US Senate seats, Democrats", unit: "seats", sentence: "Provisional results give Democrats 54 US Senate seats, up from 45. Republicans have 44 and independents 2." }, senate("Democrats", "2026"), senate("Democrats", "2024"), 0,
      { calculation: "Seats after the 2026 election as called by the Associated Press, not yet certified.", observation_ids: [senate("Democrats", "2026"), senate("Democrats", "2024"), senate("Republicans", "2026"), senate("Independents", "2026")].map((o) => o.id) }),
    fresh({ id: "gov-cuts-2026", chapter: "jobs", title: "Announced US government job cuts", unit: "job cuts", sentence: "The US government announced 23,794 job cuts from January to November 2026, against 308,091 in those months of 2025, in provisional data." }, ...us2("gov-job-cuts"), 0, counts(...us2("gov-job-cuts"))),
    fresh({ id: "conflicts-2025", chapter: "world", title: "Armed conflicts involving a government", unit: "conflicts", sentence: "Researchers estimate there were 65 armed conflicts involving a government in 2025, the most since 1946." }, find("conflicts", "2025"), null, 0),
    fresh({ id: "refugees-2025", chapter: "world", title: "Refugees", unit: "million", sentence: "An estimated 28.5 million refugees were under the UN refugee agency's mandate at the end of 2025, down from 31.0 million." }, find("refugees", "2025"), find("refugees", "2024"), 1),
    fresh({ id: "petrol-2026", chapter: "economy", title: "US petrol price", unit: "a gallon", sentence: "US petrol averaged $3.83 a gallon in 2026 up to 28 December, against $3.10 in 2025, in provisional data." }, ...petrol, 2,
      { ...money(...petrol, 2), display: "$3.83", calculation: "Average of the weekly prices in each year, 2026 to 28 December. Our calculation." }),
    fresh({ id: "sp500-2026", chapter: "economy", title: "US shares (S&P 500)", unit: "%", sentence: "In provisional data to 30 December, the S&P 500 index of large US shares rose 7.1% in 2026, after 16.4% in 2025." }, ...shares, 1,
      { ...signs(...shares), calculation: "Last close of the year against the last close of the year before, without dividends. Our calculation." }),
    fresh({ id: "msci-world-2026", chapter: "economy", title: "Shares in richer countries (MSCI World)", unit: "%", sentence: "MSCI World, tracking shares in richer countries, returned 7.8% to 30 November 2026, with dividends, in provisional data." }, ...worldShares, 1,
      { ...signs(...worldShares), period: "2026-01/2026-11" }),
    fresh({ id: "fed-rate-2026", chapter: "economy", title: "US central bank rate, top of target range", unit: "%", sentence: "The top of the US central bank's target rate range was 4.25% on 30 December 2026, up from 3.75%, in provisional data." },
      find("fed-rate", "2026-12-30", "United States"), find("fed-rate", "2025-12-31", "United States"), 2),
    techSpend,
    fresh({ id: "internet-2025", chapter: "tech", title: "People using the internet", unit: "%", sentence: "An estimated 74.1% of people used the internet in 2025, up from 72.3% in 2024." }, find("internet-use", "2025"), find("internet-use", "2024"), 1),
    fresh({ id: "data-centre-power-2025", chapter: "tech", title: "Electricity used by data centres", unit: "TWh", sentence: "Data centres used an estimated 485 terawatt-hours of electricity worldwide in 2025, the International Energy Agency says." }, find("data-centre-power", "2025"), null, 0),
    fresh({ id: "us-jobs-2026", chapter: "jobs", title: "US jobs added", unit: "jobs", sentence: "US employers added 777,000 jobs from January to November 2026, against 133,000 in those months of 2025, in provisional data." }, ...jobs, 0, counts(...jobs)),
    fresh({ id: "us-unemployment-2026", chapter: "jobs", title: "US unemployment", unit: "%", sentence: "US unemployment was 4.0% in November 2026, down from 4.5% a year earlier, in provisional data." },
      find("us-unemployment", "2026-11", "United States"), find("us-unemployment", "2025-11", "United States"), 1),
    losses("disaster-losses-2026", "disaster-losses", "Economic losses from natural disasters", "Swiss Re estimates natural disasters caused $210 billion of economic losses in 2026, down from $228 billion in 2025."),
    losses("disaster-insured-2026", "disaster-insured", "Insured losses from natural disasters", "Insurers covered an estimated $90 billion of natural disaster losses in 2026, against $112 billion in 2025."),
    fresh({ id: "renewables-2025", chapter: "energy", title: "World electricity from renewables", unit: "%", sentence: `Renewables made an estimated ${renewables.value.toFixed(1)}% of world electricity in 2025, passing coal at ${coal.value.toFixed(1)}%.` }, renewables, null, 1,
      { observation_ids: [renewables.id, coal.id] }),
    fresh({ id: "oil-2027", chapter: "outlook", title: "Average oil price", unit: "a barrel", sentence: "The US energy agency forecasts Brent crude will average $85 a barrel in 2027, down from $96 in 2026." }, ...oilYears, 0, money(...oilYears, 0)),
    fresh({ id: "ai-spend-2027", chapter: "outlook", title: "World spending on AI", unit: "trillion", sentence: "Gartner forecasts world AI spending of $4.05 trillion in 2027, up from a projected $2.75 trillion in 2026." }, ...ai, 2, money(...ai, 2)),
  ];

  return [
    ...added,
    oilMetric(
      {
        id: "oil-swing-days-2026", title: "Days oil moved more than 5%", unit: "days", value: facts.swings[0] as number, display: String(facts.swings[0]), period: span(now),
        calculation: `Trading days whose price differed by more than 5% from the trading day before, counted over ${now.length} days in 2026 and ${before.length} in 2025. Holidays have no price and are skipped. Our calculation.`,
        sentence: "In provisional data to 29 December 2026, Brent crude moved more than 5% on 50 trading days, against 6 in all of 2025.",
      },
      { value: swings("2025"), display: String(swings("2025")), period: "2025" },
      [...now, lastBefore("2026"), ...before, lastBefore("2025")],
    ),
    extreme("oil-peak-2026", "Highest oil price of 2026", peak, "Brent crude's highest price of 2026, up to 29 December, came on 7 April, in provisional US government data."),
    extreme("oil-low-2026", "Lowest oil price of 2026", low, "Brent crude's lowest price of 2026, up to 29 December, came on 7 January, in provisional US government data."),
    oilMetric(
      {
        id: "oil-average-2026", title: "Average oil price", unit: "a barrel", value: facts.average[0] as number, display: dollars(facts.average[0] as number), period: span(now),
        calculation: `Plain average of ${now.length} daily prices, compared with ${before.length} in 2025. Our calculation.`,
        sentence: "Brent crude averaged about $96 a barrel in 2026 up to 29 December, against $69 in 2025, in provisional data.",
      },
      { value: facts.average[1] as number, display: dollars(facts.average[1] as number), period: "2025" },
      [...now, ...before],
    ),
    shrink("kuwait-2026", "Kuwait", "The IMF projects that Kuwait's economy shrank by 16.7% in 2026, after growing 2.7% in 2025."),
    shrink("iran-2026", "Iran", "The IMF projects that Iran's economy shrank by 7.6% in 2026, after shrinking 0.9% in 2025."),
    { ...shrink("oman-2026", "Oman", "The IMF projects that Oman's economy grew by 4.1% in 2026, after growing 2.4% in 2025."), display: "+4.1" },

    direct({ id: "inflation-2026", chapter: "economy", title: "World inflation", unit: "%", sentence: "The IMF projects that prices rose faster in 2026 than in 2025, reversing three years of cooling." }, find("inflation", "2026"), find("inflation", "2025"), 1),
    direct({ id: "growth-2026", chapter: "economy", title: "World economic growth", unit: "%", sentence: "The IMF projects that the world economy grew more slowly in 2026 than in 2025." }, find("gdp-growth", "2026"), find("gdp-growth", "2025"), 1),
    direct({ id: "inflation-emerging-2026", chapter: "economy", title: "Inflation in emerging and developing economies", unit: "%", sentence: "Projected inflation is almost twice as high in emerging and developing economies as in advanced ones." }, find("inflation", "2026", "Emerging and developing economies"), find("inflation", "2025", "Emerging and developing economies"), 1),
    direct({ id: "inflation-advanced-2026", chapter: "economy", title: "Inflation in advanced economies", unit: "%", sentence: "Advanced economies are also projected to see faster price rises in 2026." }, find("inflation", "2026", "Advanced economies"), find("inflation", "2025", "Advanced economies"), 1),
    direct({ id: "unemployment-2026", chapter: "economy", title: "World unemployment", unit: "%", sentence: "Unemployment is projected to have barely moved in 2026, even as growth slowed." }, find("unemployment", "2026"), find("unemployment", "2025"), 1),

    counted({ id: "ai-cuts-2026", title: "Announced US job cuts citing AI", unit: "job cuts", sentence: "US employers cited AI for 142,393 announced job cuts from January to November 2026, about one in five, in provisional data." }, ...us("ai-job-cuts")),
    change("ai-cuts-change-2026", "Change in cuts citing AI", "ai-job-cuts", "Announced US job cuts citing AI rose 160% from January to November 2026, against the same months of 2025, in provisional data."),
    counted({ id: "cuts-2026", title: "All announced US job cuts", unit: "job cuts", sentence: "US employers announced 692,510 job cuts from January to November 2026, fewer than in those months of 2025, in provisional data." }, ...us("job-cuts")),
    change("cuts-change-2026", "Change in all announced cuts", "job-cuts", "Announced US job cuts fell 41% from January to November 2026, against the same months of 2025, in provisional data."),
    counted({ id: "tech-cuts-2026", title: "Announced US technology job cuts", unit: "job cuts", sentence: "US technology employers announced 178,450 job cuts from January to November 2026, up 16% on the same months of 2025, in provisional data." }, ...us("tech-job-cuts")),
    counted({ id: "tech-layoffs-2026", title: "Tech layoffs worldwide", unit: "people", sentence: "The Layoffs.fyi tracker had recorded 165,464 tech company employees laid off worldwide in 2026 by 31 December, a provisional count." }, find("tech-layoffs", "2026", "Tech companies worldwide"), find("tech-layoffs", "2025", "Tech companies worldwide")),
    direct({ id: "ai-adoption-2025", chapter: "tech", title: "Organizations using AI", unit: "%", sentence: "In a 2025 business survey, nearly nine in ten organizations said they use AI somewhere in their work." }, find("ai-adoption", "2025", "Surveyed organizations"), find("ai-adoption", "2024", "Surveyed organizations"), 0),

    direct({ id: "growth-2027", chapter: "outlook", title: "World economic growth", unit: "%", sentence: "The IMF forecasts a partial recovery in growth, and says the risks lean toward a worse result." }, find("gdp-growth", "2027"), find("gdp-growth", "2026"), 1),
    direct({ id: "inflation-2027", chapter: "outlook", title: "World inflation", unit: "%", sentence: "The IMF forecasts that inflation will ease in 2027, back to its 2025 level." }, find("inflation", "2027"), find("inflation", "2026"), 1),
    direct({ id: "unemployment-2027", chapter: "outlook", title: "World unemployment", unit: "%", sentence: "The ILO forecasts almost no change in unemployment in 2027." }, find("unemployment", "2027"), find("unemployment", "2026"), 1),
  ];
}
