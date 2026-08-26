import { useRef, useState } from "react";
import { Camera, Moon, Sun, LogOut, Lock, Shield, UserX } from "lucide-react";
import toast from "react-hot-toast";
import Modal from "./Modal";
import ChangePasswordModal from "./ChangePasswordModal";
import PrivacySettingsModal from "./PrivacySettingsModal";
import BlockedUsersModal from "./BlockedUsersModal";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const ProfileModal = ({ open, onClose }) => {
  const { user, updateUser, logout } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const [name, setName] = useState(user?.name || "");
  const [username, setUsername] = useState(user?.username || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [saving, setSaving] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [blockedOpen, setBlockedOpen] = useState(false);
  const fileRef = useRef(null);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("avatar", file);
    try {
      const res = await api.put("/users/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      updateUser({ avatar: res.data.user.avatar });
      toast.success("Profile photo updated");
    } catch {
      toast.error("Could not update photo");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put("/users/profile", { name, username, bio });
      updateUser({ name: res.data.user.name, username: res.data.user.username, bio: res.data.user.bio });
      toast.success("Profile saved");
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title="Your profile">
        <div className="flex flex-col items-center mb-5">
          <div className="relative">
            <img src={user?.avatar} alt="" className="w-24 h-24 rounded-full object-cover" />
            <button
              onClick={() => fileRef.current?.click()}
              className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-violet-500 flex items-center justify-center text-white border-2 border-base-800"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input ref={fileRef} type="file" hidden accept="image/*" onChange={handleAvatarChange} />
          </div>
        </div>

        <label className="text-xs text-mist-500 mb-1 block">Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-base-700 rounded-xl px-3.5 py-2.5 text-sm text-mist-100 focus:outline-none mb-3.5"
        />

        <label className="text-xs text-mist-500 mb-1 block">Username</label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ""))}
          className="w-full bg-base-700 rounded-xl px-3.5 py-2.5 text-sm text-mist-100 focus:outline-none mb-3.5"
        />

        <label className="text-xs text-mist-500 mb-1 block">Bio / status</label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={150}
          rows={2}
          className="w-full bg-base-700 rounded-xl px-3.5 py-2.5 text-sm text-mist-100 focus:outline-none mb-3.5 resize-none"
        />

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-violet-500 to-violet-600 font-medium mb-3 disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save changes"}
        </button>

        <div className="space-y-2 mb-3">
          <button
            onClick={() => setPrivacyOpen(true)}
            className="w-full py-3 rounded-2xl bg-base-700 font-medium flex items-center gap-2.5 px-4 text-mist-100"
          >
            <Shield className="w-4 h-4" />
            Privacy
          </button>
          <button
            onClick={() => setPasswordOpen(true)}
            className="w-full py-3 rounded-2xl bg-base-700 font-medium flex items-center gap-2.5 px-4 text-mist-100"
          >
            <Lock className="w-4 h-4" />
            Change password
          </button>
          <button
            onClick={() => setBlockedOpen(true)}
            className="w-full py-3 rounded-2xl bg-base-700 font-medium flex items-center gap-2.5 px-4 text-mist-100"
          >
            <UserX className="w-4 h-4" />
            Blocked users
          </button>
        </div>

        <button
          onClick={toggleTheme}
          className="w-full py-3 rounded-2xl bg-base-700 font-medium flex items-center justify-center gap-2 mb-2 text-mist-100"
        >
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          {dark ? "Switch to light mode" : "Switch to dark mode"}
        </button>

        <button
          onClick={logout}
          className="w-full py-3 rounded-2xl bg-coral-500/10 text-coral-400 font-medium flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          Log out
        </button>
      </Modal>

      <PrivacySettingsModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
      <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
      <BlockedUsersModal open={blockedOpen} onClose={() => setBlockedOpen(false)} />
    </>
  );
};

export default ProfileModal;
