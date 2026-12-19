import { Header } from "@/components/Header";
import { HeroSection } from "@/components/HeroSection";
import { JourneyTabs } from "@/components/JourneyTabs";
import { ActiveCampaignSection } from "@/components/ActiveCampaignSection";
import { TransparencyTable } from "@/components/TransparencyTable";
import { ApplicationForm } from "@/components/ApplicationForm";
import { Footer } from "@/components/Footer";
import { dbRepository } from "@/lib/storage/repository";
import { stripOrganizationPii } from "@/lib/privacy";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await dbRepository.read();
  const activeCampaign = db.campaigns[0];
  const publicOrganizations = db.organizations.map(stripOrganizationPii);

  return (
    <>
      <Header />
      <main className="flex-1">
        <HeroSection />
        <JourneyTabs />
        {activeCampaign && <ActiveCampaignSection campaign={activeCampaign} />}
        <TransparencyTable entries={db.ledger} />
        <ApplicationForm organizations={publicOrganizations} />
      </main>
      <Footer />
    </>
  );
}
