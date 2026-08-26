import { useState } from "react";
import toast from "react-hot-toast";
import Modal from "./Modal";
import api from "../api/axios";

const ReportUserModal = ({ open, onClose, targetUser }) => {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error("Please describe the issue");
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/users/${targetUser._id}/report`, { reason });
      toast.success("Report submitted");
      setReason("");
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not submit report");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Report ${targetUser?.name || "user"}`}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <p className="text-sm text-mist-400">
          Tell us what's wrong. Our team will review this account.
        </p>
        <textarea
          autoFocus
          rows={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Describe the issue..."
          className="w-full bg-base-700 rounded-xl px-3.5 py-2.5 text-sm text-mist-100 focus:outline-none resize-none"
        />
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-2xl bg-coral-500 text-white font-medium disabled:opacity-60"
        >
          {submitting ? "Submitting..." : "Submit report"}
        </button>
      </form>
    </Modal>
  );
};

export default ReportUserModal;
