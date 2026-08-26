import { useEffect, useState } from "react";
import { Search, Check, Users } from "lucide-react";
import toast from "react-hot-toast";
import Modal from "./Modal";
import api from "../api/axios";

const GroupCreateModal = ({ open, onClose, onCreated }) => {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState([]);
  const [groupName, setGroupName] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open) {
      setSelected([]);
      setGroupName("");
      setQuery("");
      return;
    }
    api.get("/users", { params: { search: query } }).then((res) => setUsers(res.data));
  }, [query, open]);

  const toggle = (u) => {
    setSelected((prev) => (prev.find((p) => p._id === u._id) ? prev.filter((p) => p._id !== u._id) : [...prev, u]));
  };

  const handleCreate = async () => {
    if (!groupName.trim()) return toast.error("Give your group a name");
    if (selected.length < 2) return toast.error("Pick at least 2 members");

    setCreating(true);
    try {
      const res = await api.post("/conversations/group", {
        name: groupName.trim(),
        participantIds: selected.map((u) => u._id),
      });
      onCreated(res.data);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not create group");
    } finally {
      setCreating(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New group">
      <input
        value={groupName}
        onChange={(e) => setGroupName(e.target.value)}
        placeholder="Group name"
        className="w-full bg-base-700 rounded-xl px-3.5 py-2.5 text-sm text-mist-100 placeholder:text-mist-500 focus:outline-none mb-3"
      />

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {selected.map((u) => (
            <span
              key={u._id}
              onClick={() => toggle(u)}
              className="text-xs bg-violet-500/20 text-violet-300 rounded-full px-2.5 py-1 cursor-pointer"
            >
              {u.name} ✕
            </span>
          ))}
        </div>
      )}

      <div className="relative mb-3">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Add members"
          className="w-full bg-base-700 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-mist-100 placeholder:text-mist-500 focus:outline-none"
        />
      </div>

      <div className="space-y-1 max-h-[220px] overflow-y-auto mb-4">
        {users.map((u) => {
          const isSelected = selected.some((p) => p._id === u._id);
          return (
            <button
              key={u._id}
              onClick={() => toggle(u)}
              className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-base-700 transition-colors text-left"
            >
              <img src={u.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
              <span className="flex-1 text-sm text-mist-100 truncate">{u.name}</span>
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                  isSelected ? "bg-violet-500 border-violet-500" : "border-base-600"
                }`}
              >
                {isSelected && <Check className="w-3 h-3 text-white" />}
              </div>
            </button>
          );
        })}
      </div>

      <button
        onClick={handleCreate}
        disabled={creating}
        className="w-full py-3 rounded-2xl bg-gradient-to-r from-violet-500 to-violet-600 font-medium flex items-center justify-center gap-2 disabled:opacity-60"
      >
        <Users className="w-4 h-4" />
        {creating ? "Creating..." : "Create group"}
      </button>
    </Modal>
  );
};

export default GroupCreateModal;
