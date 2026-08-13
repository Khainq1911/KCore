'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiService } from '../lib/api';

interface AuthContextType {
  token: string | null;
  permissions: string[];
  login: (token: string) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for token on mount
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      setToken(storedToken);
      fetchPermissions(storedToken);
    } else {
      setIsLoading(false);
    }
  }, []);

  const fetchPermissions = async (authToken: string) => {
    try {
      const json = await apiService.getPermissions(authToken);
      const perms = json.data?.permissions?.map((p: any) => p.code) || [];
      setPermissions(perms);
    } catch (error) {
      console.error('Failed to fetch user permissions', error);
      localStorage.removeItem('token');
      setToken(null);
    } finally {
      setIsLoading(false);
    }
  };

  const login = (newToken: string) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setIsLoading(true);
    fetchPermissions(newToken);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setPermissions([]);
  };

  return (
    <AuthContext.Provider value={{ token, permissions, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
