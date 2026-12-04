import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  getActivityLogs,
  getAllUsers,
  getCurrentSession,
  loginUser,
  logoutUser,
  requestDemoPasswordReset,
  signupUser,
  toggleUserStatus,
  updateUserRole,
} from '../services/authService.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(() => getCurrentSession());
  const [users, setUsers] = useState(() => getAllUsers());
  const [activityLogs, setActivityLogs] = useState(() => getActivityLogs());

  const refreshAdminData = useCallback(() => {
    setUsers(getAllUsers());
    setActivityLogs(getActivityLogs());
  }, []);

  const login = useCallback((email, password) => {
    const res = loginUser(email, password);
    if (res.ok) {
      setSession(res.session);
    }
    setActivityLogs(getActivityLogs());
    return res;
  }, []);

  const signup = useCallback((payload) => {
    const res = signupUser(payload);
    if (res.ok) {
      setSession(res.session);
      setUsers(getAllUsers());
    }
    setActivityLogs(getActivityLogs());
    return res;
  }, []);

  const logout = useCallback(() => {
    logoutUser();
    setSession(null);
    setActivityLogs(getActivityLogs());
  }, []);

  const resetPassword = useCallback((email) => {
    const res = requestDemoPasswordReset(email);
    setActivityLogs(getActivityLogs());
    return res;
  }, []);

  const changeUserRole = useCallback(
    (userId, newRole) => {
      const res = updateUserRole(userId, newRole, session?.user);
      if (res.ok) {
        setUsers(res.users);
      }
      setActivityLogs(getActivityLogs());
      return res;
    },
    [session],
  );

  const toggleUserActive = useCallback(
    (userId) => {
      const res = toggleUserStatus(userId, session?.user);
      if (res.ok) {
        setUsers(res.users);
      }
      setActivityLogs(getActivityLogs());
      return res;
    },
    [session],
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        isAuthenticated: Boolean(session?.user),
        users,
        activityLogs,
        login,
        signup,
        logout,
        resetPassword,
        changeUserRole,
        toggleUserActive,
        refreshAdminData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
