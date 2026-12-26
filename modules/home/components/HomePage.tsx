import Hero from "./Hero";
import DisciplineStrip from "./DisciplineStrip";
import AudienceSection from "./AudienceSection";
import CoreServicesSection from "./CoreServicesSection";
import StatsBar from "./StatsBar";
// Hidden for now ("Industry-Ready Certificate Programs"); uncomment this and <PopularPrograms /> below to show it again.
// import PopularPrograms from "./PopularPrograms";
import UpcomingWorkshops from "./UpcomingWorkshops";
import Testimonials from "./Testimonials";
import PartnersStrip from "./PartnersStrip";
import CtaBanner from "./CtaBanner";

export default function HomePage() {
  return (
    <>
      <Hero />
      <DisciplineStrip />
      <AudienceSection />
      <CoreServicesSection />
      <StatsBar />
      {/* <PopularPrograms /> */}
      <UpcomingWorkshops />
      <Testimonials />
      <PartnersStrip />
      <CtaBanner />
    </>
  );
}
