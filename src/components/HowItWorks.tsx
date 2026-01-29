import { Card, CardContent } from "@/components/ui/card";
import { FileText, Wand2, Brain, CheckSquare } from "lucide-react";

const steps = [
  {
    icon: FileText,
    title: "1. Text Input",
    description: "User pastes the job description text into our analysis form for evaluation.",
  },
  {
    icon: Wand2,
    title: "2. NLP Preprocessing",
    description: "Text is cleaned, tokenized, and processed using Natural Language Processing techniques.",
  },
  {
    icon: Brain,
    title: "3. TF-IDF Vectorization",
    description: "Processed text is converted into numerical features using Term Frequency-Inverse Document Frequency.",
  },
  {
    icon: CheckSquare,
    title: "4. ML Classification",
    description: "Logistic Regression model analyzes features and predicts if the job is real or fake.",
  },
];

const HowItWorks = () => {
  return (
    <section className="py-16 md:py-20 bg-muted/30" id="how-it-works">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
            How It Works
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Our system uses a multi-step pipeline to analyze and classify job postings
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          {steps.map((step, index) => (
            <Card key={index} className="relative bg-card border-border/50 hover:shadow-lg transition-shadow">
              <CardContent className="pt-8 pb-6 text-center">
                <div className="inline-flex items-center justify-center w-14 h-14 bg-primary/10 text-primary rounded-xl mb-4">
                  <step.icon className="h-7 w-7" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {step.description}
                </p>
              </CardContent>
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-1/2 -right-3 transform -translate-y-1/2 text-muted-foreground/30">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
