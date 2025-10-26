/**
 * WHO Child Growth Standards (2006)
 * Reference: https://www.who.int/tools/child-growth-standards
 * Data includes percentiles for weight-for-age and length-for-age
 * Age in months (0-24), measurements in kg and cm
 */

export type Gender = 'boy' | 'girl';
export type Percentile = 5 | 25 | 50 | 75 | 95;

export interface GrowthStandard {
  month: number;
  p5: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
}

/**
 * WHO Weight-for-Age Standards (kg)
 * Boys 0-24 months
 */
export const WEIGHT_FOR_AGE_BOYS: GrowthStandard[] = [
  { month: 0, p5: 2.9, p25: 3.3, p50: 3.5, p75: 3.9, p95: 4.4 },
  { month: 1, p5: 3.9, p25: 4.5, p50: 4.9, p75: 5.4, p95: 6.0 },
  { month: 2, p5: 4.9, p25: 5.6, p50: 6.0, p75: 6.6, p95: 7.5 },
  { month: 3, p5: 5.7, p25: 6.4, p50: 7.0, p75: 7.6, p95: 8.6 },
  { month: 4, p5: 6.2, p25: 7.0, p50: 7.6, p75: 8.3, p95: 9.4 },
  { month: 5, p5: 6.7, p25: 7.5, p50: 8.2, p75: 8.9, p95: 10.1 },
  { month: 6, p5: 7.1, p25: 7.9, p50: 8.6, p75: 9.4, p95: 10.6 },
  { month: 7, p5: 7.4, p25: 8.3, p50: 9.0, p75: 9.8, p95: 11.1 },
  { month: 8, p5: 7.7, p25: 8.6, p50: 9.4, p75: 10.2, p95: 11.5 },
  { month: 9, p5: 8.0, p25: 8.9, p50: 9.7, p75: 10.5, p95: 11.9 },
  { month: 10, p5: 8.2, p25: 9.2, p50: 10.0, p75: 10.9, p95: 12.3 },
  { month: 11, p5: 8.4, p25: 9.4, p50: 10.3, p75: 11.2, p95: 12.6 },
  { month: 12, p5: 8.6, p25: 9.6, p50: 10.5, p75: 11.5, p95: 13.0 },
  { month: 15, p5: 9.2, p25: 10.3, p50: 11.3, p75: 12.3, p95: 13.9 },
  { month: 18, p5: 9.8, p25: 10.9, p50: 12.0, p75: 13.0, p95: 14.8 },
  { month: 21, p5: 10.3, p25: 11.5, p50: 12.6, p75: 13.7, p95: 15.6 },
  { month: 24, p5: 10.8, p25: 12.1, p50: 13.2, p75: 14.4, p95: 16.4 },
];

/**
 * WHO Weight-for-Age Standards (kg)
 * Girls 0-24 months
 */
export const WEIGHT_FOR_AGE_GIRLS: GrowthStandard[] = [
  { month: 0, p5: 2.8, p25: 3.2, p50: 3.4, p75: 3.7, p95: 4.2 },
  { month: 1, p5: 3.6, p25: 4.2, p50: 4.5, p75: 5.0, p95: 5.6 },
  { month: 2, p5: 4.5, p25: 5.1, p50: 5.6, p75: 6.2, p95: 7.0 },
  { month: 3, p5: 5.2, p25: 5.9, p50: 6.4, p75: 7.0, p95: 8.0 },
  { month: 4, p5: 5.7, p25: 6.4, p50: 7.0, p75: 7.7, p95: 8.8 },
  { month: 5, p5: 6.1, p25: 6.9, p50: 7.5, p75: 8.2, p95: 9.4 },
  { month: 6, p5: 6.5, p25: 7.3, p50: 7.9, p75: 8.7, p95: 9.9 },
  { month: 7, p5: 6.8, p25: 7.6, p50: 8.3, p75: 9.1, p95: 10.3 },
  { month: 8, p5: 7.0, p25: 7.9, p50: 8.6, p75: 9.5, p95: 10.7 },
  { month: 9, p5: 7.3, p25: 8.2, p50: 9.0, p75: 9.9, p95: 11.2 },
  { month: 10, p5: 7.5, p25: 8.5, p50: 9.2, p75: 10.2, p95: 11.5 },
  { month: 11, p5: 7.7, p25: 8.7, p50: 9.5, p75: 10.5, p95: 11.9 },
  { month: 12, p5: 7.9, p25: 8.9, p50: 9.8, p75: 10.8, p95: 12.2 },
  { month: 15, p5: 8.5, p25: 9.6, p50: 10.5, p75: 11.6, p95: 13.1 },
  { month: 18, p5: 9.1, p25: 10.2, p50: 11.2, p75: 12.4, p95: 14.0 },
  { month: 21, p5: 9.6, p25: 10.8, p50: 11.9, p75: 13.1, p95: 14.8 },
  { month: 24, p5: 10.2, p25: 11.4, p50: 12.5, p75: 13.8, p95: 15.6 },
];

