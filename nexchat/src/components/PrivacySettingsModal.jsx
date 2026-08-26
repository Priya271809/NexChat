import { useState } from "react";
import toast from "react-hot-toast";
import Modal from "./Modal";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const OPTIONS = [
  { key: "lastSeen", label: "Last seen & online status" },
  { key: "profilePhoto", label: "Profile photo" },
  { key: "about", label: "About / bio" },
];

const PrivacySettingsModal = ({ open, onClose }) => {
  const { user, updateUser } = useAuth();
  const [privacy, setPrivacy] = useState(
    user?.privacy || { lastSeen: "everyone", profilePhoto: "everyone", about: "everyone" }
  );
  const [saving, setSaving] = useState(false);

  const handleChange = (key, value) => {
    setPrivacy((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put("/users/privacy", privacy);
      updateUser({ privacy: res.data.privacy });
      toast.success("Privacy settings saved");
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Privacy">
      <div className="space-y-5">
        {OPTIONS.map((opt) => (
          <div key={opt.key}>
            <p className="text-sm text-mist-100 mb-2">{opt.label}</p>
            <div className="flex gap-2">
              {["everyone", "nobody"].map((val) => (
                <button
                  key={val}
                  onClick={() => handleChange(opt.key, val)}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${
                    privacy[opt.key] === val
                      ? "bg-violet-500 text-white"
                      : "bg-base-700 text-mist-400 hover:text-mist-100"
                  }`}
                >
                  {val === "everyone" ? "Everyone" : "Nobody"}
                </button>
              ))}
            </div>
          </div>
        ))}

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-violet-500 to-violet-600 font-medium disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
      </div>
    </Modal>
  );
};

export default PrivacySettingsModal;
