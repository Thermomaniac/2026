# Version 1 gate

Kept by the Clarity, Hierarchy and Fact agent. One table per round. "Opened" means I read the page, file or data myself. "Search" means I only saw the search result text.

## Round 1: facts (31 December 2026)

Scope: every new number in the chart list of docs/v1.md. Screens were not checked. The owner's earlier approved numbers were not rechecked.

### Numbers

| # | Item | Result | Evidence | Fix needed |
|---|---|---|---|---|
| 1 | US House 2027: 260 / 173 / 2 not called | **FAIL** | Opened NPR (AP): still shows 260 / 173 / 2, updated 29 Dec. That page is stale. The last two seats, Louisiana 5 and 6, were won by Republicans on 12 Dec. Opened Roll Call 12 Dec (cites AP): 260 to 175. Opened NBC, updated 16 Dec: 260 / 175 / 0. Opened Wikipedia: 260 / 175. | 260 / 175 / 0. See fix A. |
| 2 | US House 2025: 215 / 220 | PASS | Opened history.house.gov. | None |
| 3 | 65 state conflicts in 2025, most since 1946 | PASS | Opened Uppsala University release. | Show the year 2025. |
| 4 | Refugees 41.6 million, end of 2025, down 3% | PASS | Opened UN News. The UNHCR data service gives 28.5 million on a narrower definition. | Show 2025. Never mix with the 28.5 series. |
| 5 | US petrol $3.83 in 2026, $3.10 in 2025 | PASS | Recomputed from FRED GASREGW: 3.8250 over 52 weeks, 3.097. | Say US, per gallon, average. |
| 6 | S&P 500, 2018 to 2025 | PASS | Recomputed from FRED year-end closes. All eight match. | None |
| 7 | S&P 500 2026: +7.1% to 30 Dec (7,331.44) | PASS | Same file, last close 30 Dec. | Say "to 30 December", or refresh after the 31 Dec close. |
| 8 | MSCI World 2026: +7.8% to 30 Nov | PASS | Opened the factsheet PDF: 7.79, gross, US dollars. | Say "to 30 November, with dividends". It is not like for like with the S&P figure. |
| 9 | Fed top rate 4.25% | PASS | FRED DFEDTARU: 3.75 to 4.00 in September, 4.25 from 10 December. | Say "upper limit". |
| 10 | Big four spending: 2016 to 2019, 2024 (228.3), 2025 (376.1), Jan to Sep 2026 (496.7), Jan to Sep 2025 (257.4) | PASS | Recomputed from the four companies' SEC filings, Microsoft moved to calendar years. | None |
| 11 | Big four spending: 2020 to 2023 | **FAIL** (small) | The registry says later restatements are used, but these four years use Meta's first filings. | See fix B. |
| 12 | Internet users 74.1% in 2025 | PASS | World Bank data service, updated 16 Dec 2026. | Show 2025. |
| 13 | Data centres 485 TWh in 2025 | PASS | Opened IEA summary. | Show 2025. All data centres, not only AI. |
| 14 | US jobs: +777,000 Jan to Nov 2026, +116,000 in 2025 | PASS | Recomputed from FRED PAYEMS. BLS release opened: November was -6,000, and September and October were revised down 78,000 together. | Compare the same months: +133,000 in Jan to Nov 2025. Call 2026 provisional. A cut of about 79,000 to the March 2026 level is due in February (search). |
| 15 | US unemployment 4.0% in November | PASS | Opened BLS; FRED UNRATE shows it is the lowest month of 2026. | Say November. |
| 16 | Disaster losses: 210 / 228 / 287 total, 90 / 112 / 122 insured | PASS | Opened the Swiss Re release of 16 Dec. All six are the "Nat cat" rows of one table. | Call 2026 preliminary. The average is 2016 to 2025. |
| 17 | Disaster deaths 2025: 17,929 | PASS as a number | Opened sigma 1/2026: dead or missing, including man-made disasters. Natural only is 15,425. | Do not use it on this screen. See fix C. |
| 18 | Renewables 33.8% of electricity in 2025, coal 33.0% | PASS | Opened Ember. | Electricity, not all energy. |
| 19 | Brent forecast $85 in 2027, $96 in 2026 | PASS | Opened EIA outlook, 8 Dec. | 2027 is a forecast. 2026 includes an estimate for December. |
| 20 | AI spending $2.75tn in 2026, $4.05tn in 2027 | PASS | Opened Gartner, 12 Nov: 2,746 and 4,050 billion, up 47.5%. | Both years are Gartner forecasts. |
| 21 | Days with oil at $100 or more | PASS, not in the registry | I count 98 of 251 trading days in the FRED copy of the EIA prices, to 29 Dec. | Add it to the registry. The build must give 98. |
| 22 | War began 28 February | PASS | Opened Wikipedia; several news timelines agree (search). 28 Feb was a Saturday, so the first price after it is 2 March. | None |
| 23 | Ceasefire 8 April | PASS as a date | Opened Wikipedia; news timelines say 7 or 8 April depending on time zone (search). | The label needs fix D. |
| 24 | 2027 votes: Nigeria 16 Jan, France 11 Apr, Mexico 6 Jun, Kenya 10 Aug, Argentina 24 Oct | PASS | Opened Euronews. National sources agree on each date (search). | France's formal decree is not published yet. Say "scheduled". |

