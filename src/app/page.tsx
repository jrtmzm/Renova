import { Header } from "@/components/Header";
import { HeroSection } from "@/components/HeroSection";
import { JourneyTabs } from "@/components/JourneyTabs";
import { ActiveCampaignSection } from "@/components/ActiveCampaignSection";
import { TransparencyTable } from "@/components/TransparencyTable";
import { ApplicationForm } from "@/components/ApplicationForm";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <HeroSection />
        <JourneyTabs />
        <ActiveCampaignSection />
        <TransparencyTable />
        <ApplicationForm />
      </main>
      <Footer />
    </>
  );
}
