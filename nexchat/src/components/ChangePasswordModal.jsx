import { useState } from "react";
import toast from "react-hot-toast";
import Modal from "./Modal";
import { useAuth } from "../context/AuthContext";

const ChangePasswordModal = ({ open, onClose }) => {
  const { changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords don't match");
      return;
    }
    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      toast.success("Password updated");
      reset();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not change password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title="Change password">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="text-xs text-mist-500 mb-1 block">Current password</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full bg-base-700 rounded-xl px-3.5 py-2.5 text-sm text-mist-100 focus:outline-none"
          />
        </div>
        <div>
          <label className="text-xs text-mist-500 mb-1 block">New password</label>
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full bg-base-700 rounded-xl px-3.5 py-2.5 text-sm text-mist-100 focus:outline-none"
          />
        </div>
        <div>
          <label className="text-xs text-mist-500 mb-1 block">Confirm new password</label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full bg-base-700 rounded-xl px-3.5 py-2.5 text-sm text-mist-100 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-violet-500 to-violet-600 font-medium disabled:opacity-60"
        >
          {saving ? "Saving..." : "Update password"}
        </button>
      </form>
    </Modal>
  );
};

export default ChangePasswordModal;