### Balance

| # | Item | Result | Evidence | Fix needed |
|---|---|---|---|---|
| 25 | Disasters screen | **FAIL** | It would show 2026 losses falling, beside a death count from 2025. A reader would conclude 2026 was a mild year. It was not, in lives: 6,509 dead in Venezuela's June earthquakes and 4,568 in Nepal's August flood (opened Kazinform year-end list, 31 Dec). | See fix C. |
| 26 | Oil screen, "ceasefire" label | **FAIL** | A lone "ceasefire" label reads as the end of the war. The truce broke down on 8 July (Wikipedia, opened). CNBC, 29 Dec, reports no formal ceasefire. | See fix D. |
| 27 | Jobs screen, cuts down 41% | PASS with a note | Opened the Challenger PDF: government cuts fell from 308,091 to 23,794, which is 59% of the whole fall. Without government, cuts fell about 22% (my sum). | Add one plain line: "Much of the fall is government cuts, which were unusually high in 2025." |
| 28 | Politics screen | PASS with a note | Counts only, neutral. But it leaves out that the Senate changed hands too: 54 Democrats, 2 independents, 44 Republicans (NPR, search). NBC, opened, shows 56 to 44. | Add the Senate in the note or source panel. |
| 29 | Whole set | PASS with a note | Better and worse are both present: stocks, US hiring, internet access and renewables against prices, war, conflicts and AI job cuts. The set leans on the US: House, S&P, Fed, petrol, jobs, job cuts. | Label every US figure "US". |

### Fixes

- **A. House.** Set `house-dem-2027` 260, `house-rep-2027` 175, open 0. Remove the white coins, the `seats:open` label and any "not called" words. Cite Roll Call (12 Dec) or NBC beside history.house.gov, not the NPR page alone. Correct pol-house in the registry.
- **B. Spending.** 2020: 95.2. 2021: 127.6. 2022: 151.1. 2023: 147.2. (Registry has 95.1, 127.5, 151.3, 147.5.)
- **C. Disasters.** Replace `disaster-deaths-2025` with 2026 deaths: Venezuela earthquakes, June, 6,509 (official count, 24 August) and Nepal flood, August, 4,568 (disaster authority, 24 December). Headline must say losses in money fell, not that disasters eased. Data must open an original report for each count first. Both are disputed or still moving: Nepal's figure was reported as 5,366 on 3 December, and Wikipedia lists about 34,800 for Venezuela.
- **D. Ceasefire.** Label it "First ceasefire" and say in the note that it broke down in July.

### Not verified

- An official December count for Venezuela: none found.
- Why Nepal's count went from 5,366 to 4,568 in December: not explained in what I read.
- The final 2026 S&P 500 close: 31 December is not in the data yet.

## Round 2: every screen (31 December 2026)

Checked on the production build, http://localhost:3027, by opening screenshots at 1440x900, 390x844 and 390x664, with a spot check at 320x640 and the motion-off page at 1440x900 and 390x844. Text sizes, overlaps, slider movement and panel text were also measured in the page.

