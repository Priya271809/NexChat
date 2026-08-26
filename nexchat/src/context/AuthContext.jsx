import { createContext, useContext, useEffect, useState, useCallback } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("nexchat_token");
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get("/auth/me")
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem("nexchat_token"))
      .finally(() => setLoading(false));
  }, []);

  // Throws with err.response.data.needsVerification === true when the account
  // still needs OTP verification -- the caller should route to /verify-otp.
  const login = useCallback(async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    localStorage.setItem("nexchat_token", res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  // Does NOT log the user in -- returns { needsVerification, email } so the
  // caller can navigate to the OTP screen.
  const signup = useCallback(async (name, username, email, phone, password) => {
    const res = await api.post("/auth/signup", { name, username, email, phone, password });
    return res.data;
  }, []);

  const verifyOtp = useCallback(async (email, otp) => {
    const res = await api.post("/auth/verify-otp", { email, otp });
    localStorage.setItem("nexchat_token", res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const resendOtp = useCallback(async (email) => {
    const res = await api.post("/auth/resend-otp", { email });
    return res.data;
  }, []);

  const googleLogin = useCallback(async (credential) => {
    const res = await api.post("/auth/google", { credential });
    localStorage.setItem("nexchat_token", res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const res = await api.put("/auth/change-password", { currentPassword, newPassword });
    return res.data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("nexchat_token");
    setUser(null);
  }, []);

  const updateUser = useCallback((patch) => {
    setUser((prev) => ({ ...prev, ...patch }));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        signup,
        verifyOtp,
        resendOtp,
        googleLogin,
        changePassword,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
