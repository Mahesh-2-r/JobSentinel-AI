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
  syncUserScanHistoryFromBackend,
} from '@/services/history.service';
import {
  createDraftViaApi,
  deleteDraftViaApi,
  fetchDraftsViaApi,
  fetchSavedJobsViaApi,
  removeSavedJobViaApi,
  saveJobViaApi,
  updateDraftViaApi,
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
import type { JobDraftPayload, JobDraftRecord } from '@/types/job.types';
import type { ReportStatus, ScamReport } from '@/types/report.types';

const SAVED_IDS_KEY_PREFIX = 'jobsentinel_saved_ids_v1';

function getScopedSavedIdsKey(scope: string): string {
  return `${SAVED_IDS_KEY_PREFIX}_${scope}`;
}

function readSavedIds(scope: string): string[] {
  try {
    const raw = localStorage.getItem(getScopedSavedIdsKey(scope));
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
  drafts: JobDraftRecord[];
  savedIds: string[];
  reports: ScamReport[];
  stats: ScanStats;
  isAuthenticatedWorkspace: boolean;
  recordScan: (result: AnalysisResult) => void;
  deleteScan: (id: string) => void;
  toggleSaveResult: (id: string) => boolean;
  removeSavedResult: (id: string) => void;
  isResultSaved: (id: string) => boolean;
  getScanById: (id: string) => AnalysisResult | null;
  refreshDrafts: () => Promise<JobDraftRecord[]>;
  saveDraft: (
    draftId: string | null,
    payload: JobDraftPayload
  ) => Promise<JobDraftRecord | null>;
  removeDraft: (draftId: string) => Promise<void>;
  submitReport: (input: CreateScamReportInput) => Promise<ScamReport>;
  updateReportStatus: (id: string, nextStatus: ReportStatus) => void;
  deleteReport: (id: string) => void;
  clearPrivateData: () => void;
}

const AnalysisContext = createContext<AnalysisContextValue | null>(null);

export function AnalysisProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const authUserId =
    session.isAuthenticated && session.userId ? session.userId : null;
  const storageScope = authUserId || 'guest';

  const [scans, setScans] = useState<AnalysisResult[]>(() =>
    loadInitialHistoryScans(storageScope)
  );
  const [drafts, setDrafts] = useState<JobDraftRecord[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    authUserId ? readSavedIds(storageScope) : []
  );
  const [reports, setReports] = useState<ScamReport[]>(() =>
    authUserId ? loadLocalReports() : []
  );
  const skipNextSavedPersistRef = useRef(false);

  useEffect(() => {
    const initialForScope = loadInitialHistoryScans(storageScope);
    skipNextSavedPersistRef.current = true;
    setScans(initialForScope);

    if (!authUserId) {
      setDrafts([]);
      setSavedIds([]);
      setReports([]);
      return;
    }

    setSavedIds(readSavedIds(authUserId));
    setReports(loadLocalReports());

    if (USE_MOCK) {
      return;
    }

    let active = true;
    syncUserScanHistoryFromBackend(initialForScope, authUserId)
      .then((merged) => {
        if (active) {
          setScans(merged);
        }
      })
      .catch((err) => {
        console.warn('User scan history sync unavailable:', err);
      });

    fetchDraftsViaApi()
      .then((res) => {
        if (active) {
          setDrafts(res.drafts || []);
        }
      })
      .catch((err) => {
        console.warn('Drafts sync unavailable:', err);
      });

    fetchSavedJobsViaApi(authUserId)
      .then((res) => {
        if (!active) return;
        setSavedIds((prev) => Array.from(new Set([...(res.saved_ids || []), ...prev])));
      })
      .catch((err) => {
        console.warn('Saved jobs sync unavailable:', err);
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
  }, [authUserId, storageScope]);

  useEffect(() => {
    if (skipNextSavedPersistRef.current) {
      skipNextSavedPersistRef.current = false;
      return;
    }
    if (!authUserId) return;
    try {
      localStorage.setItem(
        getScopedSavedIdsKey(authUserId),
        JSON.stringify(savedIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [authUserId, savedIds]);

  const recordScan = useCallback(
    (result: AnalysisResult) => {
      cacheScanResult(result, storageScope);
      setScans((prev) => [
        result,
        ...prev.filter((item) => item.id !== result.id),
      ]);
    },
    [storageScope]
  );

  const deleteScan = useCallback(
    (id: string) => {
      setScans((prev) => removeScanFromStorage(id, prev, storageScope));
      setSavedIds((prev) => prev.filter((savedId) => savedId !== id));
      if (!USE_MOCK && authUserId) {
        removeSavedJobViaApi(id, authUserId).catch(() => {});
      }
    },
    [authUserId, storageScope]
  );

  const toggleSaveResult = useCallback(
    (id: string): boolean => {
      const currentlySaved = savedIds.includes(id);
      const savedNow = !currentlySaved;
      setSavedIds((prev) =>
        currentlySaved
          ? prev.filter((item) => item !== id)
          : [id, ...prev.filter((x) => x !== id)]
      );
      if (!USE_MOCK && authUserId) {
        const op = savedNow
          ? saveJobViaApi(id, authUserId)
          : removeSavedJobViaApi(id, authUserId);
        op.catch((err) => {
          console.warn('Could not sync saved job state:', err);
        });
      }
      return savedNow;
    },
    [authUserId, savedIds]
  );

  const removeSavedResult = useCallback(
    (id: string) => {
      setSavedIds((prev) => prev.filter((item) => item !== id));
      if (!USE_MOCK && authUserId) {
        removeSavedJobViaApi(id, authUserId).catch(() => {});
      }
    },
    [authUserId]
  );

  const isResultSaved = useCallback(
    (id: string) => savedIds.includes(id),
    [savedIds]
  );

  const getScanById = useCallback(
    (id: string) => scans.find((s) => s.id === id) || null,
    [scans]
  );

  const refreshDrafts = useCallback(async (): Promise<JobDraftRecord[]> => {
    if (!authUserId || USE_MOCK) {
      setDrafts([]);
      return [];
    }
    const res = await fetchDraftsViaApi();
    const list = res.drafts || [];
    setDrafts(list);
    return list;
  }, [authUserId]);

  const saveDraft = useCallback(
    async (
      draftId: string | null,
      payload: JobDraftPayload
    ): Promise<JobDraftRecord | null> => {
      if (!authUserId || USE_MOCK) {
        return null;
      }
      const saved = draftId
        ? await updateDraftViaApi(draftId, payload)
        : await createDraftViaApi(payload);
      setDrafts((prev) => [
        saved,
        ...prev.filter((d) => d.draft_id !== saved.draft_id),
      ]);
      return saved;
    },
    [authUserId]
  );

  const removeDraft = useCallback(
    async (draftId: string): Promise<void> => {
      setDrafts((prev) => prev.filter((d) => d.draft_id !== draftId));
      if (!authUserId || USE_MOCK) return;
      await deleteDraftViaApi(draftId);
    },
    [authUserId]
  );

  const submitReport = useCallback(async (input: CreateScamReportInput) => {
    const created = await submitScamReport(input, 'job_seeker');
    setReports((prev) => [
      created,
      ...prev.filter((item) => item.id !== created.id),
    ]);
    return created;
  }, []);

  const deleteReport = useCallback((id: string) => {
    const next = deleteReportFromLocal(id);
    setReports(next);
  }, []);

  const updateReportStatus = useCallback(
    (id: string, nextStatus: ReportStatus) => {
      const next = updateScamReportStatus(id, nextStatus);
      setReports(next);
    },
    []
  );

  const clearPrivateData = useCallback(() => {
    skipNextSavedPersistRef.current = true;
    setScans([]);
    setDrafts([]);
    setSavedIds([]);
    setReports([]);
    try {
      if (authUserId) {
        localStorage.removeItem(getScopedSavedIdsKey(authUserId));
        localStorage.removeItem(`jobsentinel_scans_v1_${authUserId}`);
      }
      localStorage.removeItem('jobsentinel_saved_ids_v1');
      localStorage.removeItem('jobsentinel_scans_v1');
      localStorage.removeItem('jobsentinel_scam_reports_v1');
    } catch {
      // Ignore storage errors
    }
  }, [authUserId]);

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
      drafts,
      savedIds,
      reports,
      stats,
      isAuthenticatedWorkspace: Boolean(authUserId),
      recordScan,
      deleteScan,
      toggleSaveResult,
      removeSavedResult,
      isResultSaved,
      getScanById,
      refreshDrafts,
      saveDraft,
      removeDraft,
      submitReport,
      updateReportStatus,
      deleteReport,
      clearPrivateData,
    }),
    [
      scans,
      drafts,
      savedIds,
      reports,
      stats,
      authUserId,
      recordScan,
      deleteScan,
      toggleSaveResult,
      removeSavedResult,
      isResultSaved,
      getScanById,
      refreshDrafts,
      saveDraft,
      removeDraft,
      submitReport,
      updateReportStatus,
      deleteReport,
      clearPrivateData,
    ]
  );

  return (
    <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>
  );
}

export function useAnalysisContext(): AnalysisContextValue {
  const ctx = useContext(AnalysisContext);
  if (!ctx) {
    throw new Error('useAnalysisContext must be used inside AnalysisProvider');
  }
  return ctx;
}
