import { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ShieldCheck, MessageCircle } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import MeshBackground from "../components/MeshBackground";

const VerifyOtp = () => {
  const { verifyOtp, resendOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || "";

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!email) navigate("/signup", { replace: true });
  }, [email, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast.error("Enter the 6-digit code");
      return;
    }
    setLoading(true);
    try {
      await verifyOtp(email, otp);
      toast.success("Email verified!");
      navigate("/chat");
    } catch (err) {
      toast.error(err.response?.data?.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await resendOtp(email);
      toast.success("New code sent to your email");
      setCooldown(30);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not resend code");
    } finally {
      setResending(false);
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
            <ShieldCheck className="w-7 h-7 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-display font-semibold">Verify your email</h1>
          <p className="text-mist-400 text-sm mt-1 text-center">
            We sent a 6-digit code to <span className="text-mist-200">{email}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <input
            autoFocus
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            className="w-full bg-base-800 border border-base-700 rounded-2xl py-3.5 px-4 text-center text-2xl tracking-[0.5em] placeholder:text-mist-600 focus:outline-none focus:ring-2 focus:ring-violet-500/60 focus:border-violet-500"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-violet-500 to-violet-600 font-medium shadow-glow active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify"}
          </button>
        </form>

        <button
          onClick={handleResend}
          disabled={resending || cooldown > 0}
          className="w-full text-center text-sm text-violet-400 hover:text-violet-300 mt-5 disabled:opacity-50 disabled:hover:text-violet-400"
        >
          {cooldown > 0 ? `Resend code in ${cooldown}s` : resending ? "Sending..." : "Resend code"}
        </button>

        <p className="text-center text-sm text-mist-400 mt-4">
          Wrong email?{" "}
          <Link to="/signup" className="text-violet-400 font-medium hover:text-violet-300">
            Go back
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default VerifyOtp;
