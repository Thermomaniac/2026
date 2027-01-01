# Data registry: 2026 gaps (Phase A)

Researched 31 December 2026. "Verified" means the source page, file or API record was opened and the figure read there. "Secondary" means an opened page that is not the original publisher. "Unverified" items are in the last section and must not go on screen.

## Inflation chart: is the first year really 2016?

Yes. It is not a typo for 2026. The series runs 2016 to 2027 (IMF WEO, October 2026, PCPIPCH; `pipeline/parse.ts` keeps 2016 to 2027). 2016 to 2025 are estimates, 2026 is projected, 2027 is forecast.

| Year | World | Advanced | Emerging and developing |
|---|---|---|---|
| 2016 | 2.7 | 0.7 | 4.4 |
| 2017 | 3.3 | 1.7 | 4.5 |
| 2018 | 3.6 | 2.0 | 4.9 |
| 2019 | 3.6 | 1.4 | 5.2 |
| 2020 | 3.3 | 0.7 | 5.3 |
| 2021 | 4.7 | 3.1 | 5.9 |
| 2022 | 8.7 | 7.3 | 9.6 |
| 2023 | 6.7 | 4.6 | 8.2 |
| 2024 | 5.8 | 2.6 | 8.0 |
| 2025 | 4.1 | 2.5 | 5.2 |
| 2026 (projected) | 4.7 | 3.1 | 5.7 |
| 2027 (forecast) | 4.1 | 2.7 | 5.1 |

## 1. Politics and geopolitics

