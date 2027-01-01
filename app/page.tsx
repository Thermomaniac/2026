import type { CSSProperties } from "react";
import { Behind } from "@/components/behind/Behind";
import { CardMaker } from "@/components/card/CardMaker";
import { Disasters } from "@/components/chapters/Disasters";
import { Economy } from "@/components/chapters/Economy";
import { Energy } from "@/components/chapters/Energy";
import { Jobs } from "@/components/chapters/Jobs";
import { Tech } from "@/components/chapters/Tech";
import { World } from "@/components/chapters/World";
import { Closing, Under } from "@/components/closing/Closing";
import { Footer } from "@/components/closing/Footer";
import { Cover } from "@/components/cover/Cover";
import { Intro } from "@/components/intro/Intro";
import { Nav } from "@/components/nav/Nav";
import { Outlook } from "@/components/outlook/Outlook";
import { Tag } from "@/components/readout/Tag";
import { SourcePanel } from "@/components/sources/SourcePanel";
import { Stage } from "@/components/stage/Stage";
import { SUMMARIES } from "@/content/summaries";
import published from "@/data/published/report.json";
import { Report } from "@/lib/schema";
import { stageData } from "@/lib/stage-data";
import { START } from "@/scene/journey";

export default function Page() {
  const report = Report.parse(published), data = stageData(report);
  return (
    <>
      <Intro />
      <div style={{ "--ending": START.closing } as CSSProperties}><Stage data={data} behind={<Behind />} /></div>
      <Nav />
      <main>
        <Cover />
        <Energy report={report} data={data} />
        <World report={report} data={data} />
        <Economy report={report} data={data} />
        <Tech report={report} data={data} />
        <Jobs report={report} data={data} />
        <Disasters report={report} data={data} />
        <Outlook report={report} data={data} />
        <Closing />
        <Under><CardMaker /></Under>
        <SourcePanel report={report} summaries={SUMMARIES} />
      </main>
      <Footer />
      <Tag data={data} />
    </>
  );
}
