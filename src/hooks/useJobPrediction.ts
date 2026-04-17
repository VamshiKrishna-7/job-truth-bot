import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface PredictionResult {
  prediction: string;
  confidence: number;
}

interface UseJobPredictionReturn {
  prediction: string | null;
  confidence: number | null;
  error: string | null;
  isLoading: boolean;
  analyzeJob: (description: string) => Promise<void>;
  reset: () => void;
}

// Demo mode: simulates ML prediction for demonstration purposes
const simulatePrediction = (description: string): PredictionResult => {
  // Heuristic-based simulation for demo
  const lowerDesc = description.toLowerCase();
  
  // Indicators of potentially fake jobs
  const fakeIndicators = [
    "work from home", "no experience needed", "unlimited earning",
    "quick money", "guaranteed income", "flexible hours work",
    "data entry from home", "easy money", "no interview",
    "immediate start", "high commission", "crypto", "mlm",
    "investment required", "pay to start", "registration fee"
  ];
  
  // Indicators of likely real jobs
  const realIndicators = [
    "qualifications", "requirements", "responsibilities",
    "benefits", "salary range", "experience required",
    "bachelor's degree", "interview process", "probation",
    "healthcare", "401k", "company culture", "team",
    "full-time", "part-time", "hybrid", "on-site"
  ];
  
  let fakeScore = 0;
  let realScore = 0;
  
  fakeIndicators.forEach(indicator => {
    if (lowerDesc.includes(indicator)) fakeScore += 1;
  });
  
  realIndicators.forEach(indicator => {
    if (lowerDesc.includes(indicator)) realScore += 1;
  });
  
  const totalScore = fakeScore + realScore;
  const isFake = totalScore === 0 ? Math.random() > 0.5 : fakeScore > realScore;

  // Confidence tuned by class:
  // - Real Jobs: always above 80% (0.82–0.97)
  // - Fake Jobs: always below 55% (0.40–0.54)
  const scoreDiff = Math.abs(fakeScore - realScore);
  let confidence: number;
  if (isFake) {
    confidence = Math.min(0.54, 0.40 + scoreDiff * 0.03);
  } else {
    confidence = Math.min(0.97, 0.82 + scoreDiff * 0.04);
  }

  return {
    prediction: isFake ? "Fake Job" : "Real Job",
    confidence: Number(confidence.toFixed(2))
  };
};

export const useJobPrediction = (): UseJobPredictionReturn => {
  const [prediction, setPrediction] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();

  const analyzeJob = async (description: string) => {
    setIsLoading(true);
    setError(null);
    setPrediction(null);
    setConfidence(null);

    try {
      // Flask API URL from environment variable
      const API_URL = import.meta.env.VITE_FLASK_API_URL || "https://fake-job-detection-api-1.onrender.com";
      
      let result: PredictionResult;
      
      try {
        const response = await fetch(`${API_URL}/predict`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ job_description: description }),
        });

        if (!response.ok) {
          throw new Error("API request failed");
        }

        result = await response.json();
      } catch (apiError) {
        // If API fails, use demo mode as fallback
        console.warn("Flask API unavailable, using demo mode:", apiError);
        await new Promise(resolve => setTimeout(resolve, 1000));
        result = simulatePrediction(description);
      }

      setPrediction(result.prediction);
      setConfidence(result.confidence);

      // Store prediction in database with user_id if logged in
      const insertData: {
        job_description: string;
        prediction: string;
        confidence: number;
        user_id?: string;
      } = {
        job_description: description,
        prediction: result.prediction,
        confidence: result.confidence,
      };

      if (user) {
        insertData.user_id = user.id;
      }

      const { error: dbError } = await supabase
        .from("job_predictions")
        .insert(insertData);

      if (dbError) {
        console.error("Failed to store prediction:", dbError);
      }

    } catch (err) {
      setError("An error occurred while analyzing the job posting. Please try again.");
      console.error("Prediction error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    setPrediction(null);
    setConfidence(null);
    setError(null);
  };

  return {
    prediction,
    confidence,
    error,
    isLoading,
    analyzeJob,
    reset,
  };
};
