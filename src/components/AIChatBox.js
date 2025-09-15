// src/components/AIChatBox.js
import React, { useState } from "react";
import axios from "axios";
import { FaTimes } from "react-icons/fa";

const AIChatBox = ({ toggleChat }) => {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const apiKey = process.env.REACT_APP_OPENROUTER_API_KEY;
  console.log("OpenRouter API Key from env:", apiKey);

  const sendMessage = async () => {
    if (!query.trim()) return;

    const newMessages = [...messages, { role: "user", content: query }];
    setMessages(newMessages);
    setQuery("");
    setLoading(true);

    try {
      const res = await axios.post(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          model: "mistralai/mistral-7b-instruct:free", // You can change to other free models like "openai/gpt-3.5-turbo"
          messages: [
            ...newMessages.map((msg) => ({
              role: msg.role,
              content: msg.content,
            })),
          ],
        },
        {
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:3000", // ✅ required for OpenRouter
            "X-Title": "Traingenie Chat",
          },
        }
      );

      const aiResponse = res.data.choices?.[0]?.message?.content || "No response.";
      setMessages((prev) => [...prev, { role: "ai", content: aiResponse }]);
    } catch (err) {
      console.error("OpenRouter API error:", err?.response?.data || err.message);
      setMessages((prev) => [
        ...prev,
        { role: "ai", content: "❌ Error talking to AI." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-20 right-6 w-80 bg-zinc-900 border border-zinc-700 rounded-lg shadow-lg p-4 z-50 flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-white text-lg font-semibold">💬 Ask AI (Fitness)</h3>
        <FaTimes
          className="text-white cursor-pointer"
          onClick={toggleChat}
        />
      </div>

      {/* Chat messages */}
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
      </div>

      {/* Input box */}
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder="Type your question..."
          className="flex-1 px-3 py-2 rounded bg-zinc-800 border border-zinc-600 text-white"
        />
        <button
          onClick={sendMessage}
          className="bg-purple-600 hover:bg-purple-700 px-3 py-2 rounded text-white"
          disabled={loading}
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default AIChatBox;
