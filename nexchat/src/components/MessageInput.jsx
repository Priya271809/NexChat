import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Paperclip, Smile, Mic, X, Pencil } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import EmojiGifPicker from "./EmojiGifPicker";
import VoiceRecorder from "./VoiceRecorder";

const MessageInput = ({ onSend, replyingTo, onCancelReply, editingMessage, onCancelEdit, onSubmitEdit, onTyping }) => {
  const [text, setText] = useState("");
  const [showPicker, setShowPicker] = useState(false);
  const [showVoice, setShowVoice] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    if (editingMessage) setText(editingMessage.text || "");
  }, [editingMessage]);

  const handleChange = (e) => {
    setText(e.target.value);
    onTyping?.(true);
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => onTyping?.(false), 1500);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;

    if (editingMessage) {
      onSubmitEdit(editingMessage._id, text.trim());
    } else {
      onSend({ text: text.trim() });
    }
    setText("");
    onTyping?.(false);
  };

  const uploadFile = async (file, isVoiceNote = false, duration = null) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (isVoiceNote) formData.append("isVoiceNote", "true");
      const res = await api.post("/messages/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onSend({ media: { ...res.data, duration } });
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleFilePick = (e) => {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
    e.target.value = "";
  };

  const handleVoiceSend = (blob, duration) => {
    setShowVoice(false);
    const file = new File([blob], `voice-${Date.now()}.webm`, { type: "audio/webm" });
    uploadFile(file, true, duration);
  };

  if (showVoice) {
    return (
      <div className="p-3 border-t border-base-700 flex items-center">
        <VoiceRecorder onSend={handleVoiceSend} onCancel={() => setShowVoice(false)} />
      </div>
    );
  }

  return (
    <div className="border-t border-white/10 glass-panel">
      <AnimatePresence>
        {replyingTo && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-2 bg-base-800 border-l-2 border-violet-500">
              <div className="text-xs overflow-hidden">
                <p className="text-violet-400 font-medium">Replying to {replyingTo.sender?.name}</p>
                <p className="text-mist-400 truncate">{replyingTo.text || "📎 Attachment"}</p>
              </div>
              <button onClick={onCancelReply} className="text-mist-500 hover:text-mist-300 flex-shrink-0 ml-2">
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {editingMessage && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-2 bg-base-800 border-l-2 border-coral-500">
              <div className="flex items-center gap-1.5 text-xs text-coral-400 font-medium">
                <Pencil className="w-3 h-3" /> Editing message
              </div>
              <button onClick={onCancelEdit} className="text-mist-500 hover:text-mist-300">
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="flex items-center gap-2 p-3 relative">
        <input ref={fileInputRef} type="file" hidden onChange={handleFilePick} accept="image/*,video/*,audio/*,application/pdf" />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="w-9 h-9 rounded-full flex items-center justify-center text-mist-400 hover:bg-base-800 flex-shrink-0"
          title="Attach file"
        >
          {uploading ? (
            <span className="w-4 h-4 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
          ) : (
            <Paperclip className="w-4.5 h-4.5" />
          )}
        </button>

        <div className="flex-1 relative flex items-center bg-base-800 rounded-full pl-4 pr-1.5 border border-transparent focus-within:border-violet-500/50 transition-colors">
          <input
            value={text}
            onChange={handleChange}
            placeholder="Type a message"
            className="flex-1 bg-transparent py-2.5 text-sm text-mist-100 placeholder:text-mist-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPicker((s) => !s)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-mist-400 hover:bg-base-700 hover:text-violet-400 flex-shrink-0 transition-colors"
            title="Emoji & GIF"
          >
            <Smile className="w-4.5 h-4.5" />
          </button>

          {showPicker && (
            <EmojiGifPicker
              onEmoji={(emoji) => setText((t) => t + emoji)}
              onGif={(url) => onSend({ media: { url, type: "gif" } })}
              onClose={() => setShowPicker(false)}
            />
          )}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {text.trim() ? (
            <motion.button
              key="send"
              type="submit"
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: 45 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              className="w-10 h-10 rounded-full bg-gradient-to-br from-coral-500 to-coral-600 flex items-center justify-center text-white flex-shrink-0 shadow-lg shadow-coral-500/20 active:scale-90"
            >
              <Send className="w-4.5 h-4.5" />
            </motion.button>
          ) : (
            <motion.button
              key="mic"
              type="button"
              initial={{ scale: 0, rotate: 45 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: -45 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              onClick={() => setShowVoice(true)}
              className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-violet-600 flex items-center justify-center text-white flex-shrink-0 shadow-lg shadow-violet-500/20 active:scale-90"
              title="Record voice note"
            >
              <Mic className="w-4.5 h-4.5" />
            </motion.button>
          )}
        </AnimatePresence>
      </form>
    </div>
  );
};

export default MessageInput;
