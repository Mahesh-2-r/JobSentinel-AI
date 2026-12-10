import { INITIAL_ANALYSES, INITIAL_SETTINGS, INITIAL_USER } from '../../data/mockData';

const KEYS = {
  ANALYSES: 'scamshield_analyses_v2',
  SAVED_IDS: 'scamshield_saved_ids_v2',
  USER: 'scamshield_user_v2',
  SETTINGS: 'scamshield_settings_v2',
  AUTH: 'scamshield_auth_v2',
};

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export const storageService = {
  loadAnalyses() {
    const existing = safeRead(KEYS.ANALYSES, null);
    if (Array.isArray(existing)) return existing;
    safeWrite(KEYS.ANALYSES, INITIAL_ANALYSES);
    return INITIAL_ANALYSES;
  },
  saveAnalyses(list) {
    safeWrite(KEYS.ANALYSES, list);
  },

  loadSavedIds() {
    const existing = safeRead(KEYS.SAVED_IDS, null);
    if (Array.isArray(existing)) return existing;
    const defaultSaved = ['scn-1042', 'scn-1041'];
    safeWrite(KEYS.SAVED_IDS, defaultSaved);
    return defaultSaved;
  },
  saveSavedIds(ids) {
    safeWrite(KEYS.SAVED_IDS, ids);
  },

  loadUser() {
    return safeRead(KEYS.USER, INITIAL_USER);
  },
  saveUser(user) {
    safeWrite(KEYS.USER, user);
  },

  loadSettings() {
    return safeRead(KEYS.SETTINGS, INITIAL_SETTINGS);
  },
  saveSettings(settings) {
    safeWrite(KEYS.SETTINGS, settings);
  },

  loadAuth() {
    return safeRead(KEYS.AUTH, { isAuthenticated: true, mode: 'demo' });
  },
  saveAuth(auth) {
    safeWrite(KEYS.AUTH, auth);
  },
};
