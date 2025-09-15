import React, { useState } from "react";

function AIChat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  const handleSend = () => {
    if (!input.trim()) return;

    const userMsg = { role: "user", text: input };
    setMessages([...messages, userMsg]);

    // Dummy AI response
    const aiMsg = {
      role: "ai",
      text: `That's a great question! I'll help you with "${input}" soon.`,
    };

    setTimeout(() => {
      setMessages((prev) => [...prev, aiMsg]);
    }, 500);

    setInput("");
  };

  return (
    <div className="bg-zinc-900 p-6 mt-12 rounded-xl shadow-lg border border-zinc-700">
      <h2 className="text-2xl font-bold mb-4">💬 Ask TrainGenie AI</h2>

      <div className="h-48 overflow-y-auto mb-4 bg-zinc-800 p-3 rounded space-y-2 text-sm">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`p-2 rounded ${
              msg.role === "user" ? "bg-purple-700 text-right" : "bg-zinc-700 text-left"
            }`}
          >
            {msg.text}
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          className="flex-1 p-2 rounded bg-zinc-800 border border-zinc-700 focus:outline-none"
          placeholder="Ask about workouts, exercises, nutrition..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          onClick={handleSend}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 transition rounded font-semibold"
        >
          Send
        </button>
      </div>
    </div>
  );
}

export default AIChat;
