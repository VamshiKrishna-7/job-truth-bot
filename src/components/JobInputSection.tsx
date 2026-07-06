import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Search, Loader2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface JobInputSectionProps {
  onSubmit: (description: string) => void;
  isLoading: boolean;
}

const JobInputSection = ({ onSubmit, isLoading }: JobInputSectionProps) => {
  const [jobDescription, setJobDescription] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = () => {
    if (!jobDescription.trim()) {
      setError("Please enter a job description to analyze.");
      return;
    }
    if (jobDescription.length > 10000) {
      setError("Job description is too long (max 10,000 characters).");
      return;
    }
    setError("");
    onSubmit(jobDescription);
  };

  return (
    <section className="py-12 md:py-16" id="analyze">
      <div className="container mx-auto px-4">
        <Card className="max-w-4xl mx-auto shadow-lg border-border/50">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl md:text-3xl font-bold text-foreground">
              Analyze Job Posting
            </CardTitle>
            <CardDescription className="text-base">
              Paste the job description below and our ML model will determine its authenticity
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Textarea
                placeholder="Paste the job description here to check whether it is fake or real..."
                className="min-h-[200px] text-base resize-none border-border focus:ring-2 focus:ring-primary/20"
                value={jobDescription}
                onChange={(e) => {
                  setJobDescription(e.target.value);
                  if (error) setError("");
                }}
              />
              <p className="text-xs text-muted-foreground text-right">
                {jobDescription.length} characters
              </p>
            </div>

            {error && (
              <Alert variant="destructive" className="bg-destructive/10 border-destructive/30">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button
              onClick={handleSubmit}
              disabled={isLoading}
              className="w-full h-12 text-base font-semibold"
              size="lg"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Search className="mr-2 h-5 w-5" />
                  Check Job Authenticity
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default JobInputSection;
