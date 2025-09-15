// src/components/TopBar.js
import React from "react";
import { Link } from "react-router-dom";

function TopBar() {
  return (
    <nav className="bg-zinc-900 text-white shadow-md border-b border-zinc-800 h-20 flex items-center px-6">
      {/* Logo */}
      <div className="text-3xl font-extrabold tracking-wide">
        <span className="text-purple-500">Train</span>
        <span className="text-white">Genie</span>
      </div>

      {/* Nav links */}
      <div className="ml-auto space-x-6 text-lg font-medium hidden md:flex">
        <Link to="/" className="hover:text-purple-400 transition">Home</Link>
        <Link to="/workout" className="hover:text-purple-400 transition">Track Workout</Link>
        <Link to="/calories" className="hover:text-purple-400 transition">Track Calories</Link>
        <Link to="/progress" className="hover:text-purple-400 transition">Progress</Link>
        <Link to="/login" className="hover:text-purple-400 transition">Login</Link>
      </div>
    </nav>
  );
}

export default TopBar;
