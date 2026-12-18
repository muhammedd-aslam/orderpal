import { createContext, useContext, useEffect, useState } from 'react';
import { api, setToken, getToken } from './api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [seller, setSeller] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api('/me')
      .then(setSeller)
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  const finish = (d) => {
    setToken(d.token);
    setSeller(d.seller);
  };
  const login = async (email, password) =>
    finish(await api('/auth/login', { method: 'POST', body: { email, password } }));
  const register = async (name, email, password) =>
    finish(await api('/auth/register', { method: 'POST', body: { name, email, password } }));
  const logout = () => {
    setToken(null);
    setSeller(null);
  };

  return (
    <AuthContext.Provider value={{ seller, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}