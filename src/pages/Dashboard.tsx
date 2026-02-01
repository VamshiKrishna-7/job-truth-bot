import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, History, ArrowLeft, AlertTriangle, CheckCircle } from "lucide-react";
import { format } from "date-fns";

interface Prediction {
  id: string;
  job_description: string;
  prediction: string;
  confidence: number;
  created_at: string;
}

const Dashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    const fetchPredictions = async () => {
      if (!user) return;

      const { data, error } = await supabase
        .from("job_predictions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching predictions:", error);
      } else {
        setPredictions(data || []);
      }
      setLoading(false);
    };

    if (user) {
      fetchPredictions();
    }
  }, [user]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const truncateText = (text: string, maxLength: number = 100) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 py-8">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <History className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold text-foreground">Prediction History</h1>
            </div>
            <Button variant="outline" onClick={() => navigate("/")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </div>

          <Card className="shadow-lg border-border/50">
            <CardHeader>
              <CardTitle>Your Analysis History</CardTitle>
              <CardDescription>
                View all your previous job posting analyses and their results
              </CardDescription>
            </CardHeader>
            <CardContent>
              {predictions.length === 0 ? (
                <div className="text-center py-12">
                  <History className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground text-lg">No predictions yet</p>
                  <p className="text-muted-foreground text-sm mt-2">
                    Start analyzing job postings to see your history here
                  </p>
                  <Button className="mt-4" onClick={() => navigate("/")}>
                    Analyze a Job Posting
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[40%]">Job Description</TableHead>
                        <TableHead>Prediction</TableHead>
                        <TableHead>Confidence</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {predictions.map((pred) => (
                        <TableRow key={pred.id}>
                          <TableCell className="font-medium">
                            <div className="max-w-md">
                              <p className="text-sm text-foreground">
                                {truncateText(pred.job_description)}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={pred.prediction === "Fake Job" ? "destructive" : "default"}
                              className={
                                pred.prediction === "Fake Job"
                                  ? "bg-destructive/10 text-destructive border-destructive/30"
                                  : "bg-success/10 text-success border-success/30"
                              }
                            >
                              {pred.prediction === "Fake Job" ? (
                                <AlertTriangle className="h-3 w-3 mr-1" />
                              ) : (
                                <CheckCircle className="h-3 w-3 mr-1" />
                              )}
                              {pred.prediction}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="font-semibold">
                              {(pred.confidence * 100).toFixed(1)}%
                            </span>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {format(new Date(pred.created_at), "MMM d, yyyy HH:mm")}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Dashboard;
