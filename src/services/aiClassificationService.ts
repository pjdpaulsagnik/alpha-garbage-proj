import type { ReportCategory } from '@/features/report/models/garbageReport';

// Mock Gemini Vision classification. Mirrors the server-side mock so the
// citizen sees the same suggestion the officer dashboard will show. Swap the
// body of `classifyReportImage` for a real Gemini call later — the returned
// shape is the API contract.

export interface AiClassificationResult {
  category: ReportCategory;
  confidence: number;
  severityEstimate: 'High' | 'Medium' | 'Low';
  notes: string;
}

const RESULTS: AiClassificationResult[] = [
  { category: 'Smoke', confidence: 0.92, severityEstimate: 'High', notes: 'Dense dark smoke consistent with open burning' },
  { category: 'Garbage Burning', confidence: 0.89, severityEstimate: 'High', notes: 'Visible waste pile with active combustion' },
  { category: 'Industrial Emission', confidence: 0.87, severityEstimate: 'High', notes: 'Stack emission with sustained discharge' },
  { category: 'Dust', confidence: 0.84, severityEstimate: 'Medium', notes: 'Suspended particulate cloud, likely construction' },
  { category: 'Vehicle Emission', confidence: 0.81, severityEstimate: 'Medium', notes: 'Exhaust plume from heavy vehicle' },
  { category: 'Other', confidence: 0.62, severityEstimate: 'Low', notes: 'Pollution source visible but category ambiguous' },
];

// Weighted toward the common categories so demos feel plausible.
const WEIGHTS = [22, 24, 16, 18, 14, 6];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const ANALYSIS_DELAY_MS = 1400;

export async function classifyReportImage(imageUri: string): Promise<AiClassificationResult> {
  // Simulated inference latency so the "Analyzing…" state is visible.
  await new Promise((resolve) => setTimeout(resolve, ANALYSIS_DELAY_MS));

  const seed = hashString(imageUri);
  const total = WEIGHTS.reduce((s, w) => s + w, 0);
  let roll = seed % total;
  let picked = RESULTS[0];
  for (let i = 0; i < RESULTS.length; i += 1) {
    roll -= WEIGHTS[i];
    if (roll < 0) {
      picked = RESULTS[i];
      break;
    }
  }
  // jitter confidence a little per image
  const confidence = Math.min(0.97, Math.max(0.55, picked.confidence + ((seed % 9) - 4) / 100));
  return { ...picked, confidence };
}
