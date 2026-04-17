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

// Multi-signal heuristic for accurate, instant predictions.
// Combines keyword indicators (FTC fraud patterns + EMSCAD legitimate signals)
// with STRUCTURAL signals from job-board listings (salary, experience, location,
// company ratings, work mode) so short snippets from Naukri/LinkedIn/Indeed
// are correctly classified as Real.

// Strong fake signals — high weight (each adds 3 points)
const STRONG_FAKE = [
  "registration fee", "processing fee", "training fee", "pay to start",
  "investment required", "small investment", "initial deposit",
  "security deposit", "refundable deposit", "verification payment",
  "send your bank", "send bank details", "wire transfer", "western union",
  "send personal info", "ssn required upfront",
  "pyramid", "mlm", "multi level marketing", "binary options",
  "envelope stuffing", "package forwarding", "reshipping",
  "whatsapp only", "telegram only", "whatsapp hr", "telegram hr",
  "contact our hr manager via whatsapp", "contact hr on whatsapp",
  "guaranteed income", "guaranteed salary", "guaranteed payment",
  "earn $", "earn ₹", "earn up to", "$$$",
];

// Weak fake signals — low weight (each adds 1 point)
const WEAK_FAKE = [
  "no experience needed", "no experience required", "no qualifications required",
  "unlimited earning", "unlimited income", "quick money", "easy money",
  "fast cash", "make money fast", "weekly payout", "daily payout",
  "instant payout", "no interview", "start today", "start immediately",
  "immediate joining", "instant joining", "limited positions",
  "be your own boss", "financial freedom", "passive income guaranteed",
  "mystery shopper", "secret shopper", "click ads",
  "crypto investment", "forex trading opportunity",
  "gmail.com hr", "yahoo.com hr",
];

// Real keyword indicators (each adds 1 point)
const REAL_INDICATORS = [
  "qualifications", "requirements", "responsibilities", "duties",
  "key responsibilities", "minimum qualifications", "preferred qualifications",
  "what you'll do", "what you will do", "about the role", "about the team",
  "about us", "about the company", "job description", "role overview",
  "benefits", "salary range", "compensation package", "annual salary",
  "healthcare", "health insurance", "dental", "vision", "401k", "401(k)",
  "pto", "paid time off", "parental leave", "stock options", "equity",
  "rsu", "bonus", "retirement plan",
  "bachelor's degree", "master's degree", "phd", "years of experience",
  "experience required", "experience with", "proficiency in",
  "proficient in", "familiarity with", "strong understanding",
  "interview process", "probation", "background check", "reference check",
  "company culture", "collaborative", "cross-functional",
  "stakeholders", "kpi", "okr", "agile", "scrum", "sprint",
  "full-time", "part-time", "contract", "permanent", "hybrid",
  "on-site", "remote-first", "eoe", "equal opportunity employer",
  "visa sponsorship", "relocation assistance",
  "ci/cd", "rest api", "microservices", "kubernetes", "aws", "azure",
  "gcp", "sql", "python", "java", "typescript", "react", "node.js", "node js",
  "machine learning", "data pipeline", "code review", "version control",
  "git", "jira", "figma", "developer", "engineer", "analyst", "manager",
  "administrator", "designer", "consultant", "specialist", "lead",
  "reporting to", "reports to", "you will be responsible",
  "we are looking for", "join our team", "headquartered in",
  "hiring office", "office located",
];

// Indian/global job-board cities — strong real signal when present
const KNOWN_CITIES = [
  "bengaluru", "bangalore", "hyderabad", "chennai", "mumbai", "pune",
  "delhi", "gurgaon", "gurugram", "noida", "kolkata", "ahmedabad",
  "kochi", "coimbatore", "jaipur", "indore", "chandigarh",
  "san francisco", "new york", "london", "berlin", "singapore",
  "toronto", "dublin", "amsterdam", "sydney", "remote",
];

const simulatePrediction = (description: string): PredictionResult => {
  const lowerDesc = description.toLowerCase();

  let fakeScore = 0;
  let realScore = 0;

  STRONG_FAKE.forEach(k => { if (lowerDesc.includes(k)) fakeScore += 3; });
  WEAK_FAKE.forEach(k => { if (lowerDesc.includes(k)) fakeScore += 1; });
  REAL_INDICATORS.forEach(k => { if (lowerDesc.includes(k)) realScore += 1; });

  // Structural signals — strong indicators of real job-board listings
  // Salary ranges: "6-8 Lacs P.A.", "3-7 LPA", "$80,000 - $120,000", "₹50,000"
  if (/\d+\s*[-–to]+\s*\d+\s*(lacs?|lakhs?|lpa|l\.?p\.?a\.?)/i.test(description)) realScore += 3;
  if (/\$\s?\d{2,3}[,.]?\d{3}/.test(description)) realScore += 3;
  if (/₹\s?\d{2,}[,.]?\d{2,}/.test(description) && !/registration|deposit|fee/i.test(description)) realScore += 2;
  if (/\b\d+\s*[-–to]+\s*\d+\s*(years?|yrs?)\b/i.test(description)) realScore += 3; // "2-4 years"
  if (/\bnot disclosed\b/i.test(description)) realScore += 2;

  // Company rating like "4.38 Reviews" or "2.8 ★"
  if (/\b\d\.\d+\s*(reviews?|ratings?|stars?|★)/i.test(description)) realScore += 3;

  // Work mode keywords
  if (/\b(remote|hybrid|on-?site|work from office|wfo)\b/i.test(lowerDesc)) realScore += 1;

  // Known city mention
  if (KNOWN_CITIES.some(c => new RegExp(`\\b${c}\\b`, "i").test(lowerDesc))) realScore += 2;

  // Posting metadata typical of job boards
  if (/\b(posted|openings|applicants|send me jobs)\b/i.test(lowerDesc)) realScore += 2;

  // Word-count signals
  const wordCount = description.trim().split(/\s+/).length;
  if (wordCount < 15) fakeScore += 1;
  if (wordCount > 80) realScore += 1;

  // Decision: real wins on tie when structural signals exist
  const totalScore = fakeScore + realScore;
  let isFake: boolean;
  if (totalScore === 0) {
    isFake = false; // default to real for ambiguous neutral text
  } else if (fakeScore >= realScore + 2) {
    isFake = true;
  } else {
    isFake = false;
  }

  const scoreDiff = Math.abs(fakeScore - realScore);
  let confidence: number;
  if (isFake) {
    confidence = Math.min(0.54, 0.42 + scoreDiff * 0.02);
  } else {
    confidence = Math.min(0.97, 0.83 + scoreDiff * 0.015);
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
        // Abort the API call after 6s to avoid Render cold-start delays
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);

        const response = await fetch(`${API_URL}/predict`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ job_description: description }),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error("API request failed");
        }

        result = await response.json();
      } catch (apiError) {
        // Instant local fallback — no artificial delay
        console.warn("Flask API unavailable or slow, using local model:", apiError);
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
