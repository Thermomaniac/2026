import { Button } from "@/components/button/Button";
import type { Metadata } from "next";
import { Nav } from "@/components/nav/Nav";
import { note, panelItems, sourceLine, type PanelItem } from "@/components/sources/items";
import { Notes, Sources } from "@/components/sources/Lists";
import published from "@/data/published/report.json";
import { Report, type Report as ReportType } from "@/lib/schema";
import { dateLabel, periodLabel, STATUS } from "@/lib/text";
import { SUMMARIES } from "@/content/summaries";
import { Reveal } from "./Reveal";
import s from "./sources.module.css";

export const metadata: Metadata = {
  title: "Sources and method | 2026",
  description: "Where every number in this story of 2026 came from, and how it was worked out.",
};

export default function Page() {
  const report = Report.parse(published);
  const summaries = Object.values(SUMMARIES);
  const groups: [string, PanelItem][] = Object.entries(panelItems(report, SUMMARIES));
  // Whatever no screen claims is still listed, so no number or source goes missing.
  const claimed = new Set(summaries.flatMap((x) => x.metrics));
  const used = new Set(summaries.flatMap((x) => x.sources));
  const spareNumbers = report.metrics.filter((m) => !claimed.has(m.id));
  const spareSources = report.sources.filter((x) => !used.has(x.id));
  if (spareNumbers.length || spareSources.length) {
    groups.push(["other", { title: "Other figures", lines: [], sources: spareSources.map((x) => sourceLine(report, x.id)), notes: spareNumbers.map((m) => note(report, m.id)) }]);
  }
  // A number used on two screens keeps one anchor.
  const seen = new Set<string>();

  return (
    <>
      <Nav />
      <main className={s.page}>
        <h1 className={s.title}>Sources and method</h1>
        <p className={s.lead}>Every number in the story, with who published it and when. Data was collected up to {dateLabel(report.data_cutoff)}, so later figures may differ.</p>

        {groups.map(([id, item]) => {
          const first = item.notes.filter((n) => !seen.has(n.id));
          const again = item.notes.filter((n) => seen.has(n.id));
          first.forEach((n) => seen.add(n.id));
          return (
            <section key={id} id={id} className={s.group}>
              <h2>{item.title}</h2>
              <div>
                {item.reading && <p className={s.reading}>{item.reading.bars}</p>}
                {item.sources.length > 0 && <Sources items={item.sources} />}
                {item.notes.length > 0 && (
                  <details>
                    <Button as="summary" variant="ghost" size="sm" icon={["plus", "minus"]} lead>Numbers and technical data notes</Button>
                    <Notes items={first} anchors />
                    <Notes items={again} />
                  </details>
                )}
              </div>
            </section>
          );
        })}

        <section className={s.group}>
          <h2>Every value behind the charts</h2>
          <div>{report.series.map((series) => <Values key={series.id} report={report} id={series.id} />)}</div>
        </section>

        <section id="method" className={s.group}>
          <h2>How we worked</h2>
          <div className={s.prose}>
            <p>We go to whoever produced a figure first. Oil prices come from the US Energy Information Administration, downloaded through FRED, which republishes them. Where there is no data service, we copied the number by hand and kept the sentence or table row it came from.</p>
            <h3>What the labels mean</h3>
            <ul>{Object.values(STATUS).map((text) => <li key={text}>{text}</li>)}</ul>
            <p>No 2026 figure is treated as final. The IMF and ILO files do not mark each year, so we call years before 2026 estimates, 2026 projected and 2027 forecast.</p>
            <h3>What we calculated</h3>
            <ul>
              <li>Days oil moved more than 5%: each day&apos;s price against the trading day before. Holidays have no price and are skipped.</li>
              <li>Average oil price: the plain average of the daily prices.</li>
              <li>Changes in job cuts: an announced count divided by the count for the same months of 2025.</li>
              <li>Other reasons for job cuts: every reason outside the ten largest, added together.</li>
            </ul>
            <h3>What to keep in mind</h3>
            <ul>
              <li>Announced job cuts are plans, not completed layoffs. The reasons are what employers said, not proven causes.</li>
              <li>Announced US job cuts fell overall in the months counted, while cuts blamed on AI rose. Both are true.</li>
              <li>Challenger counts announcements by US employers. Layoffs.fyi tracks technology companies worldwide. The two are never added together.</li>
              <li>World Bank and IMF growth figures weight countries differently, so only the IMF is used.</li>
              <li>AI use is what businesses reported in a survey. Where there is no 2026 figure, an earlier year is shown and labelled.</li>
            </ul>
          </div>
        </section>

        <section id="licences" className={s.group}>
          <h2>Licences and credits</h2>
          <div className={s.prose}>
            <ul>
              {report.sources.map((source) => (
                <li key={source.id}><strong>{source.publisher}</strong>, {source.title}: <a href={source.licence_url}>{source.licence}</a>{source.notes && <span className={s.note}>{source.notes}</span>}</li>
              ))}
            </ul>
            <p>Type: Anybody, Instrument Sans and Martian Mono. The tornado is an illustration, not data. Its reference picture was made with Nano Banana and its 3D shape with Hunyuan 3D, both through Higgsfield. The wind is written in Blood.</p>
          </div>
        </section>
        <Reveal />
      </main>
    </>
  );
}

function Values({ report, id }: { report: ReportType; id: string }) {
  const series = report.series.find((x) => x.id === id)!;
  const all = report.observations.filter((o) => o.series_id === id);
  if (!all.length) return null;
  // Daily prices run to hundreds of values, so each month is one row and each day one column.
  const daily = all[0]!.period.length === 10;
  const keys = (o: (typeof all)[number]): [row: string, column: string] =>
    daily ? [o.period.slice(0, 7), o.period.slice(8)] : [o.period, o.geography];
  let rows = [...new Set(all.map((o) => keys(o)[0]))].sort();
  let columns = daily ? Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, "0")) : [...new Set(all.map((o) => keys(o)[1]))];
  // Many names and few periods read better with the names down the side.
  const turned = !daily && columns.length > 2 * rows.length;
  if (turned) [rows, columns] = [columns, rows];
  const find = new Map(all.map((o) => [keys(o).join("|"), o]));
  const digits = daily ? 2 : all.every((o) => Number.isInteger(o.value) && Math.abs(o.value!) >= 1000) || series.id === "job-cut-reasons" ? 0 : 1;
  const show = (value: number) => value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace(/^-/, "−");
  const label = (key: string) => (/^\d{4}/.test(key) ? periodLabel(key) : key);
  return (
    <details id={id} className={s.values}>
      <Button as="summary" variant="ghost" size="sm" icon={["plus", "minus"]} lead>{series.title}, {series.unit}</Button>
      <p>{series.definition}{daily && " Days without a price are left blank."}</p>
      <div className={s.scroll} tabIndex={0} role="region" aria-label={`${series.title}, table`}>
        <table>
          <thead><tr><th scope="col">{turned ? "Name" : daily ? "Month" : "Period"}</th>{columns.map((c) => <th key={c} scope="col">{daily ? Number(c) : label(c)}</th>)}</tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row}>
                <th scope="row">{label(row)}</th>
                {columns.map((c) => {
                  const o = find.get(turned ? `${c}|${row}` : `${row}|${c}`);
                  return <td key={c}>{o?.value == null ? "" : show(o.value)}{!daily && o && o.status !== "observed" && <small> {o.status}</small>}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
