// src/components/FloatingChatButton.js
import React from "react";
import { FaRobot } from "react-icons/fa";

const FloatingChatButton = ({ toggleChat }) => {
  return (
    <button
      onClick={toggleChat}
      className="fixed bottom-6 right-6 bg-purple-600 hover:bg-purple-700 text-white p-4 rounded-full shadow-lg z-50"
    >
      <FaRobot />
    </button>
  );
};

export default FloatingChatButton;
