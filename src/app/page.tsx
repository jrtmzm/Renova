import { Header } from "@/components/Header";
import { HeroSection } from "@/components/HeroSection";
import { ImpactStrip } from "@/components/ImpactStrip";
import { JourneyTabs } from "@/components/JourneyTabs";
import { ProjectsShowcaseSection } from "@/components/ProjectsShowcaseSection";
import { TransparencyTable } from "@/components/TransparencyTable";
import { Footer } from "@/components/Footer";
import { INITIAL_CAMPAIGNS, INITIAL_EVIDENCES } from "@/data/fundacionMock";
import { dbRepository } from "@/lib/storage/repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await dbRepository.read();
  const activeCampaign = db.campaigns[0];

  return (
    <>
      <Header />
      <main id="main-content" className="flex-1">
        <HeroSection />
        <ImpactStrip />
        <JourneyTabs />
        <ProjectsShowcaseSection
          activeCampaign={activeCampaign}
          proposals={INITIAL_CAMPAIGNS}
          evidences={INITIAL_EVIDENCES}
          receipts={db.receipts}
        />
        <TransparencyTable entries={db.ledger} />
      </main>
      <Footer />
    </>
  );
}