Checks: 1 single glance, 2 plain labels, 3 hierarchy and spacing, 4 facts, 5 consistency.

| Screen | 1 | 2 | 3 | 4 | 5 | Result |
|---|---|---|---|---|---|---|
| top@0 hero | P | P | P | P | P | PASS |
| energy@0.1 "2026 in data" | P | P | P | P | P | PASS |
| energy@1.5 oil | P | **F** (E) | P | P | P | FAIL |
| world@1.2 Gulf | P | P | P | **F** (F) | P | FAIL |
| world@3.1 US House | P | P | P | P | P | PASS |
| economy@1.2 prices | P | **F** (E) | P | P | P | FAIL |
| economy@2.8 growth | P | **F** (E) | **F** (G) | P | P | FAIL |
| economy@4.6 shares | P | **F** (E) | P | P | P | FAIL |
| tech@1.2 | P | **F** (E) | P | P | P | FAIL |
| jobs@1.3 | P | **F** (H, I) | **F** (J) | P | P | FAIL |
| jobs@3.3 AI cuts | P | P | P | P | P | PASS |
| disasters@1.2 | P | **F** (K) | P | P | P | FAIL |
| outlook@0.3 "2027 forecasts" | P | P | P | P | P | PASS |
| outlook@1.5 growth, prices, unemployment | **F** (L) | **F** (M) | P | P | P | FAIL |
| outlook@3.2 oil, AI, elections | P | P | P | P | P | PASS |
| closing@1 | P | P | P | P | P | PASS |
| card@0 | P | **F** (N) | P | P | P | FAIL |
| footer | P | P | P | P | P | PASS |
| /sources | P | P | P | P | P | PASS |

9 of 19 screens pass. 82 of 95 checks pass.

### Fixes

- **E. No x axis title.** Oil, prices, growth, shares and tech, all sizes, moving page only. The owner asked for both axes labelled. `LABELS.axes.year` is drawn only on the motion-off page and `LABELS.axes.month` is never drawn. On phones the years are also cut to two digits, and at 390x664 and 320x640 they lose the apostrophe, so "16 17 18" sits under values like "3.2 3.9 3.6". Fix: draw `LABELS.axes.year` under the first year in `components/charts/Labels.tsx` and `LABELS.axes.month` under "Jan" in `components/chapters/Energy.tsx`. On phones show the first and last year in full, or keep the apostrophe by removing `.cut { display: none; }` in `components/charts/labels.module.css`.
- **F. Gulf leaves out Oman.** Oman grew 4.1% in 2026 (IMF, `data/raw/imf-growth.json`). "Seven Gulf economies shrank" is true, but nothing says an eighth grew. Fix: publish Oman's figure in `data/published/report.json`, then add "Oman, not shown, grew 4.1%." to line 1 of `gulf` in `content/summaries.ts`, and to the screen note in `content/copy.ts` if it fits.
- **G. Growth, motion off, 1440x900.** "−2.7%" is printed on top of "2020". Both start at the bottom of the chart (label 656 to 678 px, year 657 to 674 px). Fix in `components/charts/charts.module.css`: give a chart with a falling column more room under the plot, so `.columns li > span` sits at least 8 px below the value. At 390x844 there is no gap either: value ends 629, year starts 621.
- **H. Jobs, "−41%" words.** "Change in announced US job cuts, January to November, 2025 to 2026." can be read as one long period. Fix in `content/copy.ts`, `jobs.main.label`: "Change in announced US job cuts, January to November 2026, against the same months of 2025."
- **I. Jobs, no period on the slices.** Fix in `content/copy.ts`, `jobs.note`: "Slices show the reasons employers gave, January to November 2026. An announced cut is a plan." The motion-off chart already says this.
- **J. Jobs, 390x844.** "692,510" sits about 5 px under the "Read any reason" box and the last row about 6 px above the source button. The phone rule is 8 px. Fix the row gap of `.foot` for jobs in `components/stage/stage.module.css`.
- **K. Disasters, all sizes.** "Money lost (US$ billion)" sits right above the 2026 tower's "$210", so it reads as that tower's name. Fix in `components/chapters/Disasters.tsx` line 26: pin it to `disaster:0`, and set `.disasterAxis` in `chapters.module.css` so it clears "$287". Also "Ten-year average" gives no years: use "Average, 2016 to 2025" in `content/copy.ts`, `towers.average`.
- **L. 2027 headline.** "2027 has forecasts, not data" does not say what is expected. Fix in `content/copy.ts`, `forecast.headline`: "World growth may speed up in 2027".
- **M. 2027 pairs on phones.** The labels say only "2026" and "2027". The spec asks for "2026 estimate" and "2027 forecast". The note explains it at first, but at 390x664 and 320x640 the sheet then covers the note. Fix in `components/outlook/outlook.module.css`: show the second line on phones for this screen too, as outlook@3.2 does, or repeat the note in the sheet.
- **N. Card heading.** "What else happened in 2026" lists a 2025 fact (88% of organizations used AI in 2025). Fix in `content/card.ts`, `facts`: "What happened in the world".