/**
 * WHO Length-for-Age Standards (cm)
 * Boys 0-24 months
 */
export const LENGTH_FOR_AGE_BOYS: GrowthStandard[] = [
  { month: 0, p5: 46.3, p25: 48.9, p50: 49.9, p75: 51.0, p95: 53.4 },
  { month: 1, p5: 51.1, p25: 53.4, p50: 54.7, p75: 56.0, p95: 58.4 },
  { month: 2, p5: 54.7, p25: 57.1, p50: 58.4, p75: 59.8, p95: 62.2 },
  { month: 3, p5: 58.1, p25: 60.3, p50: 61.4, p75: 62.7, p95: 65.3 },
  { month: 4, p5: 60.6, p25: 63.0, p50: 64.3, p75: 65.7, p95: 68.0 },
  { month: 5, p5: 63.0, p25: 65.3, p50: 66.8, p75: 68.0, p95: 70.4 },
  { month: 6, p5: 65.1, p25: 67.4, p50: 68.8, p75: 70.2, p95: 72.5 },
  { month: 7, p5: 66.8, p25: 69.3, p50: 70.6, p75: 72.2, p95: 74.5 },
  { month: 8, p5: 68.4, p25: 70.9, p50: 72.4, p75: 74.0, p95: 76.3 },
  { month: 9, p5: 70.1, p25: 72.3, p50: 74.0, p75: 75.7, p95: 78.0 },
  { month: 10, p5: 71.5, p25: 73.9, p50: 75.6, p75: 77.2, p95: 79.6 },
  { month: 11, p5: 72.8, p25: 75.3, p50: 77.0, p75: 78.7, p95: 81.2 },
  { month: 12, p5: 74.1, p25: 76.6, p50: 78.4, p75: 80.2, p95: 82.7 },
  { month: 15, p5: 77.1, p25: 79.9, p50: 81.7, p75: 83.6, p95: 86.4 },
  { month: 18, p5: 79.9, p25: 82.5, p50: 84.5, p75: 86.7, p95: 89.4 },
  { month: 21, p5: 82.3, p25: 85.1, p50: 87.1, p75: 89.2, p95: 92.2 },
  { month: 24, p5: 84.4, p25: 87.4, p50: 89.6, p75: 91.9, p95: 94.9 },
];

/**
 * WHO Length-for-Age Standards (cm)
 * Girls 0-24 months
 */
export const LENGTH_FOR_AGE_GIRLS: GrowthStandard[] = [
  { month: 0, p5: 45.6, p25: 48.0, p50: 49.1, p75: 50.0, p95: 52.7 },
  { month: 1, p5: 50.0, p25: 52.2, p50: 53.7, p75: 54.9, p95: 57.4 },
  { month: 2, p5: 53.2, p25: 55.8, p50: 57.1, p75: 58.4, p95: 60.9 },
  { month: 3, p5: 56.2, p25: 58.5, p50: 59.8, p75: 61.2, p95: 63.8 },
  { month: 4, p5: 58.4, p25: 60.9, p50: 62.1, p75: 63.6, p95: 66.2 },
  { month: 5, p5: 60.8, p25: 63.0, p50: 64.4, p75: 65.9, p95: 68.5 },
  { month: 6, p5: 62.7, p25: 64.8, p50: 66.4, p75: 67.9, p95: 70.6 },
  { month: 7, p5: 64.1, p25: 66.5, p50: 68.0, p75: 69.8, p95: 72.4 },
  { month: 8, p5: 65.6, p25: 68.0, p50: 69.8, p75: 71.5, p95: 74.1 },
  { month: 9, p5: 67.0, p25: 69.4, p50: 71.3, p75: 73.2, p95: 75.9 },
  { month: 10, p5: 68.3, p25: 70.9, p50: 72.8, p75: 74.7, p95: 77.4 },
  { month: 11, p5: 69.6, p25: 72.1, p50: 74.2, p75: 76.2, p95: 78.9 },
  { month: 12, p5: 70.8, p25: 73.4, p50: 75.5, p75: 77.6, p95: 80.3 },
  { month: 15, p5: 73.9, p25: 76.8, p50: 78.9, p75: 81.2, p95: 84.0 },
  { month: 18, p5: 76.7, p25: 79.5, p50: 81.7, p75: 84.0, p95: 87.1 },
  { month: 21, p5: 79.2, p25: 82.0, p50: 84.4, p75: 86.9, p95: 90.1 },
  { month: 24, p5: 81.3, p25: 84.4, p50: 86.9, p75: 89.3, p95: 92.9 },
];

/**
 * Calculate age in months from birthdate
 */
export function calculateAgeInMonths(birthdate: Date): number {
  const now = new Date();
  const months = (now.getFullYear() - birthdate.getFullYear()) * 12 +
                 (now.getMonth() - birthdate.getMonth());
  return Math.max(0, months);
}

