import React, { createContext, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { storageService } from '@/services/storage/localStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => storageService.loadAuth());

  useEffect(() => {
    storageService.saveAuth(auth);
  }, [auth]);

  const markSignedIn = () => {
    setAuth({ isAuthenticated: true, mode: 'demo' });
  };

  const signOutDemo = () => {
    setAuth({ isAuthenticated: false, mode: 'signed_out' });
    toast.success('Signed out of demo session.');
  };

  return (
    <AuthContext.Provider value={{ auth, markSignedIn, signOutDemo }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
