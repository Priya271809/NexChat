import { useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2, Send } from "lucide-react";

const VoiceRecorder = ({ onSend, onCancel }) => {
  const [seconds, setSeconds] = useState(0);
  const [recording, setRecording] = useState(true);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        if (cancelled) return;
        streamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        chunksRef.current = [];

        recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
        recorder.start();

        timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
      })
      .catch(() => {
        onCancel();
      });

    return () => {
      cancelled = true;
      clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopAnd = (action) => {
    clearInterval(timerRef.current);
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    recorder.onstop = () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (action === "send") {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        onSend(blob, seconds);
      } else {
        onCancel();
      }
    };
    recorder.stop();
    setRecording(false);
  };

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="flex items-center gap-3 bg-base-800 rounded-full px-4 py-2.5 flex-1">
      <button onClick={() => stopAnd("cancel")} className="text-coral-400" title="Cancel">
        <Trash2 className="w-4.5 h-4.5" />
      </button>

      <div className="flex-1 flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full bg-coral-500 ${recording ? "animate-pulse" : ""}`} />
        <span className="text-sm text-mist-300 font-mono">
          {mm}:{ss}
        </span>
        <Mic className="w-4 h-4 text-mist-500 ml-auto" />
      </div>

      <button
        onClick={() => stopAnd("send")}
        className="w-8 h-8 rounded-full bg-violet-500 flex items-center justify-center text-white flex-shrink-0"
        title="Send voice note"
      >
        {recording ? <Square className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
};

export default VoiceRecorder;