/**
 * Get growth standards based on gender and measurement type
 */
export function getGrowthStandards(
  gender: Gender,
  type: 'weight' | 'length'
): GrowthStandard[] {
  if (type === 'weight') {
    return gender === 'boy' ? WEIGHT_FOR_AGE_BOYS : WEIGHT_FOR_AGE_GIRLS;
  } else {
    return gender === 'boy' ? LENGTH_FOR_AGE_BOYS : LENGTH_FOR_AGE_GIRLS;
  }
}

/**
 * Interpolate growth standard for exact age in months
 */
function interpolateStandard(
  standards: GrowthStandard[],
  ageInMonths: number
): GrowthStandard | null {
  // Find closest standards
  const lower = standards.reduce((prev, curr) =>
    curr.month <= ageInMonths ? curr : prev
  );
  const upper = standards.find(s => s.month > ageInMonths) || lower;

  if (lower === upper) {
    return lower;
  }

  // Linear interpolation
  const ratio = (ageInMonths - lower.month) / (upper.month - lower.month);

  return {
    month: ageInMonths,
    p5: lower.p5 + (upper.p5 - lower.p5) * ratio,
    p25: lower.p25 + (upper.p25 - lower.p25) * ratio,
    p50: lower.p50 + (upper.p50 - lower.p50) * ratio,
    p75: lower.p75 + (upper.p75 - lower.p75) * ratio,
    p95: lower.p95 + (upper.p95 - lower.p95) * ratio,
  };
}

/**
 * Calculate percentile for a measurement
 */
export function calculatePercentile(
  value: number,
  gender: Gender,
  ageInMonths: number,
  type: 'weight' | 'length'
): { percentile: number; category: string } {
  const standards = getGrowthStandards(gender, type);
  const standard = interpolateStandard(standards, ageInMonths);

  if (!standard) {
    return { percentile: 50, category: 'Unknown' };
  }

  let percentile: number;
  let category: string;

  if (value < standard.p5) {
    percentile = 2.5;
    category = 'Below 5th';
  } else if (value < standard.p25) {
    percentile = 15;
    category = '5th-25th';
  } else if (value < standard.p50) {
    percentile = 37.5;
    category = '25th-50th';
  } else if (value < standard.p75) {
    percentile = 62.5;
    category = '50th-75th';
  } else if (value < standard.p95) {
    percentile = 85;
    category = '75th-95th';
  } else {
    percentile = 97.5;
    category: 'Above 95th';
  }

  return { percentile, category };
}

/**
 * Get percentile curve data for charts
 */
export function getPercentileCurves(
  gender: Gender,
  type: 'weight' | 'length',
  maxMonths: number = 24
): {
  p5: Array<{ month: number; value: number }>;
  p25: Array<{ month: number; value: number }>;
  p50: Array<{ month: number; value: number }>;
  p75: Array<{ month: number; value: number }>;
  p95: Array<{ month: number; value: number }>;
} {
  const standards = getGrowthStandards(gender, type);
  const filtered = standards.filter(s => s.month <= maxMonths);

  return {
    p5: filtered.map(s => ({ month: s.month, value: s.p5 })),
    p25: filtered.map(s => ({ month: s.month, value: s.p25 })),
    p50: filtered.map(s => ({ month: s.month, value: s.p50 })),
    p75: filtered.map(s => ({ month: s.month, value: s.p75 })),
    p95: filtered.map(s => ({ month: s.month, value: s.p95 })),
  };
}

/**
 * Assess growth status
 */
export function assessGrowthStatus(
  weight: number,
  height: number,
  gender: Gender,
  ageInMonths: number
): {
  weightStatus: string;
  heightStatus: string;
  overall: string;
  alert: boolean;
} {
  const weightPercentile = calculatePercentile(weight, gender, ageInMonths, 'weight');
  const heightPercentile = calculatePercentile(height, gender, ageInMonths, 'length');

  let weightStatus = 'Normal';
  let heightStatus = 'Normal';
  let overall = 'Healthy growth';
  let alert = false;

  // Weight assessment
  if (weightPercentile.percentile < 5) {
    weightStatus = 'Underweight';
    alert = true;
  } else if (weightPercentile.percentile > 95) {
    weightStatus = 'Overweight';
    alert = true;
  }

  // Height assessment
  if (heightPercentile.percentile < 5) {
    heightStatus = 'Short stature';
    alert = true;
  } else if (heightPercentile.percentile > 95) {
    heightStatus = 'Tall stature';
  }

  // Overall assessment
  if (alert) {
    overall = 'Consult pediatrician for growth assessment';
  } else if (weightPercentile.percentile < 25 || heightPercentile.percentile < 25) {
    overall = 'Monitor growth trends';
  }

  return { weightStatus, heightStatus, overall, alert };
}
