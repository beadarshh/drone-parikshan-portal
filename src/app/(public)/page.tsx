import { Suspense } from "react";
import Hero from "@/components/home/Hero";
import Welcome from "@/components/home/Welcome";
import InfoBoxes from "@/components/home/InfoBoxes";
import TabsSection from "@/components/home/TabsSection";
import FeaturedSites from "@/components/home/FeaturedSites";

export default function Home() {
  return (
    <>
      <Hero />
      <Welcome />
      <InfoBoxes />
      <TabsSection />
      <Suspense fallback={null}>
        <FeaturedSites />
      </Suspense>
    </>
  );
}
