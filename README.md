# 2026 in data

An interactive, motion-led story about 2026, with a look at 2027. It has three parts: 2026 in data, 2027 forecasts, and a card maker. The build spec is in [docs/v1.md](docs/v1.md).

**Live:** https://2026-sigma-flame.vercel.app

**Status:** ready to publish. The owner approved every number and sentence on 31 December 2026. Checks are in [docs/gate-v1.md](docs/gate-v1.md).

## Setup

Needs Node 24 or newer.

```bash
npm install
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the site at http://localhost:3000. |
| `npm run build` | Builds the site for publishing. |
| `npm run wind:build` | Rebuilds `public/vortex.wasm`. Only needed after changing `scene/blood/`. |
| `npm run data:build` | Rebuilds the published data and the review table from saved snapshots. Works offline. |
| `npm run data:check` | Checks the published data. Errors block, warnings need a look. |
| `npm run data:release` | The same checks, but every sentence must be approved. |
| `npm run data:fetch` | Downloads new snapshots. Add source names to fetch only those. |
| `npm test` | Tests the parsers, the numbers, the sentences and the checks. |
| `npm run typecheck` | Checks types. |

After a fetch, always run build, check and test, then review [docs/numbers.md](docs/numbers.md) before publishing.

## Where things are

- `data/raw/` has untouched downloads. `manifest.json` records when each was fetched and its checksum. The build stops if a file was edited.
- `data/raw/manual/` has figures copied by hand, each with the exact text it came from.
- `data/published/report.json` is the only file the website will read.
- `scene/journey.ts` is the whole page as one shot: where the camera and every piece are at every scroll position. Change timing here.
- `scene/` also has the storm: `blood/` is its maths in Blood, `vortex.ts` the same maths in TypeScript, `renderer.ts` and `shaders.ts` the drawing.
- `motion/stage.ts` connects scrolling, the pointer and the words to that shot.
- `content/copy.ts` has every word on the page, `content/summaries.ts` the source panels, `content/card.ts` the card maker. Numbers in them are placeholders filled from the report.
- `components/nav/`, `components/sources/` and `components/card/` have the navbar, the source panels and the card maker.
- `components/behind/` has the giant words and the pink page that stand behind the 3D.
- `components/readout/` has the label that follows the pointer and the sliders that read the same facts by keyboard and touch.
- `components/charts/` has the plain charts, shown when motion is off, without JavaScript, without 3D, or on very short screens.
- `pipeline/metrics.ts` has every published number and sentence.
- [docs/methodology.md](docs/methodology.md) explains the choices.

## The storm

The tornado is an illustration, not data. Its reference picture was made with Nano Banana and its 3D model with Hunyuan 3D, both through Higgsfield. [assets/tornado/README.md](assets/tornado/README.md) has the prompts. The pieces flying in it are data: one for each day oil traded in 2026.

## Blood

The storm's maths is written in [Blood](https://blood-lang.org/) 0.0.28 and compiled to `public/vortex.wasm`, which is kept in the project. You can run, build and publish the site without installing Blood.

To change that maths you need Blood 0.0.28 exactly, plus `brew install lld`. Other versions may not compile it. If the compiled file fails to load in a browser, the TypeScript version takes over.

## Known limits

- Oil prices run to 29 December 2026 and may be revised.
- US job cut figures cover January to November. They are announcements, and the reasons are the employers' own.
- 2026 world growth, prices and unemployment are estimates until the full year is reported.
- The US House result is called by news organizations, not certified.
- Some figures are from 2025, because 2026 is not published yet. The page shows their year.
