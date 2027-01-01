# Methodology

## How sources were chosen

The original producer comes first. Figures without a data service the pipeline downloads are copied by hand into `data/raw/manual`, each with the sentence, table row or series it came from.

| Figure | Source |
|---|---|
| Daily Brent oil price, 2025 and 2026 | US Energy Information Administration (EIA), via FRED |
| Oil price forecast for 2027 | EIA Short-Term Energy Outlook, 8 December 2026 |
| Growth, inflation | IMF World Economic Outlook, October 2026 |
| Unemployment, world | ILO modelled estimates |
| War and first ceasefire dates | House of Commons Library, UN News |
| US House and Senate | Roll Call and NPR (both reporting Associated Press calls), House and Senate history pages |
| Armed conflicts | Uppsala Conflict Data Program |
| Refugees | UNHCR data service |
| US petrol, US target interest rate | EIA and Federal Reserve, via FRED |
| US shares, world shares | S&P 500 via FRED, MSCI factsheet |
| Big tech spending | Company filings at the US Securities and Exchange Commission |
| World AI spending | Gartner, 12 November 2026 |
| Data centre electricity | International Energy Agency |
| Internet use | World Bank (ITU data) |
| US job cuts | Challenger, Gray & Christmas, November 2026 report |
| US jobs and unemployment | US Bureau of Labor Statistics, via FRED |
| Tech layoffs worldwide | Layoffs.fyi, read 31 December 2026 |
| AI adoption | Stanford HAI AI Index 2026 |
| Disaster losses | Swiss Re, 16 December 2026 |
| Electricity from renewables and coal | Ember |
| 2027 election dates | Electoral commissions and governments of Nigeria, France, Mexico, Kenya and Argentina |

## How values are labelled

Values for 2026 are never labelled as final. Each is projected (IMF and ILO), provisional (running or recent counts) or forecast. Every value for 2027 is a forecast. House and Senate results are provisional: news organizations have called them, but they are not certified.

## What we calculated

- **Daily oil move:** the price against the trading day before. Holidays are blank in the file and are skipped.
- **Days oil moved more than 5%, and days at $100 or more:** counts over the daily prices.
- **Average oil price and average US petrol price:** plain averages of the daily or weekly prices.
- **S&P 500 change:** the last close of each year against the last close of the year before. For 2026 it runs to 30 December.
- **Big tech spending:** cash paid for property and equipment by Alphabet, Amazon, Meta and Microsoft, added together. Microsoft's year ends in June, so calendar years are built from half-year filings. Meta's latest restated figures are used. It is not all for AI.
- **US jobs added:** the change in the number of US jobs outside farming between two months.
- **Changes in job cuts:** one count divided by the count for the same months of 2025, minus one.
- **Other reasons:** every stated reason outside the ten largest, added together.
- **Open House seats:** 435 minus the seats called for both parties.

Everything else is shown as published.

## Things that are not like for like

- **S&P 500 and MSCI World.** The S&P figure is US large companies, price only, to 30 December. The MSCI figure is shares in richer countries, with dividends, to 30 November.
- **Refugees.** The 28.5 million counts refugees under the UN refugee agency's mandate. The agency's 41.6 million headline counts more groups, including Palestine refugees. Only the first is used, so the two years compare.
- **Challenger and Layoffs.fyi** are never added together or compared. One counts announcements by US employers, the other tracks technology companies worldwide.
- **Disaster losses.** The ten-year average, 2025 and 2026 all come from Swiss Re's December release. Its longer history series uses different totals and is not used.

## What was left out, and why

- **Disaster deaths.** No worldwide count for 2026 was found. Counts for single disasters are disputed or still changing, so no death figure is shown. A lower money loss does not mean fewer lives were lost.
- **World Bank growth figures** weight countries differently from the IMF, so only the IMF is used.
- **A 2024 renewables share and a 2026 AI adoption figure** were not found.

## Limits

- 2026 oil prices run to 29 December and may be revised.
- The April ceasefire was the first one. A second deal followed in June, and fighting returned in July.
- Announced job cuts are plans, not completed layoffs. Stated reasons are what employers said, not proven causes. A large part of the fall in announced US cuts is US government cuts, which were high in 2025.
- Recent US jobs figures are revised, and a yearly revision is due in February 2027.
- AI spending for both 2026 and 2027 is Gartner's forecast.
- The 2027 election dates are scheduled dates. France's formal decree was not checked, and Argentina's date follows from its electoral law.

## Licences to settle before publishing widely

The terms of these sources may limit showing their figures: S&P Dow Jones Indices (S&P 500), MSCI, Gartner, Swiss Re and the Associated Press. IMF reuse needs permission for commercial use. Each source's licence is recorded in the data file.
