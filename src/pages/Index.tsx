import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import AdvancedAnalysisSection from "@/components/AdvancedAnalysisSection";
import HowItWorks from "@/components/HowItWorks";
import AboutSection from "@/components/AboutSection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1">
        <HeroSection />
        <AdvancedAnalysisSection />
        <HowItWorks />
        <AboutSection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
