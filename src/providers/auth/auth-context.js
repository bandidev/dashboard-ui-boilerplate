import { createContext } from 'react';

export const AuthContext = createContext({
  loading: false,
  auth: undefined,
  user: undefined,
  isAuthenticated: false,
  saveAuth: () => {},
  setUser: () => {},
  login: async () => {},
  register: async () => {},
  requestPasswordReset: async () => {},
  resetPassword: async () => {},
  logout: () => {},
  verify: async () => {},
});