320x640 only: the plates "13% Restructuring" and "22% Market and economy" touch at one corner, and "$150" starts at the edge of the screen.

### Owner's list

| Item | Result |
|---|---|
| Hero: tornado line, 2026, no "After", two buttons | PASS |
| Three parts clearly apart, 2027 on dark | PASS |
| Oil: $138.21, $61.08, $95.99 labelled, 7 April label clear | PASS |
| "Read any day" and "Read any reason" move nothing up or down | PASS. 9 values each at 1440x900 and 390x844: 0 px. |
| Gulf: flags, names, space, meaning of −16.7% | PASS |
| All years and values at rest | PASS |
| Both axes labelled | **FAIL**, fix E |
| 2027: units, direction, takeaways, the word "forecast" | **FAIL** on phones, fix M. Units, direction and takeaways pass. |
| Source button on every data screen, short summary, underlined phrases, links, notes closed | PASS. All 12 opened: 4 or 5 lines, 3 or 4 underlined phrases each. |
| Navbar on pale, pink and dark, and the phone menu | PASS |

### Facts and balance

- Every number seen on screen, in the 12 panels and in the 7 card facts matches `data/published/report.json`. All round 1 corrections are in, except that 2026 death counts were left out. The screen says lower cost does not mean fewer lives lost, and the panel says the counts are disputed. That is fair.
- The picture of 2026 is fair. War, prices, slower growth and AI job cuts stand beside rising shares, more US jobs, lower US unemployment and renewables. It leans on the US, but US figures say so. Oman is the one missing counterweight.

### Taste, not failures

- "Employers blamed AI for far more cuts" could say "US employers". The line under it does.
- Gaps between a big number and its unit are tight: "$138.21a barrel".
- Shares chart says "7.1" without the plus sign of the main number.
- Tech: "$497" on the chart, "$496.7" beside it.
- "2026 in data" plate has more space under the words than above them.
- The card's small print is drawn at 28 and 34 px on a 1080 px image. That is about 8 and 10 px in the 311 px phone preview, and 10 and 12 px in a phone feed. The 13 px rule is written for the page, so this one is the owner's call.

### Not checked

- Real phones, Safari and Firefox. Only headless Chrome was used.
- Saving and sharing the card, and the text of the saved image at full size.
- Whether the outside links open today. Their addresses were read, not visited.
- The new wording above at phone widths. It has to be shot again.
- Contrast over the moving 3D scene was judged by eye. On six stops of the motion-off page at 1440x900 the lowest text contrast was 5.1 to 1.

## Round 3: recheck after the fixes (31 December 2026)

Checked on a fresh production build, http://localhost:3027. The ten screens that were below 5 of 5 were opened at 1440x900, 390x844, 390x664 and 320x640. Growth, shares, oil and disasters were also opened with motion off at 1440x900 and 390x844. The nine screens that passed in round 2 were opened again at 1440x900 and 390x844.

Checks: 1 single glance, 2 plain labels, 3 hierarchy and spacing, 4 facts, 5 consistency.

