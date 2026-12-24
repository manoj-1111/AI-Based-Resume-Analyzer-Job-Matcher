/**
 * Configurable scoring weights for job matching.
 * All weights must sum to 1.0.
 * Each component is normalized to 0-100 before weighting.
 */
export const MATCH_WEIGHTS = {
  requiredSkills: 0.35,
  preferredSkills: 0.15,
  experience: 0.20,
  education: 0.10,
  keywords: 0.10,
  formatting: 0.10,
} as const;

export type MatchWeights = typeof MATCH_WEIGHTS;

/**
 * Weights for standalone resume quality analysis (no job context).
 * These sum to 1.0.
 */
export const RESUME_WEIGHTS = {
  contact: 0.08,
  summary: 0.07,
  skills: 0.25,
  experience: 0.20,
  education: 0.12,
  projects: 0.10,
  certifications: 0.05,
  formatting: 0.08,
  keywords: 0.05,
} as const;

export const ATS_READINESS_WEIGHTS = {
  parseability: 0.25,
  contactCompleteness: 0.15,
  sectionCompleteness: 0.20,
  keywordDensity: 0.15,
  formattingQuality: 0.15,
  lengthAndStructure: 0.10,
} as const;

export function validateWeights(weights: Record<string, number>): boolean {
  const sum = Object.values(weights).reduce((a, b) => a + b, 0);
  return Math.abs(sum - 1.0) < 0.001;
}
