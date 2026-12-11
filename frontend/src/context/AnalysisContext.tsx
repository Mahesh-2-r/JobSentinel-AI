import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { USE_MOCK } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { cacheScanResult } from '@/services/job.service';
import {
  loadInitialHistoryScans,
  removeScanFromStorage,
  syncHistoryFromBackend,
} from '@/services/history.service';
import {
  fetchSavedJobsViaApi,
  removeSavedJobViaApi,
  saveJobViaApi,
} from '@/services/platform.service';
import {
  deleteReportFromLocal,
  fetchReportsList,
  loadLocalReports,
  submitScamReport,
  updateScamReportStatus,
  type CreateScamReportInput,
} from '@/services/reports.service';
import type { AnalysisResult } from '@/types/analysis.types';
import type { ReportStatus, ScamReport } from '@/types/report.types';

const SAVED_IDS_KEY = 'jobsentinel_saved_ids_v1';

function readSavedIds(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface ScanStats {
  total: number;
  low: number;
  medium: number;
  high: number;
}

interface AnalysisContextValue {
  scans: AnalysisResult[];
  savedIds: string[];
  reports: ScamReport[];
  stats: ScanStats;
  recordScan: (result: AnalysisResult) => void;
  deleteScan: (id: string) => void;
  toggleSaveResult: (id: string) => boolean;
  removeSavedResult: (id: string) => void;
  isResultSaved: (id: string) => boolean;
  getScanById: (id: string) => AnalysisResult | null;
  submitReport: (input: CreateScamReportInput) => Promise<ScamReport>;
  updateReportStatus: (id: string, nextStatus: ReportStatus) => void;
  deleteReport: (id: string) => void;
  clearPrivateData: () => void;
}

const AnalysisContext = createContext<AnalysisContextValue | null>(null);

export function AnalysisProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const activeUserId = session.userId || 'usr-job-seeker-01';
  const [scans, setScans] = useState<AnalysisResult[]>(() => loadInitialHistoryScans());
  const [savedIds, setSavedIds] = useState<string[]>(() => readSavedIds());
  const [reports, setReports] = useState<ScamReport[]>(() => loadLocalReports());
  const skipNextSavedPersistRef = useRef(false);

  useEffect(() => {
    let active = true;
    syncHistoryFromBackend(scans)
      .then((merged) => {
        if (active && merged.length !== scans.length) {
          setScans(merged);
        }
      })
      .catch((err) => {
        console.warn('Backend history sync unavailable:', err);
      });
    fetchReportsList()
      .then((remoteReports) => {
        if (active && remoteReports.length > 0) {
          setReports(remoteReports);
        }
      })
      .catch((err) => {
        console.warn('Backend reports sync unavailable:', err);
      });
    return () => {
      active = false;
    };
    // Run sync once on provider mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (USE_MOCK) return;
    let active = true;
    fetchSavedJobsViaApi(activeUserId)
      .then((res) => {
        if (!active) return;
        setSavedIds((prev) => Array.from(new Set([...res.saved_ids, ...prev])));
      })
      .catch((err) => {
        console.warn('Saved jobs sync unavailable:', err);
      });
    return () => {
      active = false;
    };
  }, [activeUserId]);

  useEffect(() => {
    if (skipNextSavedPersistRef.current) {
      skipNextSavedPersistRef.current = false;
      return;
    }
    try {
      localStorage.setItem(SAVED_IDS_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedIds]);

  const recordScan = useCallback((result: AnalysisResult) => {
    cacheScanResult(result);
    setScans((prev) => [result, ...prev.filter((item) => item.id !== result.id)]);
  }, []);

  const deleteScan = useCallback(
    (id: string) => {
      setScans((prev) => removeScanFromStorage(id, prev));
      setSavedIds((prev) => prev.filter((savedId) => savedId !== id));
      if (!USE_MOCK) {
        removeSavedJobViaApi(id, activeUserId).catch(() => {});
      }
    },
    [activeUserId]
  );

  const toggleSaveResult = useCallback(
    (id: string): boolean => {
      const currentlySaved = savedIds.includes(id);
      const savedNow = !currentlySaved;
      setSavedIds((prev) =>
        currentlySaved ? prev.filter((item) => item !== id) : [id, ...prev.filter((x) => x !== id)]
      );
      if (!USE_MOCK) {
        const op = savedNow
          ? saveJobViaApi(id, activeUserId)
          : removeSavedJobViaApi(id, activeUserId);
        op.catch((err) => {
          console.warn('Could not sync saved job state:', err);
        });
      }
      return savedNow;
    },
    [activeUserId, savedIds]
  );

  const removeSavedResult = useCallback(
    (id: string) => {
      setSavedIds((prev) => prev.filter((item) => item !== id));
      if (!USE_MOCK) {
        removeSavedJobViaApi(id, activeUserId).catch(() => {});
      }
    },
    [activeUserId]
  );

  const isResultSaved = useCallback(
    (id: string) => savedIds.includes(id),
    [savedIds]
  );

  const getScanById = useCallback(
    (id: string) => scans.find((s) => s.id === id) || null,
    [scans]
  );

  const submitReport = useCallback(async (input: CreateScamReportInput) => {
    const created = await submitScamReport(input, 'job_seeker');
    setReports((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
    return created;
  }, []);

  const deleteReport = useCallback((id: string) => {
    const next = deleteReportFromLocal(id);
    setReports(next);
  }, []);

  const updateReportStatus = useCallback((id: string, nextStatus: ReportStatus) => {
    const next = updateScamReportStatus(id, nextStatus);
    setReports(next);
  }, []);

  const clearPrivateData = useCallback(() => {
    skipNextSavedPersistRef.current = true;
    setScans([]);
    setSavedIds([]);
    setReports([]);
    try {
      localStorage.removeItem(SAVED_IDS_KEY);
      localStorage.removeItem('jobsentinel_scans_v1');
      localStorage.removeItem('jobsentinel_scam_reports_v1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const stats = useMemo<ScanStats>(() => {
    let low = 0;
    let medium = 0;
    let high = 0;
    for (const s of scans) {
      if (s.riskLevel === 'High') high += 1;
      else if (s.riskLevel === 'Medium') medium += 1;
      else low += 1;
    }
    return { total: scans.length, low, medium, high };
  }, [scans]);

  const value = useMemo(
    () => ({
      scans,
      savedIds,
      reports,
      stats,
      recordScan,
      deleteScan,
      toggleSaveResult,
      removeSavedResult,
      isResultSaved,
      getScanById,
      submitReport,
      updateReportStatus,
      deleteReport,
      clearPrivateData,
    }),
    [
      scans,
      savedIds,
      reports,
      stats,
      recordScan,
      deleteScan,
      toggleSaveResult,
      removeSavedResult,
      isResultSaved,
      getScanById,
      submitReport,
      updateReportStatus,
      deleteReport,
      clearPrivateData,
    ]
  );

  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>;
}

export function useAnalysisContext(): AnalysisContextValue {
  const ctx = useContext(AnalysisContext);
  if (!ctx) {
    throw new Error('useAnalysisContext must be used inside AnalysisProvider');
  }
  return ctx;
}