| Screen | 1 | 2 | 3 | 4 | 5 | Result |
|---|---|---|---|---|---|---|
| top@0 hero | P | P | P | P | P | PASS |
| energy@0.1 "2026 in data" | P | P | P | P | P | PASS |
| energy@1.5 oil | P | P | P | P | P | PASS |
| world@1.2 Gulf | P | P | P | P | P | PASS |
| world@3.1 US House | P | P | P | P | P | PASS |
| economy@1.2 prices | P | P | P | P | P | PASS |
| economy@2.8 growth | P | P | P | P | P | PASS |
| economy@4.6 shares | P | P | P | P | P | PASS |
| tech@1.2 | P | P | P | P | P | PASS |
| jobs@1.3 | P | P | **F** (O, P) | P | P | FAIL, phones only |
| jobs@3.3 AI cuts | P | P | P | P | P | PASS |
| disasters@1.2 | P | P | P | P | P | PASS |
| outlook@0.3 "2027 forecasts" | P | P | P | P | P | PASS |
| outlook@1.5 growth, prices, unemployment | P | P | P | P | P | PASS |
| outlook@3.2 oil, AI, elections | P | P | P | P | P | PASS |
| closing@1 | P | P | P | P | P | PASS |
| card@0 | P | P | P | P | P | PASS |
| footer | P | P | P | P | P | PASS |
| /sources | P | P | P | P | P | PASS |

18 of 19 screens pass. 94 of 95 checks pass.

outlook@1.5 is judged with the owner's headline, "2027 has forecasts, not data", taken as given. Fix L is closed.

### Still to fix

- **O. Jobs, 390x844.** The note "Slices show the reasons employers gave..." ends 4 px above the "Read any reason" box. The phone rule is 8 px. It was there in round 2 and I missed it. Fix in `components/stage/stage.module.css`: give the jobs note (`.low`) a 4 px bottom margin. The coin is only 11 px above the note, so lift the coin 1 px or more too.
- **P. Jobs, 320x640.** The plates "13% Restructuring" and "22% Market and economy" no longer touch, but only 1 px is left between them. Fix in `components/chapters/chapters.module.css`, in the `max-width: 359px` block: change `margin-bottom: -7px` on `reason:3` to `-14px`. That leaves about 7 to 8 px above and below it.

### Round 2 fixes, rechecked

| Fix | Result |
|---|---|
| E. x axis titles, apostrophe on short years | Done on oil, prices, growth, shares and tech, all four sizes |
| F. Oman | Done on the screen, in the panel and on /sources |
| G. "−2.7%" on top of "2020", motion off | Done. Gap is 10 px wide, 11 px on phones. "−19.4%" has the same. |
| H, I. Jobs wording | Done |
| J. Gaps under the box and above the source button, 390x844 | Done. "692,510" is 9 px under the box. |
| K. Disasters axis title and "Average, 2016 to 2025" | Done |
| L. 2027 headline | Kept, by the owner's brief |
| M. "estimate" and "forecast" on phones | Done at all three phone sizes |
| N. Card heading | Done |
| 320x640: "$150" at the screen edge | Done |
| 320x640: jobs plates | Partly done, see P |

### Measured

- **Sliders.** "Read any day" and "Read any reason", 9 settings each, at 1440x900 and 390x844: 0 px of vertical movement.
- **Contrast**, taken from the pixels of the screenshots. Pie labels: 13.9 to 14.2 to 1. "2026 estimate" on dark: 7.9 to 8. "2027 forecast" on dark: 12.8 to 13.1. Source button on pink: 8.6. The rule is 4.5.
- **Text size.** No text under 13 px on the page and no sideways scrolling at any size.

### Facts

- Oman: the IMF file gives 2.4 for 2025 and 4.1 for 2026. `oman-2026` and both sentences match it. Nothing on the screens or in the panel contradicts it: "all seven economies on this chart" is still true.
- The new jobs, disasters and card wording matches `data/published/report.json`.
- For the owner: `approved_by` is still empty on 22 published numbers, Oman included. It does not show on the page.

### Taste, not failures

- Panel: "Oman grew, by +4.1%" reads better as "by 4.1%".
- Disasters at 390x664 and 320x640: the axis title stands right after "$287", so the two read as one line. The meaning is still right.
- Disasters at 390x664 and 320x640: the first tower's figures are narrower than the other two.
- Oil at 1440x900: "a barrel" is about 15 px from the axis label "$100".
- The navbar text is half changed if a reader stops exactly at outlook@0.3.
- The card's small print, as in round 2.

