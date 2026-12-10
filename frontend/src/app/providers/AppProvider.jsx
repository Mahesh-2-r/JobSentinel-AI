import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { storageService } from '@/services/storage/localStorage';
import { AuthProvider, useAuth } from './AuthContext';
import { PreferencesProvider, usePreferences } from './PreferencesContext';

const AppContext = createContext(null);

function WorkspaceStateProvider({ children }) {
  const { auth, markSignedIn, signOutDemo } = useAuth();
  const { user, settings, updateUserProfile, updateSettings } = usePreferences();

  const [analyses, setAnalyses] = useState(() => storageService.loadAnalyses());
  const [savedIds, setSavedIds] = useState(() => storageService.loadSavedIds());

  useEffect(() => {
    storageService.saveAnalyses(analyses);
  }, [analyses]);

  useEffect(() => {
    storageService.saveSavedIds(savedIds);
  }, [savedIds]);

  const addAnalysis = (newAnalysis) => {
    setAnalyses((prev) => [newAnalysis, ...prev]);
  };

  const deleteAnalysis = (id) => {
    setAnalyses((prev) => prev.filter((item) => item.id !== id));
    setSavedIds((prev) => prev.filter((savedId) => savedId !== id));
    toast.success('Analysis removed from history.');
  };

  const toggleSaveOpportunity = (id) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        toast.success('Removed from saved opportunities.');
        return prev.filter((item) => item !== id);
      }
      toast.success('Opportunity saved for quick access.');
      return [id, ...prev];
    });
  };

  const getAnalysisById = (id) => analyses.find((a) => a.id === id) || null;

  const savedAnalyses = useMemo(
    () => analyses.filter((a) => savedIds.includes(a.id)),
    [analyses, savedIds]
  );

  const stats = useMemo(() => {
    const total = analyses.length;
    const high = analyses.filter((a) => a.riskScore >= 61).length;
    const medium = analyses.filter((a) => a.riskScore >= 31 && a.riskScore < 61).length;
    const low = analyses.filter((a) => a.riskScore < 31).length;
    return { total, high, medium, low };
  }, [analyses]);

  const signInDemo = ({ email, fullName }) => {
    updateUserProfile(
      {
        email: email || user.email,
        fullName: fullName || user.fullName,
      },
      { silent: true }
    );
    markSignedIn();
  };

  const value = {
    analyses,
    savedIds,
    savedAnalyses,
    stats,
    user,
    settings,
    auth,
    addAnalysis,
    deleteAnalysis,
    toggleSaveOpportunity,
    getAnalysisById,
    updateUserProfile,
    updateSettings,
    signInDemo,
    signOutDemo,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function AppProvider({ children }) {
  return (
    <AuthProvider>
      <PreferencesProvider>
        <WorkspaceStateProvider>{children}</WorkspaceStateProvider>
      </PreferencesProvider>
    </AuthProvider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
