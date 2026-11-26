"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, clearStoredTokens, getStoredTokens, setStoredTokens } from "@/services/api";
import type { UserPrivate } from "@/types";

interface AuthContextValue {
  user: UserPrivate | null;
  loading: boolean;
  unreadNotifications: number;
  refreshUnreadCount: () => Promise<void>;
  refreshUser: () => Promise<UserPrivate | null>;
  login: (emailOrUsername: string, password: string) => Promise<UserPrivate>;
  register: (payload: {
    username: string;
    full_name: string;
    email: string;
    password: string;
    profile_image?: string;
  }) => Promise<UserPrivate>;
  logout: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<UserPrivate | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserPrivate | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const res = await api.listNotifications(1);
      setUnreadNotifications(res.unread_count);
    } catch {
      // ignore if unauthenticated
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<UserPrivate | null> => {
    const { access, refresh } = getStoredTokens();
    if (!access && !refresh) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const me = await api.getMe();
      setUser(me);
      await refreshUnreadCount();
      return me;
    } catch {
      clearStoredTokens();
      setUser(null);
      setUnreadNotifications(0);
      return null;
    } finally {
      setLoading(false);
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (emailOrUsername: string, password: string): Promise<UserPrivate> => {
    const res = await api.login({ email_or_username: emailOrUsername, password });
    setStoredTokens(res.access_token, res.refresh_token);
    setUser(res.user);
    await refreshUnreadCount();
    return res.user;
  };

  const register = async (payload: {
    username: string;
    full_name: string;
    email: string;
    password: string;
    profile_image?: string;
  }): Promise<UserPrivate> => {
    const res = await api.register(payload);
    setStoredTokens(res.access_token, res.refresh_token);
    setUser(res.user);
    setUnreadNotifications(0);
    return res.user;
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    clearStoredTokens();
    setUser(null);
    setUnreadNotifications(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadNotifications,
        refreshUnreadCount,
        refreshUser,
        login,
        register,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
