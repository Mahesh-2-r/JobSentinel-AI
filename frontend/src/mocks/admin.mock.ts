export interface UserGrowthPoint {
  month: string;
  jobSeekers: number;
  scans: number;
}

export const MOCK_USER_GROWTH_SERIES: UserGrowthPoint[] = [
  { month: 'Jul', jobSeekers: 18, scans: 34 },
  { month: 'Aug', jobSeekers: 32, scans: 61 },
  { month: 'Sep', jobSeekers: 49, scans: 94 },
  { month: 'Oct', jobSeekers: 68, scans: 128 },
  { month: 'Nov', jobSeekers: 92, scans: 175 },
  { month: 'Dec', jobSeekers: 118, scans: 224 },
];
