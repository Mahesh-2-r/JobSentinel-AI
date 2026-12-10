import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { storageService } from '@/services/storage/localStorage';
import {
  fetchAnalysisByIdFromBackend,
  submitScamReport,
} from '@/features/analyze/services/analysisService';
import { ENV } from '@/app/config/env';
import { apiRequest, checkBackendHealth } from '@/services/api/client';
import { getRoleHomePath, USER_ROLES } from '@/domain/opportunity';
import { INITIAL_SETTINGS, INITIAL_USER } from '@/domain/mockData';

const AppContext = createContext(null);

function computeWeeklyActivity(analyses) {
  const days = [];
  const today = new Date();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    days.push({ key, day: label, analyses: 0, flagged: 0 });
  }

  const byKey = new Map(days.map((d) => [d.key, d]));
  analyses.forEach((item) => {
    const dateKey = (item.analyzedAt || '').slice(0, 10);
    const bucket = byKey.get(dateKey);
    if (bucket) {
      bucket.analyses += 1;
      if (item.riskScore >= 31) bucket.flagged += 1;
    }
  });

  return days;
}

const GUEST_USER = {
  ...INITIAL_USER,
  id: null,
  fullName: 'Guest',
  email: '',
  roleType: null,
  avatarInitials: '?',
};

const THEME_STORAGE_KEY = 'scamshield_theme_v1';

function getSystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readInitialThemePreference() {
  try {
    if (typeof localStorage === 'undefined') return 'system';
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // Ignore storage read errors
  }
  return 'system';
}

