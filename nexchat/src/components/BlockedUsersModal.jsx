import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Modal from "./Modal";
import api from "../api/axios";

const BlockedUsersModal = ({ open, onClose }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api
      .get("/users/blocked")
      .then((res) => setUsers(res.data))
      .catch(() => toast.error("Could not load blocked users"))
      .finally(() => setLoading(false));
  }, [open]);

  const handleUnblock = async (id) => {
    try {
      await api.post(`/users/${id}/unblock`);
      setUsers((prev) => prev.filter((u) => u._id !== id));
      toast.success("User unblocked");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not unblock user");
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Blocked users">
      {loading ? (
        <p className="text-sm text-mist-500 text-center py-6">Loading...</p>
      ) : users.length === 0 ? (
        <p className="text-sm text-mist-500 text-center py-6">You haven't blocked anyone.</p>
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u._id} className="flex items-center gap-3 py-2">
              <img src={u.avatar} alt="" className="w-10 h-10 rounded-full object-cover" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-mist-100 truncate">{u.name}</p>
                <p className="text-xs text-mist-500 truncate">@{u.username}</p>
              </div>
              <button
                onClick={() => handleUnblock(u._id)}
                className="px-3 py-1.5 rounded-xl bg-base-700 text-xs font-medium text-mist-100 hover:bg-base-600"
              >
                Unblock
              </button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
};

export default BlockedUsersModal;
