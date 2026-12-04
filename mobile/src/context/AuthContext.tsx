import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { api, setApiToken } from '../services/api';
import type { Medico, Paciente } from '../types';

const TOKEN_STORAGE_KEY = 'cicatrizebem_auth_token';

async function saveToken(token: string) {
  if (Platform.OS === 'web') {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token);
  }
}

async function loadToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  }
  return SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
}

async function deleteToken() {
  if (Platform.OS === 'web') {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } else {
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
  }
}

interface AuthContextData {
  loading: boolean;
  token: string | null;
  role: 'paciente' | 'medico' | null;
  user: Paciente | Medico | null;
  login: (cpf: string, senha: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: Paciente | Medico) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<'paciente' | 'medico' | null>(null);
  const [user, setUser] = useState<Paciente | Medico | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const stored = await loadToken();
        if (stored) {
          setApiToken(stored);
          const res = await api.me();
          setToken(stored);
          setRole(res.tipo);
          setUser(res.usuario);
        }
      } catch {
        setApiToken(null);
        await deleteToken();
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (cpf: string, senha: string) => {
    const res = await api.login(cpf, senha);
    setApiToken(res.token);
    await saveToken(res.token);
    setToken(res.token);
    setRole(res.tipo);
    setUser(res.usuario);
  };

  const logout = async () => {
    setApiToken(null);
    await deleteToken();
    setToken(null);
    setRole(null);
    setUser(null);
  };

  const updateUser = (updated: Paciente | Medico) => {
    setUser(updated);
  };

  const refreshUser = async () => {
    const res = await api.me();
    setRole(res.tipo);
    setUser(res.usuario);
  };

  return (
    <AuthContext.Provider
      value={{ loading, token, role, user, login, logout, updateUser, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  return useContext(AuthContext);
}
