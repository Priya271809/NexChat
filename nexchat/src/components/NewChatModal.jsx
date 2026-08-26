import { useEffect, useState } from "react";
import { Search, MessageCircle } from "lucide-react";
import Modal from "./Modal";
import api from "../api/axios";

const NewChatModal = ({ open, onClose, onSelectUser }) => {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    const t = setTimeout(() => {
      api
        .get("/users", { params: { search: query } })
        .then((res) => setUsers(res.data))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [query, open]);

  return (
    <Modal open={open} onClose={onClose} title="New chat">
      <div className="relative mb-4">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-500" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or email"
          className="w-full bg-base-700 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-mist-100 placeholder:text-mist-500 focus:outline-none"
        />
      </div>

      <div className="space-y-1 min-h-[120px]">
        {loading && <p className="text-center text-xs text-mist-500 py-6">Searching...</p>}
        {!loading && users.length === 0 && (
          <p className="text-center text-xs text-mist-500 py-6">No users found</p>
        )}
        {users.map((u) => (
          <button
            key={u._id}
            onClick={() => onSelectUser(u)}
            className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-base-700 transition-colors text-left"
          >
            <img src={u.avatar} alt="" className="w-11 h-11 rounded-full object-cover" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-mist-100 truncate">{u.name}</p>
              <p className="text-xs text-mist-500 truncate">{u.bio}</p>
            </div>
            <MessageCircle className="w-4 h-4 text-violet-400" />
          </button>
        ))}
      </div>
    </Modal>
  );
};

export default NewChatModal;
