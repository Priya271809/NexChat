import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, MessageCircle } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import GoogleAuthButton from "../components/GoogleAuthButton";
import MeshBackground from "../components/MeshBackground";

const Login = () => {
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success("Welcome back!");
      navigate("/chat");
    } catch (err) {
      const data = err.response?.data;
      if (data?.needsVerification) {
        toast(data.message || "Please verify your email first");
        navigate("/verify-otp", { state: { email: data.email || form.email } });
      } else {
        toast.error(data?.message || "Login failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async (credential) => {
    try {
      await googleLogin(credential);
      toast.success("Welcome back!");
      navigate("/chat");
    } catch (err) {
      toast.error(err.response?.data?.message || "Google sign-in failed");
    }
  };

  return (
    <div className="min-h-screen w-full relative flex items-center justify-center bg-base-950 text-mist-100 px-6 py-10 overflow-hidden">
      <MeshBackground />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative z-10 w-full max-w-sm glass-panel border border-white/10 rounded-3xl p-7 shadow-2xl"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-coral-500 flex items-center justify-center mb-4 shadow-glow">
            <MessageCircle className="w-7 h-7 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-display font-semibold">Welcome back</h1>
          <p className="text-mist-400 text-sm mt-1">Log in to keep the conversation going</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="relative">
            <Mail className="w-4.5 h-4.5 absolute left-4 top-1/2 -translate-y-1/2 text-mist-500" />
            <input
              type="email"
              required
              placeholder="Email address"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full bg-base-800 border border-base-700 rounded-2xl py-3.5 pl-11 pr-4 text-sm placeholder:text-mist-500 focus:outline-none focus:ring-2 focus:ring-violet-500/60 focus:border-violet-500"
            />
          </div>
          <div className="relative">
            <Lock className="w-4.5 h-4.5 absolute left-4 top-1/2 -translate-y-1/2 text-mist-500" />
            <input
              type={showPassword ? "text" : "password"}
              required
              placeholder="Password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full bg-base-800 border border-base-700 rounded-2xl py-3.5 pl-11 pr-11 text-sm placeholder:text-mist-500 focus:outline-none focus:ring-2 focus:ring-violet-500/60 focus:border-violet-500"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-mist-500 hover:text-mist-300"
            >
              {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-violet-500 to-violet-600 font-medium shadow-glow active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>

        <div className="flex items-center gap-3 my-5">
          <div className="h-px flex-1 bg-base-700" />
          <span className="text-xs text-mist-500">or</span>
          <div className="h-px flex-1 bg-base-700" />
        </div>

        <GoogleAuthButton onCredential={handleGoogle} />

        <p className="text-center text-sm text-mist-400 mt-6">
          New here?{" "}
          <Link to="/signup" className="text-violet-400 font-medium hover:text-violet-300">
            Create an account
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Login;
