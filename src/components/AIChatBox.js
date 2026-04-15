import React, { useState } from "react";
import { FaTimes } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

const AIChatBox = ({ toggleChat }) => {
  const { token, isAuthenticated } = useAuth();
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!query.trim()) return;

    const userText = query;
    const userMsg = { role: "user", content: userText };
    setMessages((prev) => [...prev, userMsg]);
    setQuery("");
    setLoading(true);

    try {
      const data = await apiRequest("/ai/chat", {
        method: "POST",
        token,
        body: { message: userText },
      });

      setMessages((prev) => [...prev, { role: "ai", content: data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "ai", content: err.message || "Error connecting to Gemini AI." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-20 right-6 w-80 bg-zinc-900 border border-zinc-700 rounded-lg shadow-lg p-4 z-50 flex flex-col">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-white text-lg font-semibold">Ask AI (Gemini)</h3>
        <FaTimes className="text-white cursor-pointer" onClick={toggleChat} />
      </div>

      <div className="flex-1 max-h-72 overflow-y-auto text-sm space-y-2 mb-3 scrollbar-thin scrollbar-thumb-zinc-600 scrollbar-track-zinc-800 pr-2">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`whitespace-pre-wrap p-2 rounded ${
              msg.role === "user"
                ? "bg-purple-700 text-white text-right ml-auto max-w-[75%]"
                : "bg-zinc-800 text-zinc-200 max-w-[75%]"
            }`}
          >
            {msg.content}
          </div>
        ))}
        {!isAuthenticated ? (
          <div className="bg-zinc-800 text-zinc-300 rounded p-2">
            You can ask general fitness questions without logging in. Log in to connect answers to your saved progress.
          </div>
        ) : null}
      </div>

      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder="Ask your AI coach anything..."
          className="flex-1 px-3 py-2 rounded bg-zinc-800 border border-zinc-600 text-white"
        />
        <button
          onClick={sendMessage}
          className="bg-purple-600 hover:bg-purple-700 px-3 py-2 rounded text-white"
          disabled={loading}
        >
          {loading ? "..." : "Send"}
        </button>
      </div>
    </div>
  );
};

export default AIChatBox;
