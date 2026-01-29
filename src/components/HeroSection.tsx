import { ShieldCheck, Brain, AlertTriangle } from "lucide-react";

const HeroSection = () => {
  return (
    <section className="bg-gradient-to-br from-primary/5 via-background to-accent/5 py-16 md:py-24">
      <div className="container mx-auto px-4 text-center">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-6">
          <Brain className="h-4 w-4" />
          <span>AIML Minor Project</span>
        </div>
        
        <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-6 leading-tight">
          A Web-Based Fake Job Posting
          <br />
          <span className="text-primary">Detection System</span>
        </h1>
        
        <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
          Using Natural Language Processing and Machine Learning to identify fraudulent 
          job postings and protect job seekers from employment scams.
        </p>
        
        <div className="flex flex-wrap justify-center gap-6 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <ShieldCheck className="h-5 w-5 text-success" />
            <span>ML-Powered Detection</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Brain className="h-5 w-5 text-primary" />
            <span>NLP Text Analysis</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <AlertTriangle className="h-5 w-5 text-warning" />
            <span>Fraud Prevention</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
