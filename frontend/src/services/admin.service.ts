import { getDashboardStatsFromApi, USE_MOCK } from '@/services/api';
import { fetchAdminUsersViaApi } from '@/services/platform.service';
import { MOCK_USER_GROWTH_SERIES, type UserGrowthPoint } from '@/mocks/admin.mock';
import { getRegisteredUsersCount } from '@/services/auth.service';
import type { AnalysisResult } from '@/types/analysis.types';
import type { ScamReport } from '@/types/report.types';

export type { UserGrowthPoint };

export interface AdminOverviewMetrics {
  totalUsers: number;
  totalJobsAnalysed: number;
  totalScamReports: number;
  highRiskDetected: number;
  lowRiskCount: number;
  mediumRiskCount: number;
  highRiskCount: number;
  dataSource: 'mock' | 'fastapi';
}

export function getAdminUserGrowthSeries(): UserGrowthPoint[] {
  return MOCK_USER_GROWTH_SERIES;
}

export async function loadAdminOverviewMetrics(
  scans: AnalysisResult[],
  reports: ScamReport[]
): Promise<AdminOverviewMetrics> {
  const registeredCount = getRegisteredUsersCount();
  const baseDemoUsers = Math.max(registeredCount, 12);

  let low = 0;
  let medium = 0;
  let high = 0;
  for (const s of scans) {
    if (s.riskLevel === 'High') high += 1;
    else if (s.riskLevel === 'Medium') medium += 1;
    else low += 1;
  }

  if (!USE_MOCK) {
    try {
      const [apiStats, usersData] = await Promise.all([getDashboardStatsFromApi(), fetchAdminUsersViaApi().catch(() => null)]);
      const dist = apiStats.risk_level_distribution || {};
      const apiLow = Number(dist.Low ?? 0);
      const apiMed = Number(dist.Medium ?? 0);
      const apiHigh = Number(dist.High ?? 0);
      return {
        totalUsers: usersData ? usersData.total : baseDemoUsers,
        totalJobsAnalysed: apiStats.total_analyses,
        totalScamReports: apiStats.total_reports,
        highRiskDetected: apiHigh,
        lowRiskCount: apiLow,
        mediumRiskCount: apiMed,
        highRiskCount: apiHigh,
        dataSource: 'fastapi',
      };
    } catch {
      // Fallback to local aggregated counts if FastAPI stats unavailable
    }
  }

  return {
    totalUsers: baseDemoUsers,
    totalJobsAnalysed: scans.length,
    totalScamReports: reports.length,
    highRiskDetected: high,
    lowRiskCount: low,
    mediumRiskCount: medium,
    highRiskCount: high,
    dataSource: 'mock',
  };
}
