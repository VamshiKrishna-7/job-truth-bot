import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  AlertCircle,
  Globe,
  Linkedin,
  CheckCircle2,
  XCircle,
  TrendingUp,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { computeTrustScore, type TrustBreakdown } from "@/lib/trustScore";

interface PredictionAPIResult {
  prediction: string;
  confidence: number;
}

interface VerificationAPIResult {
  valid: boolean;
  linkedin: boolean;
  domain: string;
  status?: number;
  title?: string;
  error?: string;
}

const ML_API_URL =
  import.meta.env.VITE_FLASK_API_URL ||
  "https://fake-job-detection-api-1.onrender.com";

const AdvancedAnalysisSection = () => {
  const { user } = useAuth();
  const [jobDescription, setJobDescription] = useState("");
  const [companyUrl, setCompanyUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [apiError, setApiError] = useState<string | null>(null);
  const [breakdown, setBreakdown] = useState<TrustBreakdown | null>(null);
  const [verification, setVerification] = useState<VerificationAPIResult | null>(null);
  const [mlResult, setMlResult] = useState<PredictionAPIResult | null>(null);

  const reset = () => {
    setBreakdown(null);
    setVerification(null);
    setMlResult(null);
    setApiError(null);
  };

  const callMLAPI = async (description: string): Promise<PredictionAPIResult> => {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(`${ML_API_URL}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ job_description: description }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`ML API status ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(t);
    }
  };

  const callVerifyAPI = async (url: string): Promise<VerificationAPIResult | null> => {
    if (!url.trim()) return null;
    const { data, error } = await supabase.functions.invoke<VerificationAPIResult>(
      `verify-company?url=${encodeURIComponent(url.trim())}`,
      { method: "GET" },
    );
    if (error) {
      console.warn("Verification failed:", error);
      return { valid: false, linkedin: false, domain: "", error: error.message };
    }
    return data ?? null;
  };

  const handleAnalyze = async () => {
    if (!jobDescription.trim()) {
      setValidationError("Please enter a job description.");
      return;
    }
    if (jobDescription.length > 10000) {
      setValidationError("Job description is too long (max 10,000 characters).");
      return;
    }
    setValidationError("");
    setIsLoading(true);
    reset();

    try {
      // Run ML + verification in parallel for speed
      const [ml, verif] = await Promise.all([
        callMLAPI(jobDescription).catch((e) => {
          console.warn("ML API failed:", e);
          // Soft fallback so trust calc still runs
          return { prediction: "Real Job", confidence: 0.5 } as PredictionAPIResult;
        }),
        callVerifyAPI(companyUrl),
      ]);

      setMlResult(ml);
      setVerification(verif);

      const result = computeTrustScore(
        {
          prediction: ml.prediction,
          confidence: ml.confidence,
          jobDescription,
          verification: verif
            ? { valid: verif.valid, linkedin: verif.linkedin, domain: verif.domain }
            : null,
        },
        companyUrl,
      );
      setBreakdown(result);

      // Persist
      const insertData: {
        job_description: string;
        prediction: string;
        confidence: number;
        user_id?: string;
      } = {
        job_description: jobDescription,
        prediction: result.verdict,
        confidence: result.trustScore / 100,
      };
      if (user) insertData.user_id = user.id;
      await supabase.from("job_predictions").insert(insertData);
    } catch (e) {
      console.error(e);
      setApiError("Something went wrong while running the advanced analysis. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const verdictIcon = breakdown
    ? breakdown.verdict === "Real Job"
      ? ShieldCheck
      : breakdown.verdict === "Suspicious Job"
        ? ShieldAlert
        : ShieldX
    : null;

  const verdictTone = (b: TrustBreakdown) =>
    b.verdictColor === "success"
      ? "border-success/50 bg-success/5"
      : b.verdictColor === "warning"
        ? "border-warning/50 bg-warning/5"
        : "border-destructive/50 bg-destructive/5";

  const verdictBadgeClass = (b: TrustBreakdown) =>
    b.verdictColor === "success"
      ? "bg-success text-success-foreground border-success"
      : b.verdictColor === "warning"
        ? "bg-warning text-warning-foreground border-warning"
        : "bg-destructive text-destructive-foreground border-destructive";

  const chartData = breakdown
    ? [
        { name: "ML Confidence", value: breakdown.mlConfidencePct, color: "hsl(var(--primary))" },
        { name: "Keyword Risk", value: breakdown.keywordRiskPct, color: "hsl(var(--destructive))" },
        { name: "Company Trust", value: breakdown.companyTrustPct, color: "hsl(var(--accent))" },
        {
          name: "Final Score",
          value: breakdown.trustScore,
          color:
            breakdown.verdictColor === "success"
              ? "hsl(var(--success))"
              : breakdown.verdictColor === "warning"
                ? "hsl(var(--warning))"
                : "hsl(var(--destructive))",
        },
      ]
    : [];

  return (
    <section id="advanced" className="py-16 bg-secondary/30 border-t border-border">
      <div className="container mx-auto px-4 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <Badge variant="outline" className="mb-3">Advanced</Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">
            Advanced Trust Analysis
          </h2>
          <p className="text-muted-foreground mt-2">
            Combines machine learning, scam-keyword detection, and live company verification
            into a single explainable trust score.
          </p>
        </div>

        <Card className="max-w-4xl mx-auto shadow-lg border-border/50">
          <CardHeader>
            <CardTitle>Run Advanced Analysis</CardTitle>
            <CardDescription>
              Paste a job description and the company website or LinkedIn URL.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="Paste the job description here..."
              className="min-h-[160px] text-base resize-none"
              value={jobDescription}
              onChange={(e) => {
                setJobDescription(e.target.value);
                if (validationError) setValidationError("");
              }}
              maxLength={10000}
            />
            <Input
              placeholder="https://company.com  or  https://linkedin.com/company/..."
              value={companyUrl}
              onChange={(e) => setCompanyUrl(e.target.value)}
              maxLength={500}
            />

            {validationError && (
              <Alert variant="destructive" className="bg-destructive/10 border-destructive/30">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{validationError}</AlertDescription>
              </Alert>
            )}

            <Button
              onClick={handleAnalyze}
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
                  <ShieldCheck className="mr-2 h-5 w-5" />
                  Run Advanced Analysis
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {apiError && (
          <Alert variant="destructive" className="max-w-4xl mx-auto">
            <AlertCircle className="h-5 w-5" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{apiError}</AlertDescription>
          </Alert>
        )}

        {breakdown && verdictIcon && (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Verdict card */}
            <Card className={`shadow-xl border-2 ${verdictTone(breakdown)}`}>
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-xl text-muted-foreground font-medium">
                  Final Verdict
                </CardTitle>
              </CardHeader>
              <CardContent className="text-center space-y-6 pb-8">
                <div className="flex justify-center">
                  <div
                    className={`p-4 rounded-full ${
                      breakdown.verdictColor === "success"
                        ? "bg-success/10"
                        : breakdown.verdictColor === "warning"
                          ? "bg-warning/10"
                          : "bg-destructive/10"
                    }`}
                  >
                    {(() => {
                      const Icon = verdictIcon;
                      return (
                        <Icon
                          className={`h-16 w-16 ${
                            breakdown.verdictColor === "success"
                              ? "text-success"
                              : breakdown.verdictColor === "warning"
                                ? "text-warning"
                                : "text-destructive"
                          }`}
                        />
                      );
                    })()}
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={`text-2xl md:text-3xl font-bold px-6 py-3 ${verdictBadgeClass(breakdown)}`}
                >
                  {breakdown.verdict}
                </Badge>
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-2 text-muted-foreground">
                    <TrendingUp className="h-5 w-5" />
                    <span className="text-lg font-medium">Trust Score</span>
                  </div>
                  <div className="text-5xl font-bold text-foreground">
                    {breakdown.trustScore}
                    <span className="text-2xl text-muted-foreground">/100</span>
                  </div>
                  <div className="w-full max-w-sm mx-auto bg-muted rounded-full h-3 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        breakdown.verdictColor === "success"
                          ? "bg-success"
                          : breakdown.verdictColor === "warning"
                            ? "bg-warning"
                            : "bg-destructive"
                      }`}
                      style={{ width: `${breakdown.trustScore}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Bar chart */}
            <Card>
              <CardHeader>
                <CardTitle>Score Breakdown</CardTitle>
                <CardDescription>How each signal contributes to the trust score.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "var(--radius)",
                          color: "hsl(var(--foreground))",
                        }}
                        cursor={{ fill: "hsl(var(--muted))" }}
                      />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                        {chartData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Details grid */}
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Globe className="h-5 w-5 text-primary" />
                    Company Verification
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <Row
                    label="Website"
                    value={
                      verification
                        ? verification.valid
                          ? "Valid"
                          : "Invalid / unreachable"
                        : "Not provided"
                    }
                    ok={verification?.valid ?? null}
                  />
                  <Row
                    label={
                      <span className="flex items-center gap-1">
                        <Linkedin className="h-3.5 w-3.5" /> LinkedIn
                      </span>
                    }
                    value={verification?.linkedin ? "Yes" : "No"}
                    ok={verification?.linkedin ?? null}
                  />
                  <Row
                    label="Domain"
                    value={verification?.domain || "—"}
                    ok={null}
                  />
                  <Row
                    label="Extracted company"
                    value={breakdown.extractedCompany || "Not detected"}
                    ok={null}
                  />
                  <Row
                    label="Name match"
                    value={
                      breakdown.companyNameMatch === null
                        ? "—"
                        : breakdown.companyNameMatch
                          ? "Match"
                          : "Mismatch"
                    }
                    ok={breakdown.companyNameMatch}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-warning" />
                    Risk Indicators
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <Row
                    label="ML prediction"
                    value={mlResult?.prediction ?? "—"}
                    ok={mlResult ? !mlResult.prediction.toLowerCase().includes("fake") : null}
                  />
                  <Row
                    label="ML confidence"
                    value={mlResult ? `${Math.round(mlResult.confidence * 100)}%` : "—"}
                    ok={null}
                  />
                  <div>
                    <div className="text-muted-foreground mb-2">Scam keywords detected</div>
                    {breakdown.matchedKeywords.length === 0 ? (
                      <Badge variant="outline" className="bg-success/10 text-success border-success/30">
                        None
                      </Badge>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {breakdown.matchedKeywords.map((k) => (
                          <Badge
                            key={k}
                            variant="outline"
                            className="bg-destructive/10 text-destructive border-destructive/30"
                          >
                            {k}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Reasons */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Why this verdict?</CardTitle>
                <CardDescription>Each signal that influenced the trust score.</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  {breakdown.reasons.map((r, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-muted-foreground">•</span>
                      <span className="text-foreground">{r}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </section>
  );
};

const Row = ({
  label,
  value,
  ok,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  ok: boolean | null;
}) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-muted-foreground">{label}</span>
    <span className="flex items-center gap-1.5 font-medium text-foreground">
      {ok === true && <CheckCircle2 className="h-4 w-4 text-success" />}
      {ok === false && <XCircle className="h-4 w-4 text-destructive" />}
      {value}
    </span>
  </div>
);

export default AdvancedAnalysisSection;
