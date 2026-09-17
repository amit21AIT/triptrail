import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, UserSession, AuthCredentials, SignUpData, UserProfileUpdates } from '../types/auth';
import {
  getCurrentUser,
  getActiveSession,
  authenticateUser,
  registerUser,
  sendRegistrationOtp,
  verifyRegistrationOtp,
  establishServerSession,
  getOrCreateDemoAccount,
  signOutUser,
  updateUserProfile
} from '../services/auth';
import { api } from '../services/apiClient';

interface AuthContextType {
  currentUser: User | null;
  session: UserSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (credentials: AuthCredentials) => Promise<User>;
  signUp: (data: SignUpData) => Promise<User>;
  sendOtp: (email: string, name?: string) => Promise<{ success: boolean; message: string }>;
  verifyOtp: (email: string, otp: string) => Promise<boolean>;
  signInWithGoogle: (accessToken: string, homeCountry: string) => Promise<User>;
  signInWithDemo: () => Promise<User>;
  signOut: () => void;
  updateProfile: (updates: UserProfileUpdates) => User;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => getCurrentUser());
  const [session, setSession] = useState<UserSession | null>(() => getActiveSession());
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize session on mount
  useEffect(() => {
    try {
      const activeUser = getCurrentUser();
      const activeSession = getActiveSession();
      setCurrentUser(activeUser);
      setSession(activeSession);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signIn = useCallback(async (credentials: AuthCredentials): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await authenticateUser(credentials);
      setCurrentUser(res.user);
      setSession(res.session);
      return res.user;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signUp = useCallback(async (data: SignUpData): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await registerUser(data);
      setCurrentUser(res.user);
      setSession(res.session);
      return res.user;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const sendOtp = useCallback(async (email: string, name?: string) => {
    return sendRegistrationOtp(email, name);
  }, []);

  const verifyOtp = useCallback(async (email: string, otp: string) => {
    return verifyRegistrationOtp(email, otp);
  }, []);

  const signInWithGoogle = useCallback(async (accessToken: string, homeCountry: string): Promise<User> => {
    setIsLoading(true);
    try {
      const response = await api.googleLogin({ accessToken, homeCountry });
      if (!response.success || !response.data?.user || !response.data?.token) {
        throw new Error(response.error || 'Google sign-in could not be verified.');
      }
      const res = establishServerSession(response.data.user, response.data.token);
      setCurrentUser(res.user);
      setSession(res.session);
      return res.user;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signInWithDemo = useCallback(async (): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await getOrCreateDemoAccount();
      setCurrentUser(res.user);
      setSession(res.session);
      return res.user;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signOut = useCallback(() => {
    signOutUser();
    setCurrentUser(null);
    setSession(null);
  }, []);

  const updateProfile = useCallback((updates: UserProfileUpdates): User => {
    if (!currentUser) throw new Error('No user logged in');
    const updated = updateUserProfile(currentUser.id, updates);
    setCurrentUser(updated);
    return updated;
  }, [currentUser]);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        session,
        isAuthenticated: !!currentUser,
        isLoading,
        signIn,
        signUp,
        sendOtp,
        verifyOtp,
        signInWithGoogle,
        signInWithDemo,
        signOut,
        updateProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
