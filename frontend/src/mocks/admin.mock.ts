export interface UserGrowthPoint {
  month: string;
  students: number;
  scans: number;
}

export const MOCK_USER_GROWTH_SERIES: UserGrowthPoint[] = [
  { month: 'Jul', students: 18, scans: 34 },
  { month: 'Aug', students: 32, scans: 61 },
  { month: 'Sep', students: 49, scans: 94 },
  { month: 'Oct', students: 68, scans: 128 },
  { month: 'Nov', students: 92, scans: 175 },
  { month: 'Dec', students: 118, scans: 224 },
];
