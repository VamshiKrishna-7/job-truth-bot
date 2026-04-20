// Trust score engine — combines ML, keyword risk, and company verification
// into a single explainable score (0–100) with a final verdict.

export const SCAM_KEYWORDS = [
  "payment",
  "registration fee",
  "earn money",
  "urgent hiring",
  "work from home",
  "no experience",
] as const;

export interface VerificationData {
  valid: boolean;
  linkedin: boolean;
  domain: string;
}

export interface TrustInputs {
  prediction: "Fake Job" | "Real Job" | string;
  confidence: number;
  jobDescription: string;
  verification: VerificationData | null;
}

export interface TrustBreakdown {
  trustScore: number;
  verdict: "Real Job" | "Suspicious Job" | "Fake Job";
  verdictColor: "success" | "warning" | "destructive";
  mlConfidencePct: number;
  keywordRiskPct: number;
  companyTrustPct: number;
  matchedKeywords: string[];
  companyNameMatch: boolean | null;
  extractedCompany: string | null;
  reasons: string[];
}

// Lightweight company-name extraction from job description.
// Heuristic: look for "at <Name>", "with <Name>", "join <Name>", or capitalized
// company-like phrases near the start of the text.
export function extractCompanyName(text: string): string | null {
  if (!text) return null;
  const patterns = [
    /\bat\s+([A-Z][A-Za-z0-9&.\-]+(?:\s+[A-Z][A-Za-z0-9&.\-]+){0,3})/,
    /\bwith\s+([A-Z][A-Za-z0-9&.\-]+(?:\s+[A-Z][A-Za-z0-9&.\-]+){0,3})/,
    /\bjoin\s+([A-Z][A-Za-z0-9&.\-]+(?:\s+[A-Z][A-Za-z0-9&.\-]+){0,3})/,
    /\bcompany[:\s]+([A-Z][A-Za-z0-9&.\-]+(?:\s+[A-Z][A-Za-z0-9&.\-]+){0,3})/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m && m[1]) {
      const candidate = m[1].trim().replace(/[.,;:]+$/, "");
      // Filter common false positives
      if (!/^(We|Our|The|This|A|An|Looking|Seeking)$/i.test(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

export function detectScamKeywords(text: string): string[] {
  const lower = text.toLowerCase();
  return SCAM_KEYWORDS.filter((k) => lower.includes(k));
}

function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

export function checkCompanyMatch(
  company: string | null,
  verification: VerificationData | null,
  websiteUrl: string,
): boolean {
  if (!company || !verification) return false;
  const haystack = `${verification.domain} ${websiteUrl}`.toLowerCase();
  const tokens = tokenize(company);
  if (tokens.length === 0) return false;
  return tokens.some((t) => haystack.includes(t));
}

export function computeTrustScore(
  inputs: TrustInputs,
  websiteUrl: string,
): TrustBreakdown {
  const reasons: string[] = [];
  let score = 50;

  const isFakeML = inputs.prediction.toLowerCase().includes("fake");
  if (isFakeML) {
    score -= 30;
    reasons.push("ML model flagged as Fake (−30)");
  } else {
    score += 20;
    reasons.push("ML model flagged as Real (+20)");
  }

  if (inputs.confidence > 0.8) {
    score += 10;
    reasons.push(`High ML confidence ${(inputs.confidence * 100).toFixed(0)}% (+10)`);
  }

  const matchedKeywords = detectScamKeywords(inputs.jobDescription);
  if (matchedKeywords.length > 0) {
    score -= 20;
    reasons.push(`Scam keywords detected: ${matchedKeywords.join(", ")} (−20)`);
  }

  if (inputs.verification) {
    if (inputs.verification.valid) {
      score += 15;
      reasons.push("Company website is reachable (+15)");
    } else {
      score -= 15;
      reasons.push("Company website unreachable / invalid (−15)");
    }
    if (inputs.verification.linkedin) {
      score += 15;
      reasons.push("LinkedIn page provided (+15)");
    }
  }

  const company = extractCompanyName(inputs.jobDescription);
  let nameMatch: boolean | null = null;
  if (inputs.verification && company) {
    nameMatch = checkCompanyMatch(company, inputs.verification, websiteUrl);
    if (nameMatch) {
      score += 10;
      reasons.push(`Company name "${company}" matches URL (+10)`);
    } else {
      score -= 10;
      reasons.push(`Company name "${company}" does not match URL (−10)`);
    }
  }

  const trustScore = Math.max(0, Math.min(100, score));

  let verdict: TrustBreakdown["verdict"];
  let verdictColor: TrustBreakdown["verdictColor"];
  if (trustScore >= 70) {
    verdict = "Real Job";
    verdictColor = "success";
  } else if (trustScore >= 40) {
    verdict = "Suspicious Job";
    verdictColor = "warning";
  } else {
    verdict = "Fake Job";
    verdictColor = "destructive";
  }

  // Bar values (0–100)
  const mlConfidencePct = Math.round(inputs.confidence * 100);
  const keywordRiskPct = Math.min(100, matchedKeywords.length * 25);
  let companyTrustPct = 0;
  if (inputs.verification) {
    if (inputs.verification.valid) companyTrustPct += 50;
    if (inputs.verification.linkedin) companyTrustPct += 25;
    if (nameMatch) companyTrustPct += 25;
  }

  return {
    trustScore,
    verdict,
    verdictColor,
    mlConfidencePct,
    keywordRiskPct,
    companyTrustPct,
    matchedKeywords,
    companyNameMatch: nameMatch,
    extractedCompany: company,
    reasons,
  };
}