### Not checked

- Real phones, Safari and Firefox. Only headless Chrome was used.
- Saving and sharing the card.
- Whether the outside links open.
- The 11 source panels other than Gulf were not opened again. Their text was read in round 2.
- Motion off was checked only for the four screens named above, plus part of Gulf.

## Final recheck and Delivery Gate (31 December 2026, 21:17)

Done by the orchestrator on the final production build, after round 3. The independent checker did not repeat it.

| Item | Result | Evidence |
|---|---|---|
| O. Jobs note, 390x844 | PASS | 8 px above the "Read any reason" box |
| P. Jobs plates, 320x640 | PASS | 7 px apart (8 px at 390x844) |
| "Oman grew" wording | PASS | Panel reads "Oman grew (+4.1%), so it is not on the chart." |

With O and P fixed, all 19 screens pass.

| Delivery Gate | Result | Evidence |
|---|---|---|
| Em dashes (R-02) | PASS | None in the page, content, data or docs at the last scan |
| Mobile (R-03) | PASS | No sideways scrolling at 390 or 320. No text under 13 px |
| Real numbers only (R-17, R-36, R-38) | PASS | Every number comes from `report.json`, each with a source |
| Assets (R-23) | PASS, owner to confirm | The tab icon and link preview picture were made from the site's own coin and opening screen |
| Links and controls (R-24, R-26, R-35) | PASS | 1440x900 and 390x844: 12 source panels open, close with Escape and return focus. All chapter links land. Save makes a PNG. Share hands a PNG to a stand-in for the system share sheet. The motion switch works. No console errors |
| Contrast (R-25) | PASS | Measured labels 7.9 to 1 or better on the hardest spots. Moving 3D was judged by eye |
| Keyboard (R-32, R-39) | PASS | 80 stops on desktop, 71 on phone, all visible with a focus outline |
| Motion (R-19, R-39) | PASS | Follows the scroll, has an off switch and respects reduced motion |
| Performance (R-40) | PASS | First load 402 KB plus an 81 KB storm. Scrolling the whole page: median 16.7 ms a frame, p99 16.8 ms. A first desktop run just after a restart had p99 33.4 ms; two repeats were clean |
| Liveliness | PASS | ENERGY 3, RHYTHM 3, MOTION 3. One moving 3D object per screen, one magenta accent, coins as the motif |
| Tests | PASS | 193 of 193, types clean, production build clean |
| Owner approval | PASS | The owner approved all 22 on 31 December 2026 |

Not checked: real phones, Safari, Firefox, slow connections, the real system share sheet, outside links, and the reuse terms of S&P 500, MSCI, Gartner, Swiss Re and AP.

## Type, colour and copy round (31 December 2026)

Two independent reviews. Hierarchy, no legends on screen, and contrast passed on all 12 chart screens. Lowest contrast 4.58:1.
Clarity failed first on Growth, Tech and Job cuts, then on the small estimates under Prices and Growth. All were relabelled, and Iran and Oman with them.
The owner's calls: Oil shows only its headline and number. Gulf says "estimate" on the axis title, not in the heading. Chart instructions are in the source drawers.

## Button round (31 December 2026)

One shared button (`components/button/`) replaced every button. "Tornado" is the only magenta word in the hero.

| Check | Result | Evidence |
|---|---|---|
| "Tornado" accent | PASS | #a8106f on the pale page, 5.76:1. Measured by an independent reviewer |
| Outlines and labels | PASS after a fix | 2 or 2.5 px strokes. Lowest label contrast 4.66:1, on the pink bar |
| One button style | PASS | No old buttons left in the code or on the page |
| Hover and press | PASS | Lean peaks at 6.4 degrees and settles at 5. The icon peaks first (197 ms, shape 230 ms). No neighbour moved |
| Reduced motion | PASS | The shape and icon stay still. Only color or stroke width changes |
| Controls | PASS | 12 source panels, 80 desktop and 71 phone tab stops, card saving, no console errors |
| Scrolling | PASS | Median 16.7 ms a frame, p99 16.8 ms. 5 to 7 single slow frames in about 1,490, the longest 83 ms |
| Tests | PASS | 193 of 193, types clean, production build clean |

