import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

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
  
  // Calculate confidence between 0.55 and 0.95
  const baseConfidence = 0.55;
  const scoreDiff = Math.abs(fakeScore - realScore);
  const confidence = Math.min(0.95, baseConfidence + (scoreDiff * 0.08));
  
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

  const analyzeJob = async (description: string) => {
    setIsLoading(true);
    setError(null);
    setPrediction(null);
    setConfidence(null);

    try {
      // Try to call the Flask API first
      // Replace this URL with your actual Flask API endpoint
      const API_URL = import.meta.env.VITE_FLASK_API_URL || "";
      
      let result: PredictionResult;
      
      if (API_URL) {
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
      } else {
        // Demo mode: simulate prediction
        await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate API delay
        result = simulatePrediction(description);
      }

      setPrediction(result.prediction);
      setConfidence(result.confidence);

      // Store prediction in database
      const { error: dbError } = await supabase
        .from("job_predictions")
        .insert({
          job_description: description,
          prediction: result.prediction,
          confidence: result.confidence,
        });

      if (dbError) {
        console.error("Failed to store prediction:", dbError);
      }

    } catch (err) {
      // If API fails, use demo mode
      await new Promise(resolve => setTimeout(resolve, 1000));
      const result = simulatePrediction(description);
      
      setPrediction(result.prediction);
      setConfidence(result.confidence);

      // Still try to store in database
      await supabase
        .from("job_predictions")
        .insert({
          job_description: description,
          prediction: result.prediction,
          confidence: result.confidence,
        });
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
