import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import MeshBackground from "../components/MeshBackground";

const Splash = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => {
      if (user) navigate("/chat");
      else if (!localStorage.getItem("nexchat_onboarded")) navigate("/onboarding");
      else navigate("/login");
    }, 1200);
    return () => clearTimeout(timer);
  }, [loading, user, navigate]);

  return (
    <div className="h-screen w-full relative flex flex-col items-center justify-center bg-base-950 text-mist-100 overflow-hidden">
      <MeshBackground />
      <motion.div
        initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 14 }}
        className="relative z-10 w-20 h-20 rounded-3xl bg-gradient-to-br from-violet-500 to-coral-500 flex items-center justify-center shadow-glow"
      >
        <MessageCircle className="w-10 h-10 text-white" strokeWidth={2.5} />
      </motion.div>
      <motion.h1
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="relative z-10 mt-6 text-3xl font-display font-semibold tracking-tight"
      >
        Nex<span className="text-violet-400">Chat</span>
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.45 }}
        className="relative z-10 mt-2 text-sm text-mist-400"
      >
        conversations, without the wait
      </motion.p>
    </div>
  );
};

export default Splash;