The reviewer found two faults: bar icons faded while the bar changed color, and the rolling coin cut the phone Menu outline. Both were fixed and checked by the orchestrator on screenshots. The reviewer did not repeat the check.
Also fixed: the bar ran off screen near 1100 px, two slider readings were cut in the still version, and charts touched their captions on upright tablets.

Not checked: real phones and tablets, Safari, Firefox, forced colors.

## Shred round (1 January 2027)

Nine briefs: hero shred, oil scrubber, navbar, button metal, tornado sharpness, pie dissolve and blush, dark words and legends, zigzag seam, card studio.

- Built by six agents with separate files, checked on the production build.
- Keyboard, one change after another, at 1440x900 and 390x844: storm moves and restores, oil keys (day, week, month, ends), menu, focus rings on every stop, card link lands and takes focus, all card controls, save, 12 source panels. No console errors.
- No label overlaps and no sideways scroll on 12 chart screens at 1440x900, 1024x768, 768x1024 and 390x844.
- Scroll at DPR 2: median 16.7ms, p99 16.8ms. 12 slow frames of 1,468 on desktop (longest 150ms), 9 of 1,488 on phone size (longest 100ms). Cause: memory clean-up about every three seconds, from restyling the page on each scroll step. Not fixed.
- The card's still storm was baked again with less blur at its foot.
- Not tested: real phones and tablets, Safari, Firefox, the real share sheet.
- MOTION ON is gone by request. The system's reduced motion setting is the only switch now.

## Rip round (1 January 2027)

Replaces the button metal, the zigzag seam and the oil scrubber of the shred round.

- New: navbar and three button strengths (solid, line, ghost), drag ring on the storm, 3D flags, white outer pie labels, torn-paper reveal of the card studio, one-screen studio, footer, source trigger, drawer ink and scrollbar.
- Source trigger did not take clicks because the next chapter's empty box lay over it, and because it was only switched on half-way through its fade. Both fixed. On the production build every visible trigger takes the click at 1440x900 and 390x844: first second after load, reload, chapter jumps, fast scroll, reopening, browser back.
- The page end bounced because a turning colour wheel behind Save changed the page height by 25px. Height and scroll now stay constant.
- Keyboard: 56 stops on desktop, 62 on phone, all bring the page to what they focus.
- 13 screens at 1440x900, 1024x768, 768x1024, 390x844 and 320x640: no overlaps, no sideways scroll.
- Scroll at DPR 2: median 16.7ms, p99 16.8ms, 13 slow frames of 1,472 on desktop (longest 117ms), 10 of 1,473 at phone size (longest 150ms). Tear: 9 slow of 470 on desktop, none at phone size.
- Iraq, Iran and Saudi Arabia carry real Arabic text set in a font. To be read by someone who knows Arabic before publishing.
- Not tested: real phones and tablets, Safari, Firefox, the real share sheet.

## Opening round (1 January 2027)

- New: page-load opening, flat year with a shine (hero, card, saved image), stacked 20/26 logo and icon, dark navbar cut into the ground with a lit progress line, flag coins, share image.
- The year was first built in 3D. The owner rejected it, so it is flat again and the 3D code is gone.
- Word grid: lines were 1px gaps that could round to nothing at some zoom levels. They are real borders now, even in 610 of 610 pixel scans. The shape buttons had the same fault and got the same fix.
- 237 tests pass. Type check and production build are clean.
- Keyboard on the production build: 39 stops at 1440x900, 32 at 390x844, every visible control reached. Storm, Restore, 8 chapters, 12 source panels, card controls and save all work.
- Clicks: 103 of 103 at 1440x900, 35 of 35 at 390x844.
- Opening, both sizes: plays on first visit and reload at the top, about 1.6s from cache. Skipped for reload further down, chapter link, back from Sources and reduced motion. The page scrolls freely afterwards.
- 12 screens at five sizes: no overlaps.
- Scroll at DPR 2: median 16.7ms, p99 16.8ms, longest 133ms on desktop and 150ms at phone size.
- Not tested: real phones and tablets, Safari, Firefox, forced colors, the real share sheet.
