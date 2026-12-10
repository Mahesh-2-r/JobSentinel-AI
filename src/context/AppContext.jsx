import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { storageService } from '../services/storage/storageService';
import { getInitials } from '../utils/formatters';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [analyses, setAnalyses] = useState(() => storageService.loadAnalyses());
  const [savedIds, setSavedIds] = useState(() => storageService.loadSavedIds());
  const [user, setUser] = useState(() => storageService.loadUser());
  const [settings, setSettings] = useState(() => storageService.loadSettings());
  const [auth, setAuth] = useState(() => storageService.loadAuth());

  useEffect(() => {
    storageService.saveAnalyses(analyses);
  }, [analyses]);

  useEffect(() => {
    storageService.saveSavedIds(savedIds);
  }, [savedIds]);

  useEffect(() => {
    storageService.saveUser(user);
  }, [user]);

  useEffect(() => {
    storageService.saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    storageService.saveAuth(auth);
  }, [auth]);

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

  const updateUserProfile = (updates) => {
    setUser((prev) => {
      const next = { ...prev, ...updates };
      if (updates.fullName) {
        next.avatarInitials = getInitials(updates.fullName);
      }
      return next;
    });
    toast.success('Profile preferences updated.');
  };

  const updateSettings = (updates) => {
    setSettings((prev) => ({ ...prev, ...updates }));
    toast.success('Settings saved.');
  };

  const signInDemo = ({ email, fullName }) => {
    setUser((prev) => ({
      ...prev,
      email: email || prev.email,
      fullName: fullName || prev.fullName,
      avatarInitials: getInitials(fullName || prev.fullName),
    }));
    setAuth({ isAuthenticated: true, mode: 'demo' });
  };

  const signOutDemo = () => {
    setAuth({ isAuthenticated: false, mode: 'signed_out' });
    toast.success('Signed out of demo session.');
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

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
