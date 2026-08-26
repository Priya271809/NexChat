import { useEffect, useState } from "react";
import EmojiPicker, { Theme } from "emoji-picker-react";
import { Search } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

const GIPHY_KEY = import.meta.env.VITE_GIPHY_API_KEY || "dc6zaTOxFJmzC";

const EmojiGifPicker = ({ onEmoji, onGif, onClose }) => {
  const [tab, setTab] = useState("emoji");
  const [query, setQuery] = useState("");
  const [gifs, setGifs] = useState([]);
  const [loadingGifs, setLoadingGifs] = useState(false);
  const { dark } = useTheme();

  useEffect(() => {
    if (tab !== "gif") return;
    setLoadingGifs(true);
    const endpoint = query
      ? `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_KEY}&q=${encodeURIComponent(query)}&limit=18`
      : `https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY_KEY}&limit=18`;

    const timeout = setTimeout(() => {
      fetch(endpoint)
        .then((res) => res.json())
        .then((data) => setGifs(data.data || []))
        .catch(() => setGifs([]))
        .finally(() => setLoadingGifs(false));
    }, 300);

    return () => clearTimeout(timeout);
  }, [tab, query]);

  return (
    <div className="absolute bottom-full mb-2 left-0 w-[320px] bg-base-800 border border-base-600 rounded-2xl shadow-xl overflow-hidden z-30 animate-pop-in">
      <div className="flex border-b border-base-700">
        <button
          onClick={() => setTab("emoji")}
          className={`flex-1 py-2.5 text-sm font-medium ${tab === "emoji" ? "text-violet-400 border-b-2 border-violet-500" : "text-mist-500"}`}
        >
          Emoji
        </button>
        <button
          onClick={() => setTab("gif")}
          className={`flex-1 py-2.5 text-sm font-medium ${tab === "gif" ? "text-violet-400 border-b-2 border-violet-500" : "text-mist-500"}`}
        >
          GIF
        </button>
      </div>

      {tab === "emoji" ? (
        <EmojiPicker
          onEmojiClick={(e) => onEmoji(e.emoji)}
          theme={dark ? Theme.DARK : Theme.LIGHT}
          width="100%"
          height={340}
          searchDisabled={false}
          previewConfig={{ showPreview: false }}
        />
      ) : (
        <div className="p-2.5">
          <div className="relative mb-2">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-mist-500" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search GIFs"
              className="w-full bg-base-700 rounded-xl pl-8 pr-3 py-2 text-xs text-mist-100 placeholder:text-mist-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-1.5 max-h-[280px] overflow-y-auto no-scrollbar">
            {loadingGifs && <p className="col-span-2 text-center text-xs text-mist-500 py-6">Loading GIFs...</p>}
            {!loadingGifs && gifs.length === 0 && (
              <p className="col-span-2 text-center text-xs text-mist-500 py-6">No GIFs found</p>
            )}
            {gifs.map((g) => (
              <img
                key={g.id}
                src={g.images.fixed_width_small.url}
                alt={g.title}
                className="rounded-lg cursor-pointer hover:opacity-80 w-full h-24 object-cover"
                onClick={() => {
                  onGif(g.images.fixed_width.url);
                  onClose();
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default EmojiGifPicker;
