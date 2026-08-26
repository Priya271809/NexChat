import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Users, Mic, ChevronRight } from "lucide-react";

const slides = [
  {
    icon: Zap,
    title: "Instant, always",
    desc: "Messages, typing indicators and seen ticks land in real time — no refresh, ever.",
  },
  {
    icon: Users,
    title: "Solo or squad",
    desc: "One-to-one chats or full-blown group threads with admins and shared media.",
  },
  {
    icon: Mic,
    title: "Say it out loud",
    desc: "Voice notes, GIFs, reactions and replies — chat the way you actually talk.",
  },
];

const Onboarding = () => {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();
  const isLast = step === slides.length - 1;
  const Slide = slides[step].icon;

  const finish = () => {
    localStorage.setItem("nexchat_onboarded", "1");
    navigate("/login");
  };

  return (
    <div className="h-screen w-full flex flex-col bg-base-950 text-mist-100 px-6 py-10">
      <div className="flex-1 flex flex-col items-center justify-center text-center max-w-sm mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col items-center"
          >
            <div className="w-24 h-24 rounded-[28px] bg-gradient-to-br from-violet-500/20 to-coral-500/20 border border-violet-500/30 flex items-center justify-center mb-8">
              <Slide className="w-11 h-11 text-violet-400" strokeWidth={1.75} />
            </div>
            <h2 className="text-2xl font-display font-semibold mb-3">{slides[step].title}</h2>
            <p className="text-mist-400 leading-relaxed">{slides[step].desc}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-center gap-2 mb-8">
        {slides.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === step ? "w-6 bg-violet-500" : "w-1.5 bg-base-700"
            }`}
          />
        ))}
      </div>

      <div className="flex gap-3 max-w-sm w-full mx-auto">
        {!isLast && (
          <button
            onClick={finish}
            className="flex-1 py-3.5 rounded-2xl text-mist-400 font-medium hover:text-mist-100 transition-colors"
          >
            Skip
          </button>
        )}
        <button
          onClick={() => (isLast ? finish() : setStep((s) => s + 1))}
          className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-violet-500 to-violet-600 font-medium flex items-center justify-center gap-1.5 shadow-glow active:scale-[0.98] transition-transform"
        >
          {isLast ? "Get started" : "Next"}
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default Onboarding;
