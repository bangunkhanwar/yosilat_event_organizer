import { createContext, useContext, useState, useCallback } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('yosilat_token'));
  const [role, setRole] = useState(() => localStorage.getItem('yosilat_role'));
  const [profile, setProfile] = useState(null);

  const login = useCallback((newToken, newRole, newProfile) => {
    localStorage.setItem('yosilat_token', newToken);
    localStorage.setItem('yosilat_role', newRole);
    setToken(newToken);
    setRole(newRole);
    setProfile(newProfile);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('yosilat_token');
    localStorage.removeItem('yosilat_role');
    setToken(null);
    setRole(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, role, profile, login, logout, isLoggedIn: !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  return ctx;
}