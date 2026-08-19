'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '../../lib/api';

interface AuthContextType {
  token: string | null;
  permissions: string[];
  user?: any;
  login: (token: string) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      setToken(storedToken);
    }
    setIsInitialized(true);
  }, []);

  const { data: permissionsData, isLoading: isQueryLoading, isError, error } = useQuery({
    queryKey: ['permissions', token],
    queryFn: () => apiService.getPermissions(token!),
    enabled: !!token && isInitialized,
    retry: false,
  });

  useEffect(() => {
    if (isError) {
      console.error('Failed to fetch user permissions', error);
      localStorage.removeItem('token');
      setToken(null);
    }
  }, [isError, error]);

  const permissions = permissionsData?.data?.permissions?.map((p: any) => p.code) || [];
  const user = permissionsData?.data?.user_info || permissionsData?.data?.user || null;

  const login = (newToken: string) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  const isLoading = !isInitialized || (!!token && isQueryLoading);

  return (
    <AuthContext.Provider value={{ token, permissions, user, login, logout, isLoading }}>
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