| id | Headline | Series | Status | Source | Definition | Trap |
|---|---|---|---|---|---|---|
| pol-house | US House: Democrats 260, Republicans 175, 0 not called | Seats D / R at start of Congress: 2015 188/247; 2017 194/241; 2019 235/199; 2021 222/212; 2023 213/222; 2025 215/220; 2027 260/175 | Prior years actual. 2027 is AP race calls, not certified | [House History](https://history.house.gov/Institution/Party-Divisions/Party-Divisions/) (party divisions table); [AP results via NPR](https://apps.npr.org/2026-election-results/house.html), updated 29 Dec 2026 | Seats by party, 435 total | Two sources and two moments (opening day vs election calls). Vacancies differ. Corrected 31 Dec: 260 / 175 / 0 after the 12 Dec Louisiana runoffs ([Roll Call, citing AP](https://rollcall.com/2026/12/12/louisiana-republicans-runoff-elections-miguez-firment)). The NPR page was stale. Called by news organizations, not yet certified |
| pol-senate | US Senate: Democrats 54, Independents 2, Republicans 44 | Single figure (+9 net Democratic) | AP calls, not certified | [AP results via NPR](https://apps.npr.org/2026-election-results/senate.html), updated 29 Dec 2026 | All 100 seats | Election-night copy reported fewer flips. Independents' caucus not checked |
| pol-refugees | Refugees 41.6 million at end 2025, down 3% | UNHCR refugees (millions, narrow definition): 2016 17.2; 2017 19.9; 2018 20.4; 2019 20.4; 2020 20.7; 2021 21.3; 2022 29.4; 2023 31.6; 2024 31.0; 2025 28.5 | Actual | [UNHCR Population API](https://api.unhcr.org/population/v1/population/?yearFrom=2016&yearTo=2025&limit=20); [UN News, June 2026](https://news.un.org/en/story/2026/06/1167693) | API: refugees under UNHCR mandate only | The 41.6m headline adds other people needing protection and Palestine refugees. Do not mix with the 28.5 series |
| pol-returns | 14.7 million displaced people returned home in 2025 | Single (4.4m refugees, 10.3m internally displaced) | Actual | [UN News](https://news.un.org/en/story/2026/06/1167693), June 2026 | Returns during 2025 | Returns are not always safe or voluntary |
| pol-conflicts | 65 state-based conflicts in 2025, most since 1946 | Also 13 wars, 8 between states (2 in 2023), about 244,600 deaths in organised violence | Actual for 2025 | [UCDP, Uppsala University](https://www.uu.se/en/news/2026/2026-06-09-ucdp-record-number-of-conflicts-between-states), 9 Jun 2026 | Conflict involving a government with 25+ battle deaths in a year | Covers 2025, not 2026. Previous high 59 (2023) |

Iran war and Hormuz timeline (all 2026). Sources: [Wikipedia: war](https://en.wikipedia.org/wiki/2026_Iran_war), [Wikipedia: Hormuz crisis](https://en.wikipedia.org/wiki/2026_Strait_of_Hormuz_crisis) (both secondary, both read only in part), [CNBC 29 Dec](https://www.cnbc.com/2026/12/29/us-trump-iran-war-oil.html), [EIA STEO 8 Dec](https://www.eia.gov/outlooks/steo/report/global_oil.php).

| Date | Event |
|---|---|
| 28 Feb | US and Israeli strikes begin; Iran's supreme leader killed; strait largely blocked |
| 4 Mar | Iran declares the strait closed |
| 8 Apr | Two-week ceasefire |
| 13 Apr | US blockade of Iranian ports begins after Islamabad talks fail |
| 21 Apr | Ceasefire extended with no end date |
| 17 Jun | Islamabad Memorandum signed (a deal was announced about 14 Jun) |
| 20 Jun | Iran says it has closed the strait again (US disputes) |
| 8 Jul | Truce breaks down after attacks on commercial ships |
| 25 Aug | US says mines cleared from the shipping lanes |
| 29 Dec | No formal ceasefire reported; US blockade in place; new tanker attacks and mine strikes reported |

Disagreement: the Hormuz article says the blockade ran 13 April to 29 May, while CNBC says it is in place now (probably reimposed). Do not print an end date. EIA: Middle East oil shut-ins peaked at 10.9 million barrels a day in May, 3.2 in November.

Balance. Worse: record number of state conflicts, the Iran war. Better: forced displacement fell for the first time in a decade, 14.7 million returns (2025). Unchanged: war not settled.

## 2. Technology and AI

| id | Headline | Series | Status | Source | Definition | Trap |
|---|---|---|---|---|---|---|
| tech-capex | Four US tech giants spent $497bn on equipment in Jan to Sep 2026, more than all of 2025 ($376bn) | Alphabet + Microsoft + Amazon + Meta, $bn, calendar years: 2016 31.6; 2017 40.6; 2018 66.7; 2019 69.1; 2020 95.2; 2021 127.6; 2022 151.1; 2023 147.2 (Meta restated); 2024 228.3; 2025 376.1; 2026 Jan to Sep 496.7 (same months 2025: 257.4) | Actual, filed. Sums computed by us | SEC XBRL company facts: [Alphabet](https://data.sec.gov/api/xbrl/companyconcept/CIK0001652044/us-gaap/PaymentsToAcquirePropertyPlantAndEquipment.json), [Microsoft](https://data.sec.gov/api/xbrl/companyconcept/CIK0000789019/us-gaap/PaymentsToAcquirePropertyPlantAndEquipment.json), [Amazon](https://data.sec.gov/api/xbrl/companyconcept/CIK0001018724/us-gaap/PaymentsToAcquireProductiveAssets.json), [Meta](https://data.sec.gov/api/xbrl/companyconcept/CIK0001326801/us-gaap/PaymentsToAcquirePropertyPlantAndEquipment.json); latest 10-Q late Oct 2026 | Cash paid for property and equipment | Microsoft's June fiscal year converted to calendar using half-year filings. Gross, excludes finance leases, so lower than company "capex" guidance. Not only AI. 2026 is nine months. Later restatements used where filed |
| tech-aispend | Worldwide AI spending $2.75tn in 2026 | 2027: $4.05tn (+47.5%) | Forecast (both years) | [Gartner](https://www.gartner.com/en/newsroom/press-releases/2026-11-12-gartner-forecasts-artificial-intelligence-infrastructure-spending-to-represent-59-percent-of-total-global-artificial-intelligence-spending-in-2027), 12 Nov 2026 | All AI hardware, software, services | Revised upward during 2026. Broad definition |
| tech-power | Data centres used 485 TWh in 2025, projected 950 TWh in 2030 | Two points | 2025 estimate, 2030 projected | [IEA, Key Questions on Energy and AI](https://www.iea.org/reports/key-questions-on-energy-and-ai/executive-summary), 2026 | All data centres, not only AI | About 3% of world demand in 2030. Demand grew 17% in 2025 |
| tech-internet | 74% of people used the internet in 2025 | % of population: 2016 43.8; 2017 46.6; 2018 49.7; 2019 53.9; 2020 60.3; 2021 64.0; 2022 67.5; 2023 70.2; 2024 72.3; 2025 74.1 | Actual / estimate | [World Bank IT.NET.USER.ZS](https://data.worldbank.org/indicator/IT.NET.USER.ZS), updated 16 Dec 2026 | Individuals using the internet, world | Lags one year; ITU-based estimates |
| tech-ev | Electric cars: over 20 million sold in 2025, about 25% of new cars | 2026 expected about 29% | 2025 actual, 2026 forecast | [IEA Global EV Outlook 2026](https://www.iea.org/reports/global-ev-outlook-2026/trends-in-electric-cars); [IEA update](https://www.iea.org/reports/electric-car-markets-in-a-time-of-uncertainty/executive-summary) | Battery electric and plug-in hybrid | Earlier 2026 outlook said 28%. No verified 10-year series |
| tech-malaria | Malaria vaccine prevented about 1 in 8 deaths among eligible young children | Single (13% lower mortality), Ghana, Kenya, Malawi, 2019 to 2023 | Actual, published study | [UN News](https://news.un.org/en/story/2026/05/1167472), 8 May 2026 (reports a Lancet study) | All-cause deaths among eligible children in vaccinating areas | Secondary report of the study. Medical progress, not AI |

Balance. Worse: data centre power demand. Better: internet access, malaria vaccine, electric cars. Unchanged or debated: whether AI spending pays off.

## 3. Economy and markets

| id | Headline | Series | Status | Source | Definition | Trap |
|---|---|---|---|---|---|---|
| mkt-sp500 | S&P 500 up 7.1% in 2026 to 30 Dec (7,331.44) | Price return %: 2018 -6.2; 2019 28.9; 2020 16.3; 2021 26.9; 2022 -19.4; 2023 24.2; 2024 23.3; 2025 16.4; 2026 7.1 | Actual; computed by us from year-end closes | [FRED SP500](https://fred.stlouisfed.org/series/SP500) | Index price only, no dividends | 2016 and 2017 not available (series starts Jan 2017). 2026 is one day short |
| mkt-msci | MSCI World +7.8% in 2026 to 30 Nov | Gross return %, USD: 2016 8.2; 2017 23.1; 2018 -8.2; 2019 28.4; 2020 16.5; 2021 22.4; 2022 -17.7; 2023 24.4; 2024 19.2; 2025 21.6; 2026 to 30 Nov 7.8 | Actual | [MSCI factsheet](https://www.msci.com/documents/10199/255599/msci-world-index.pdf), 30 Nov 2026 | Developed markets, with dividends | Commercial reuse may need MSCI permission. Not comparable with S&P price return |
| mkt-fed | US Fed top rate 4.25% in December | 2026: 3.75 (Jan to Aug), 4.00 (Sep to Nov), 4.25 (Dec) | Actual | [FRED DFEDTARU](https://fred.stlouisfed.org/series/DFEDTARU) | Upper limit of target range | US only |
| mkt-cpi | US inflation 3.7% in the year to Nov | 2026 monthly %: 2.4, 2.4, 3.3, 3.8, 4.2, 3.5, 3.3, 3.4, 3.7, (Oct missing), 3.7 | Actual | [FRED CPIAUCSL](https://fred.stlouisfed.org/series/CPIAUCSL) | Year on year, seasonally adjusted index | October gap. Differs from IMF annual averages |

Balance. Worse: inflation back up, rate rises. Better: stocks rose a fourth year. Unchanged: global growth near 3% (IMF 3.1 for 2026).

## 4. Jobs

| id | Headline | Series | Status | Source | Definition | Trap |
|---|---|---|---|---|---|---|
| job-payrolls | US added 777,000 jobs in Jan to Nov 2026 (116,000 in all of 2025) | Net change, thousands: 2016 2,331; 2017 2,115; 2018 2,286; 2019 1,985; 2020 -9,246; 2021 7,268; 2022 4,526; 2023 2,515; 2024 1,459; 2025 116; 2026 (11 months) 777 | Actual, recent months provisional; sums by us | [FRED PAYEMS](https://fred.stlouisfed.org/series/PAYEMS); [BLS](https://www.bls.gov/news.release/empsit.nr0.htm), 4 Dec 2026 | Non-farm payrolls, seasonally adjusted | Benchmark revisions. 2026 partial. November was -6,000 |
| job-unrate | US unemployment 4.0% in Nov, lowest of 2026 | Annual average %: 2016 4.9; 2017 4.4; 2018 3.9; 2019 3.7; 2020 8.1; 2021 5.4; 2022 3.7; 2023 3.6; 2024 4.0; 2025 4.3. 2026 monthly: 4.3, 4.4, 4.3, 4.3, 4.3, 4.2, 4.1, 4.1, 4.2, 4.1, 4.0 | Actual | [FRED UNRATE](https://fred.stlouisfed.org/series/UNRATE); [BLS](https://www.bls.gov/news.release/empsit.nr0.htm) | Unemployed share of labour force | 2025 average lacks October |
| job-ilo | World unemployment about 4.9%, 186 million, in 2026 | Single | Projected | [ILO](https://www.ilo.org/resource/news/global-job-quality-stagnates-despite-resilient-growth), 14 Jan 2026 | ILO global rate | Existing project data (later edition) says 5.0. Use one; the later 5.0 is preferred |

Balance. Worse: US announced cuts citing AI rose (Challenger, existing). Better: US hiring above 2025, unemployment down late in the year. Unchanged: world unemployment about 5%.

## 5. Energy and consumer prices

| id | Headline | Series | Status | Source | Definition | Trap |
|---|---|---|---|---|---|---|
| en-solar | Solar power grew 30% in 2025 to 2,778 TWh | TWh: 2015 256; 2022 1,333; 2023 1,664 (derived); 2024 2,143; 2025 2,778 | Actual | [Ember Global Electricity Review 2026](https://ember-energy.org/latest-insights/global-electricity-review-2026/2025-in-review/), 21 Apr 2026 | World solar generation | 2023 = 2,143 minus stated 479 rise. Gaps between 2015 and 2022 |
| en-renew | Renewables passed coal in 2025: 33.8% vs 33.0% | Renewables share: 2015 23.0; 2025 33.8. Wind plus solar: 2015 4.5; 2025 17.3 | Actual | same | Share of world electricity generation | Electricity only, not all energy |
| en-access | 91.9% of people had electricity in 2024 | %: 2016 88.1; 2017 88.9; 2018 89.8; 2019 90.1; 2020 90.4; 2021 91.3; 2022 91.3; 2023 91.6; 2024 91.9 | Actual / estimate | [World Bank EG.ELC.ACCS.ZS](https://data.worldbank.org/indicator/EG.ELC.ACCS.ZS) | Share of population with access | Ends 2024 |
| pr-petrol | US petrol averaged $3.83 a gallon in 2026 (2025: $3.10) | $/gal: 2016 2.14; 2017 2.42; 2018 2.72; 2019 2.60; 2020 2.17; 2021 3.01; 2022 3.95; 2023 3.52; 2024 3.30; 2025 3.10; 2026 3.83 | Actual (2026 to 28 Dec); averages by us | [FRED GASREGW](https://fred.stlouisfed.org/series/GASREGW) (EIA) | Regular grade, all formulations, average of weekly prices | US only, nominal. Weekly price was 4.35 on 5 Oct and 3.32 on 28 Dec; yearly peak week not checked |
| pr-food | World food price index 132.0 in Nov 2026, up 5.4% on a year | Single; 17.6% below March 2022 peak | Actual | [FAO](https://www.fao.org/worldfoodsituation/foodpricesindex/en/), 4 Dec 2026 | 2014 to 2016 = 100 | Monthly, nominal. Annual series not retrieved |

Balance. Worse: petrol and food dearer. Better: solar and renewables records, wider electricity access. Unchanged: coal still 33% of power.

## 6. Natural disasters

| id | Headline | Series | Status | Source | Definition | Trap |
|---|---|---|---|---|---|---|
| dis-2026 | Insured natural catastrophe losses about $90bn in 2026, down from $112bn | 2026 vs 2025 vs 10-year average: insured 90 / 112 / 122; economic 210 / 228 / 287 ($bn) | Preliminary | [Swiss Re](https://www.swissre.com/press-release/Global-insured-natural-catastrophe-losses-in-2026-fall-below-USD-100-billion-for-first-time-in-seven-years/d46ec198-1fd7-43d6-91e9-ece88dc58fde), 16 Dec 2026 | Natural catastrophes only. No single event above $10bn | Will be revised. Release says first year under $100bn in seven, which conflicts with the older figure below showing 2025 at 95 |
| dis-series | Economic losses $205bn in 2025 | Insured / uninsured, $bn 2025 prices: 2016 50/140; 2017 175/265; 2018 95/115; 2019 55/100; 2020 95/125; 2021 115/185; 2022 125/165; 2023 100/185; 2024 125/185; 2025 95/110 | Actual (as of early 2026) | [Swiss Re sigma 1/2026](https://www.swissre.com/dam/jcr%3A4b5669a3-b7e2-4682-bf96-a597085958a6/sigma-1-2026-natural-catastrophes-report.pdf), Figure 2 | Figure 2 chart values, rounded to 5 | Same report and December release give other 2025 totals (107 to 112 insured, 220 to 235 economic). Never join the 2026 figure to this line |
| dis-deaths | 17,929 dead or missing in disasters in 2025 (2024: 14,125) | Natural only: 2025 15,425; 2024 10,864 | Actual | same report, Figure 24 | Includes missing; total includes man-made | 2026 count not published |
| dis-events | 190 natural catastrophes in 2025 | Events: 2016 187; 2017 181; 2018 172; 2019 196; 2020 183; 2021 177; 2022 177; 2023 209; 2024 218; 2025 190 | Actual | same report, events chart | Events above sigma thresholds | Thresholds matter; 2026 not published |

Balance. Worse: losses still large; 2025 deaths up on 2024. Better: 2026 losses below 2025 and the 10-year average. Unchanged: more than half of losses uninsured. No temperature data included.

## 7. 2027 forecasts and calendar

| id | Domain | Value | Status | Source | Trap |
|---|---|---|---|---|---|
| f27-growth | Economy | World growth 2027: IMF 3.4; OECD 3.3 (2026: 3.2); World Bank 2.8 (2026: 2.5) | Forecast | IMF (existing); [OECD](https://www.oecd.org/en/about/news/press-releases/2026/12/oecd-economic-outlook-growth-holds-but-buffers-are-wearing-thin), 4 Dec 2026; [World Bank](https://www.worldbank.org/en/news/press-release/2026/06/11/global-economic-prospects-june-2026-press-release), 11 Jun 2026 | Different weights and dates. World Bank is six months old |
| f27-inflation | Prices | G20 inflation 3.9% (2026) to 3.7% (2027) | Forecast | OECD, as above | G20, not world |
| f27-oil | Oil | Brent average $85 in 2027 vs $96 in 2026 (2025: $69; 2024: $81) | Forecast (2024 and 2025 actual) | [EIA STEO](https://www.eia.gov/outlooks/steo/report/global_oil.php), 8 Dec 2026 | Depends on Hormuz. 2026 includes a December estimate |
| f27-ai | Tech | AI spending $4.05tn, +47.5% | Forecast | Gartner, as above | Revised often |
| f27-jobs | Jobs | World unemployment 5.0% | Projected | ILO (existing) | January edition used 4.9 for 2026 |
| f27-votes | Politics (calendar, not forecast) | Nigeria 16 Jan; France presidential first round 11 Apr; Mexico midterms 6 Jun; Kenya 10 Aug; Argentina 24 Oct. More than 40 countries vote | Scheduled | [Euronews](https://www.euronews.com/2026/12/26/elections-2027-votes-in-over-40-countries-to-reshape-international-politics), 26 Dec 2026 (secondary) | Dates can move (France moved in Dec). Check electoral commissions before launch. Ignore the article's polls |

Balance. Better if forecasts hold: growth firmer, oil and inflation lower. Worse or open: more AI disruption, war unresolved. Unchanged: unemployment near 5%.

## Rejected or unverified

- Total forcibly displaced 117.8m (end 2025) and 118.2m (mid 2026): search summaries only; unhcr.org refused automated access.
- State conflict series 2016 to 2024: only 2023 (59) confirmed in passing; PRIO or UCDP dataset needed.
- Count of national elections or voters in 2026: no source found.
- EV share series 2016 to 2024: IEA chart data not readable.
- Renewables share for each year 2016 to 2024: Ember chart is an image.
- FAO annual food index 2016 to 2025: data file blocked automated access.
- Company 2026 capex guidance (about $725bn to $760bn): news search only. Use filed actuals.
- IEA "big tech capex over $400bn in 2025, +75% in 2026": verified, but a different company set from tech-capex; do not mix.
- S&P 500 end-2027 target 8,150 (Reuters poll, Nov): seen only on a trading broker's aggregator page of doubtful quality. Not recommended.
- Gold 2026: nothing verified.
- Swiss Re "$148bn for 2026": a trend projection from early 2026, superseded by the $90bn preliminary figure.
- UN child deaths 4.9 million (2024): search only. The verified alternative is the World Bank under-5 mortality rate per 1,000 births: 2016 41.7; 2017 40.9; 2018 40.0; 2019 39.6; 2020 39.2; 2021 39.6; 2022 40.0; 2023 38.3; 2024 37.4 ([SH.DYN.MORT](https://data.worldbank.org/indicator/SH.DYN.MORT)). This one is verified and usable as a "Better" chart, latest year 2024.
- Munich Re, Gallagher Re, Aon loss series: no full year-by-year table found; Aon's 2025 figures differ from Swiss Re.

## Added in phase B (31 December 2026)

| id | Number | Source | Note |
|---|---|---|---|
| oil-over-100 | 98 of 251 trading days at $100 or more in 2026 to 29 Dec; none in 2025 | [FRED DCOILBRENTEU](https://fred.stlouisfed.org/series/DCOILBRENTEU) (EIA) | Our count. Provisional |
| pol-senate | 54 Democrats, 2 independents, 44 Republicans (2025: 45, 2, 53) | [NPR (AP)](https://apps.npr.org/2026-election-results/senate.html); [US Senate](https://www.senate.gov/history/partydiv.htm) | Called, not certified |
| job-gov-cuts | US government announced cuts 23,794 in Jan to Nov 2026 (308,091 in 2025) | [Challenger, November 2026](https://www.challengergray.com/wp-content/uploads/2026/12/Challenger-Report-November-2026.pdf) | Government row of the industry table |
| war-dates | War began 28 Feb; first ceasefire 8 April (7 April US time); second deal signed 17 June; fighting returned in July | [Commons Library](https://commonslibrary.parliament.uk/research-briefings/cbp-10521); [UN News 28 Feb](https://news.un.org/en/story/2026/02/1167059); [UN News 12 Jul](https://news.un.org/en/story/2026/07/1167923) | |
| elections | Nigeria 16 Jan; France 11 Apr; Mexico 6 Jun; Kenya 10 Aug; Argentina 24 Oct 2027 | [INEC](https://inecnigeria.org/elections/calendar); [info.gouv.fr](https://info.gouv.fr/actualite/presidentielle-2027-les-dates-officielles); [INE](https://ine.mx/voto-y-elecciones/elecciones-2027); [IEBC](https://iebc.or.ke/uploads/resources/3MMJlcBEs1.pdf); [Electoral Code art. 53](https://argentina.gob.ar/normativa/nacional/norma-19442/actualizacion) | France moved its date on 23 December from 18 April |

Disaster deaths are not published: no worldwide 2026 count was found.
