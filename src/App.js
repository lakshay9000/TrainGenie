// src/App.js
import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import TopBar from "./components/TopBar";
import BottomBar from "./components/BottomBar";

// Pages
import HomePage from "./pages/HomePage";
import WorkoutPage from "./pages/WorkoutPage";
import CaloriesPage from "./pages/CaloriesPage";
import ProgressPage from "./pages/ProgressPage";
import LoginPage from "./pages/LoginPage";

// AI Chat Components
import FloatingChatButton from "./components/FloatingChatButton";
import AIChatBox from "./components/AIChatBox";

function App() {
  const [chatOpen, setChatOpen] = useState(false);
  const toggleChat = () => setChatOpen((prev) => !prev);

  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-black via-zinc-900 to-gray-800 text-white">
        <TopBar />

        <main className="flex-1 px-4 py-6">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/workout" element={<WorkoutPage />} />
            <Route path="/calories" element={<CaloriesPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </main>

        {/* AI Chat Components */}
        {chatOpen && <AIChatBox toggleChat={toggleChat} />}
        <FloatingChatButton toggleChat={toggleChat} />

        <BottomBar />
      </div>
    </Router>
  );
}

export default App;
