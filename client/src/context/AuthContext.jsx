import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api, { tokenStore } from "../lib/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  useEffect(() => {
    if (!tokenStore.get()) return;
    api
      .get("/auth/me")
      .then(({ data }) => setUser(data.user))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  const finish = (data) => {
    tokenStore.set(data.token);
    setUser(data.user);
    return data.user;
  };

  const login = useCallback(async (email, password) => finish((await api.post("/auth/login", { email, password })).data), []);
  const register = useCallback(async (form) => finish((await api.post("/auth/register", form)).data), []);
  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);
  const updateProfile = useCallback(async (changes) => {
    const { data } = await api.patch("/auth/me", changes);
    setUser(data.user);
    return data.user;
  }, []);
  const toggleFavorite = useCallback(async (hairstyleId) => {
    const { data } = await api.post(`/auth/me/favorites/${hairstyleId}`);
    setUser(data.user);
    return data.favorited;
  }, []);

  const value = useMemo(
    () => ({ user, setUser, loading, isAdmin: user?.role === "admin", login, register, logout, updateProfile, toggleFavorite }),
    [user, loading, login, register, logout, updateProfile, toggleFavorite]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
