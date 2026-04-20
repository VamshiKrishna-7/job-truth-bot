import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import JobInputSection from "@/components/JobInputSection";
import PredictionResult from "@/components/PredictionResult";
import AdvancedAnalysisSection from "@/components/AdvancedAnalysisSection";
import HowItWorks from "@/components/HowItWorks";
import AboutSection from "@/components/AboutSection";
import Footer from "@/components/Footer";
import { useJobPrediction } from "@/hooks/useJobPrediction";

const Index = () => {
  const { prediction, confidence, error, isLoading, analyzeJob } = useJobPrediction();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1">
        <HeroSection />
        <JobInputSection onSubmit={analyzeJob} isLoading={isLoading} />
        <PredictionResult 
          prediction={prediction} 
          confidence={confidence} 
          error={error} 
        />
        <AdvancedAnalysisSection />
        <HowItWorks />
        <AboutSection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
