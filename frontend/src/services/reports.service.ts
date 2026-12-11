import {
  deleteReportFromApi,
  getReportsFromApi,
  patchReportStatusToApi,
  postReportToApi,
  USE_MOCK,
} from '@/services/api';
import { INITIAL_MOCK_REPORTS } from '@/mocks/reports.mock';
import type { ReportStatus, ScamReport } from '@/types/report.types';

const REPORTS_STORAGE_KEY = 'jobsentinel_scam_reports_v1';

export type CreateScamReportInput = Omit<ScamReport, 'id' | 'status' | 'submittedAt'>;

export function loadLocalReports(): ScamReport[] {
  try {
    const raw = localStorage.getItem(REPORTS_STORAGE_KEY);
    if (!raw) {
      if (USE_MOCK) {
        localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(INITIAL_MOCK_REPORTS));
        return INITIAL_MOCK_REPORTS;
      }
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return USE_MOCK ? INITIAL_MOCK_REPORTS : [];
  }
}

function saveLocalReports(list: ScamReport[]): void {
  try {
    localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
}

export async function fetchReportsList(): Promise<ScamReport[]> {
  if (USE_MOCK) {
    return loadLocalReports();
  }

  const dto = await getReportsFromApi(50);
  const mapped: ScamReport[] = (dto.reports || []).map((r) => ({
    id: r.report_id,
    analysisId: r.analysis_id || undefined,
    jobTitle: r.job_title,
    companyName: r.company_name || 'Unspecified',
    recruiterEmail: r.recruiter_email || undefined,
    jobUrl: r.application_url || undefined,
    description: r.details,
    status: (r.status === 'submitted' ? 'Pending' : r.status) as ReportStatus,
    submittedAt: r.created_at,
  }));
  saveLocalReports(mapped);
  return mapped;
}

export async function submitScamReport(
  input: CreateScamReportInput,
  reporterRole = 'job_seeker'
): Promise<ScamReport> {
  if (USE_MOCK) {
    await new Promise((resolve) => setTimeout(resolve, 260));
    const created: ScamReport = {
      ...input,
      id: `rep-${Date.now().toString(36)}`,
      status: 'Pending',
      submittedAt: new Date().toISOString(),
    };
    const existing = loadLocalReports();
    saveLocalReports([created, ...existing]);
    return created;
  }

  const dto = await postReportToApi(input, reporterRole);
  const created: ScamReport = {
    id: dto.report_id,
    analysisId: dto.analysis_id || undefined,
    jobTitle: dto.job_title,
    companyName: dto.company_name || input.companyName,
    recruiterName: input.recruiterName,
    recruiterEmail: dto.recruiter_email || undefined,
    jobUrl: dto.application_url || undefined,
    description: dto.details,
    evidenceFileName: input.evidenceFileName,
    status: (dto.status === 'submitted' ? 'Pending' : dto.status) as ReportStatus,
    submittedAt: dto.created_at,
    submittedByEmail: input.submittedByEmail,
  };
  const existing = loadLocalReports().filter((r) => r.id !== created.id);
  saveLocalReports([created, ...existing]);
  return created;
}

export function deleteReportFromLocal(reportId: string): ScamReport[] {
  const next = loadLocalReports().filter((r) => r.id !== reportId);
  saveLocalReports(next);
  // FIXED: Persist report deletion to FastAPI backend when live API mode is enabled.
  if (!USE_MOCK && reportId.startsWith('rep_')) {
    deleteReportFromApi(reportId).catch((err) => {
      console.warn('Unable to delete scam report on backend:', err);
    });
  }
  return next;
}

export function updateScamReportStatus(
  reportId: string,
  nextStatus: ReportStatus
): ScamReport[] {
  const next = loadLocalReports().map((report) =>
    report.id === reportId ? { ...report, status: nextStatus } : report
  );
  saveLocalReports(next);
  // FIXED: Persist moderation status changes to FastAPI backend when live API mode is enabled.
  if (!USE_MOCK && reportId.startsWith('rep_')) {
    patchReportStatusToApi(reportId, nextStatus).catch((err) => {
      console.warn('Unable to update report status on backend:', err);
    });
  }
  return next;
}
