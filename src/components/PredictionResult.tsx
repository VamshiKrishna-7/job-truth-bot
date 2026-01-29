import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, AlertCircle, TrendingUp } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface PredictionResultProps {
  prediction: string | null;
  confidence: number | null;
  error: string | null;
}

const PredictionResult = ({ prediction, confidence, error }: PredictionResultProps) => {
  if (error) {
    return (
      <section className="py-8">
        <div className="container mx-auto px-4">
          <Alert variant="destructive" className="max-w-4xl mx-auto">
            <AlertCircle className="h-5 w-5" />
            <AlertTitle>Connection Error</AlertTitle>
            <AlertDescription>
              {error}
            </AlertDescription>
          </Alert>
        </div>
      </section>
    );
  }

  if (prediction === null) return null;

  const isFake = prediction.toLowerCase().includes("fake");
  const confidencePercent = confidence ? Math.round(confidence * 100) : 0;

  return (
    <section className="py-8">
      <div className="container mx-auto px-4">
        <Card className={`max-w-4xl mx-auto shadow-xl border-2 ${
          isFake ? "border-destructive/50 bg-destructive/5" : "border-success/50 bg-success/5"
        }`}>
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-xl text-muted-foreground font-medium">
              Analysis Result
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-6 pb-8">
            <div className="flex justify-center">
              {isFake ? (
                <div className="bg-destructive/10 p-4 rounded-full">
                  <XCircle className="h-16 w-16 text-destructive" />
                </div>
              ) : (
                <div className="bg-success/10 p-4 rounded-full">
                  <CheckCircle2 className="h-16 w-16 text-success" />
                </div>
              )}
            </div>

            <div>
              <Badge
                variant="outline"
                className={`text-2xl md:text-3xl font-bold px-6 py-3 ${
                  isFake
                    ? "bg-destructive text-destructive-foreground border-destructive"
                    : "bg-success text-success-foreground border-success"
                }`}
              >
                {prediction}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <TrendingUp className="h-5 w-5" />
                <span className="text-lg font-medium">Confidence Score</span>
              </div>
              <div className="text-4xl font-bold text-foreground">
                {confidencePercent}%
              </div>
              <div className="w-full max-w-xs mx-auto bg-muted rounded-full h-3 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isFake ? "bg-destructive" : "bg-success"
                  }`}
                  style={{ width: `${confidencePercent}%` }}
                />
              </div>
            </div>

            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              {isFake
                ? "This job posting shows characteristics commonly associated with fraudulent listings. Exercise caution."
                : "This job posting appears to be legitimate based on our analysis. Standard verification is still recommended."}
            </p>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default PredictionResult;
