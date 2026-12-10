import React, { createContext, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { storageService } from '@/services/storage/localStorage';
import { getInitials } from '@/lib/formatters';

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const [user, setUser] = useState(() => storageService.loadUser());
  const [settings, setSettings] = useState(() => storageService.loadSettings());

  useEffect(() => {
    storageService.saveUser(user);
  }, [user]);

  useEffect(() => {
    storageService.saveSettings(settings);
  }, [settings]);

  const updateUserProfile = (updates, { silent = false } = {}) => {
    setUser((prev) => {
      const next = { ...prev, ...updates };
      if (updates.fullName) {
        next.avatarInitials = getInitials(updates.fullName);
      }
      return next;
    });
    if (!silent) {
      toast.success('Profile preferences updated.');
    }
  };

  const updateSettings = (updates) => {
    setSettings((prev) => ({ ...prev, ...updates }));
    toast.success('Settings saved.');
  };

  return (
    <PreferencesContext.Provider
      value={{ user, settings, updateUserProfile, updateSettings }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider');
  return ctx;
}