export function AppProvider({ children }) {
  const [auth, setAuth] = useState(() => storageService.loadVerifiedSession());
  const [themePreference, setThemePreferenceState] = useState(() => readInitialThemePreference());
  const [systemTheme, setSystemTheme] = useState(() => getSystemTheme());

  const resolvedTheme = themePreference === 'system' ? systemTheme : themePreference;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e) => setSystemTheme(e.matches ? 'dark' : 'light');
    if (mq.addEventListener) {
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    mq.addListener(handler);
    return () => mq.removeListener(handler);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.classList.toggle('dark', resolvedTheme === 'dark');
      root.dataset.theme = resolvedTheme;
    }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(THEME_STORAGE_KEY, themePreference);
      }
    } catch {
      // Ignore storage write errors
    }
  }, [themePreference, resolvedTheme]);

  const setThemePreference = (nextPref) => {
    const valid = nextPref === 'light' || nextPref === 'dark' || nextPref === 'system' ? nextPref : 'system';
    setThemePreferenceState(valid);
  };

  const toggleTheme = () => {
    setThemePreferenceState(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const activeUserId = auth.isAuthenticated ? auth.userId : null;
  const verifiedRole = auth.isAuthenticated ? auth.role : null;

  const [user, setUser] = useState(() => {
    const acc = activeUserId ? storageService.findAccountById(activeUserId) : null;
    return storageService.getPublicUser(acc) || GUEST_USER;
  });

  const [workspace, setWorkspace] = useState(() => storageService.loadWorkspace(activeUserId));
  const [recruiterListings, setRecruiterListings] = useState(() =>
    verifiedRole === USER_ROLES.RECRUITER ? storageService.loadListingsForRecruiter(activeUserId) : []
  );
  const [adminRefreshTick, setAdminRefreshTick] = useState(0);
  const [backendStatus, setBackendStatus] = useState({
    checked: false,
    connected: false,
    modelStatus: ENV.USE_MOCK_ANALYSIS ? 'demo_forced' : 'checking',
    modelName: 'local-demo-engine',
    storageMode: 'localStorage',
  });

  useEffect(() => {
    if (ENV.USE_MOCK_ANALYSIS) {
      setBackendStatus({
        checked: true,
        connected: false,
        modelStatus: 'demo_forced',
        modelName: 'local-demo-engine',
        storageMode: 'localStorage',
      });
      return undefined;
    }
    let active = true;
    checkBackendHealth().then((health) => {
      if (active) setBackendStatus({ checked: true, ...health });
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync verified backend role when dedicated backend auth is explicitly enabled
  useEffect(() => {
    if (!ENV.USE_BACKEND_AUTH || !auth.isAuthenticated) return;
    let cancelled = false;
    apiRequest('/auth/me')
      .then((serverUser) => {
        if (cancelled || !serverUser?.roleType) return;
        setAuth((prev) => ({ ...prev, role: serverUser.roleType, userId: serverUser.id }));
        setUser(serverUser);
      })
      .catch(() => {
        if (!cancelled) {
          setAuth({ isAuthenticated: false, userId: null, role: null, mode: 'signed_out' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [auth.isAuthenticated]);

  useEffect(() => {
    storageService.saveSession(auth);
  }, [auth]);

  useEffect(() => {
    if (activeUserId) {
      storageService.saveWorkspace(activeUserId, workspace);
    }
  }, [activeUserId, workspace]);

  const loadRoleSessionState = (account, session) => {
    setAuth(session);
    setUser(storageService.getPublicUser(account) || GUEST_USER);
    setWorkspace(storageService.loadWorkspace(account.id));
    if (account.roleType === USER_ROLES.RECRUITER) {
      setRecruiterListings(storageService.loadListingsForRecruiter(account.id));
    } else {
      setRecruiterListings([]);
    }
    setAdminRefreshTick((n) => n + 1);
  };

  const analyses = workspace.analyses;
  const savedIds = workspace.savedIds;
  const reports = workspace.reports;
  const settings = workspace.settings || INITIAL_SETTINGS;

  // -------- Student/User Operations --------
  const addAnalysis = (newAnalysis) => {
    setWorkspace((prev) => ({
      ...prev,
      analyses: [newAnalysis, ...prev.analyses],
    }));
  };

  const deleteAnalysis = async (id) => {
    setWorkspace((prev) => ({
      ...prev,
      analyses: prev.analyses.filter((item) => item.id !== id),
      savedIds: prev.savedIds.filter((savedId) => savedId !== id),
    }));
    toast.success('Scan deleted from history.');
  };

  const toggleSaveOpportunity = (id) => {
    setWorkspace((prev) => {
      const exists = prev.savedIds.includes(id);
      if (exists) {
        toast.success('Removed from Saved Jobs.');
        return { ...prev, savedIds: prev.savedIds.filter((item) => item !== id) };
      }
      toast.success('Saved job for quick access.');
      return { ...prev, savedIds: [id, ...prev.savedIds] };
    });
  };

  const addReport = async (reportPayload) => {
    const saved = await submitScamReport({
      ...reportPayload,
      reporterUserId: activeUserId,
      reporterRole: verifiedRole || 'student',
    });
    setWorkspace((prev) => ({
      ...prev,
      reports: [saved, ...prev.reports],
    }));
    return saved;
  };

  const deleteReport = async (id) => {
    setWorkspace((prev) => ({
      ...prev,
      reports: prev.reports.filter((r) => r.id !== id),
    }));
    toast.success('Scam report entry removed.');
  };

  const getAnalysisById = useCallback(
    (id) => analyses.find((a) => a.id === id) || null,
    [analyses]
  );

  const fetchAnalysisById = useCallback(
    async (id) => {
      const existing = analyses.find((a) => a.id === id);
      if (existing) return existing;
      try {
        const remote = await fetchAnalysisByIdFromBackend(id);
        if (remote) {
          setWorkspace((prev) => ({
            ...prev,
            analyses: [remote, ...prev.analyses.filter((a) => a.id !== remote.id)],
          }));
          return remote;
        }
      } catch {
        // Return null when backend record is unavailable
      }
      return null;
    },
    [analyses]
  );

  const savedAnalyses = useMemo(
    () => analyses.filter((a) => savedIds.includes(a.id)),
    [analyses, savedIds]
  );

  const stats = useMemo(() => {
    const total = analyses.length;
    const high = analyses.filter((a) => a.riskScore >= 61).length;
    const medium = analyses.filter((a) => a.riskScore >= 31 && a.riskScore < 61).length;
    const low = analyses.filter((a) => a.riskScore < 31).length;
    return {
      total,
      high,
      medium,
      low,
      saved: savedAnalyses.length,
      reports: reports.length,
    };
  }, [analyses, savedAnalyses.length, reports.length]);

  const weeklyActivity = useMemo(() => computeWeeklyActivity(analyses), [analyses]);

  // -------- Recruiter Listing Operations --------
  const submitRecruiterListing = async (listingInput) => {
    if (verifiedRole !== USER_ROLES.RECRUITER) {
      throw new Error('Recruiter authorization required to submit job listings.');
    }
    if (ENV.USE_BACKEND_AUTH) {
      const created = await apiRequest('/recruiter/listings', {
        method: 'POST',
        body: JSON.stringify(listingInput),
      });
      setRecruiterListings((prev) => [created, ...prev]);
      return created;
    }
    const recruiterAccount = storageService.findAccountById(activeUserId);
    const created = storageService.createRecruiterListing(recruiterAccount, listingInput);
    setRecruiterListings((prev) => [created, ...prev]);
    return created;
  };

  const updateRecruiterListing = async (listingId, updates) => {
    if (verifiedRole !== USER_ROLES.RECRUITER) {
      throw new Error('Recruiter authorization required.');
    }
    if (ENV.USE_BACKEND_AUTH) {
      const updated = await apiRequest(`/recruiter/listings/${listingId}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      setRecruiterListings((prev) => prev.map((l) => (l.id === listingId ? updated : l)));
      return updated;
    }
    const updated = storageService.updateRecruiterListing(activeUserId, listingId, updates);
    setRecruiterListings((prev) => prev.map((l) => (l.id === listingId ? updated : l)));
    return updated;
  };

  const deleteRecruiterListing = async (listingId) => {
    if (verifiedRole !== USER_ROLES.RECRUITER) {
      throw new Error('Recruiter authorization required.');
    }
    if (ENV.USE_BACKEND_AUTH) {
      await apiRequest(`/recruiter/listings/${listingId}`, {
        method: 'DELETE',
      });
    } else {
      storageService.deleteRecruiterListing(activeUserId, listingId);
    }
    setRecruiterListings((prev) => prev.filter((l) => l.id !== listingId));
    toast.success('Job listing removed.');
  };

  // -------- Admin Authorized Platform Management --------
  const adminOverview = useMemo(() => {
    if (verifiedRole !== USER_ROLES.ADMIN) return null;
    return storageService.loadAdminPlatformOverview(verifiedRole);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verifiedRole, adminRefreshTick, analyses.length, reports.length]);

  const adminToggleUserStatus = async (targetUserId, nextStatus) => {
    if (verifiedRole !== USER_ROLES.ADMIN) {
      throw new Error('Administrator authorization required.');
    }
    if (ENV.USE_BACKEND_AUTH) {
      await apiRequest(`/admin/users/${targetUserId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
    } else {
      storageService.adminSetUserStatus(verifiedRole, targetUserId, nextStatus);
    }
    setAdminRefreshTick((n) => n + 1);
    toast.success(`User status updated to ${nextStatus}.`);
  };

  const adminUpdateReportStatus = async (reportOwnerId, reportId, nextStatus) => {
    if (verifiedRole !== USER_ROLES.ADMIN) {
      throw new Error('Administrator authorization required.');
    }
    if (ENV.USE_BACKEND_AUTH) {
      await apiRequest(`/admin/reports/${reportId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
    } else {
      storageService.adminUpdateReportStatus(verifiedRole, reportOwnerId, reportId, nextStatus);
    }
    setAdminRefreshTick((n) => n + 1);
    toast.success(`Report marked ${nextStatus}.`);
  };

  const adminModerateListing = async (listingId, nextStatus, moderationNote) => {
    if (verifiedRole !== USER_ROLES.ADMIN) {
      throw new Error('Administrator authorization required.');
    }
    if (ENV.USE_BACKEND_AUTH) {
      await apiRequest(`/admin/listings/${listingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, moderationNote }),
      });
    } else {
      storageService.adminModerateListing(verifiedRole, listingId, nextStatus, moderationNote);
    }
    setAdminRefreshTick((n) => n + 1);
    toast.success(`Listing status set to ${nextStatus}.`);
  };

  // -------- Account & Authentication --------
  const updateUserProfile = async (updates) => {
    if (!activeUserId) throw new Error('You must be signed in to update profile details.');
    if (ENV.USE_BACKEND_AUTH) {
      await apiRequest('/users/me', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
    }
    const updatedAcc = storageService.updateAccountProfile(activeUserId, updates);
    if (updatedAcc) {
      setUser(storageService.getPublicUser(updatedAcc));
    }
    toast.success('Profile updated.');
  };

  const changePassword = async (currentPassword, newPassword) => {
    if (!activeUserId) throw new Error('You must be signed in to change password.');
    if (ENV.USE_BACKEND_AUTH) {
      await apiRequest('/users/me/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
    }
    storageService.changeAccountPassword(activeUserId, currentPassword, newPassword);
    toast.success('Password updated successfully.');
  };

  const updateSettings = (updates) => {
    setWorkspace((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
    toast.success('Preferences saved.');
  };

  const signInAccount = async ({ email, password, expectedPortalRole }) => {
    if (ENV.USE_BACKEND_AUTH) {
      const response = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (!response?.user?.roleType) {
        throw new Error('Backend did not return a verified role.');
      }
      if (expectedPortalRole && response.user.roleType !== expectedPortalRole) {
        throw new Error('Account role does not match the selected login portal.');
      }
      const session = {
        isAuthenticated: true,
        userId: response.user.id,
        role: response.user.roleType,
        mode: 'api-auth',
      };
      loadRoleSessionState(response.user, session);
      return response.user;
    }

    const { account, session } = storageService.authenticateAccount({
      email,
      password,
      expectedPortalRole,
    });
    loadRoleSessionState(account, session);
    return account;
  };

  const registerAccount = async ({ roleType, fullName, companyName, email, password }) => {
    if (roleType === USER_ROLES.ADMIN) {
      throw new Error('Administrator accounts cannot be created through public registration.');
    }
    if (ENV.USE_BACKEND_AUTH) {
      const response = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ roleType, fullName, companyName, email, password }),
      });
      if (!response?.user?.roleType) {
        throw new Error('Registration did not return a verified user role.');
      }
      const session = {
        isAuthenticated: true,
        userId: response.user.id,
        role: response.user.roleType,
        mode: 'api-auth',
      };
      loadRoleSessionState(response.user, session);
      return response.user;
    }

    const { account, session, workspace: freshWorkspace } = storageService.registerAccount({
      roleType,
      fullName,
      companyName,
      email,
      password,
    });
    setAuth(session);
    setUser(storageService.getPublicUser(account));
    setWorkspace(freshWorkspace);
    if (account.roleType === USER_ROLES.RECRUITER) {
      setRecruiterListings([]);
    }
    return account;
  };

  const signOutDemo = () => {
    setAuth({ isAuthenticated: false, userId: null, role: null, mode: 'signed_out' });
    setUser(GUEST_USER);
    setWorkspace({ analyses: [], savedIds: [], reports: [], settings: INITIAL_SETTINGS });
    setRecruiterListings([]);
    toast.success('Signed out securely.');
  };

  const roleHomePath = getRoleHomePath(verifiedRole);

  const value = useMemo(
    () => ({
      analyses,
      savedIds,
      savedAnalyses,
      reports,
      stats,
      weeklyActivity,
      recruiterListings,
      adminOverview,
      user,
      settings,
      auth,
      verifiedRole,
      roleHomePath,
      backendStatus,
      addAnalysis,
      deleteAnalysis,
      toggleSaveOpportunity,
      addReport,
      deleteReport,
      getAnalysisById,
      fetchAnalysisById,
      submitRecruiterListing,
      updateRecruiterListing,
      deleteRecruiterListing,
      adminToggleUserStatus,
      adminUpdateReportStatus,
      adminModerateListing,
      updateUserProfile,
      changePassword,
      updateSettings,
      signInAccount,
      registerAccount,
      signOutDemo,
      themePreference,
      resolvedTheme,
      setThemePreference,
      toggleTheme,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      analyses,
      savedIds,
      savedAnalyses,
      reports,
      stats,
      weeklyActivity,
      recruiterListings,
      adminOverview,
      user,
      settings,
      auth,
      verifiedRole,
      roleHomePath,
      backendStatus,
      getAnalysisById,
      fetchAnalysisById,
      themePreference,
      resolvedTheme,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
