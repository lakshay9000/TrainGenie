// src/pages/LoginPage.js
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Save dummy user in localStorage
    if (isLogin) {
      const user = JSON.parse(localStorage.getItem("traingenie-user"));
      if (user && user.email === formData.email && user.password === formData.password) {
        localStorage.setItem("traingenie-loggedin", "true");
        alert("Welcome back, " + user.name + "!");
        navigate("/workout");
      } else {
        alert("Invalid credentials or account not found.");
      }
    } else {
      localStorage.setItem("traingenie-user", JSON.stringify(formData));
      localStorage.setItem("traingenie-loggedin", "true");
      alert("Account created successfully!");
      navigate("/workout");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-900 text-white px-4">
      <div className="bg-zinc-800 p-8 rounded-xl shadow-lg border border-zinc-700 w-full max-w-md">
        <h2 className="text-3xl font-bold text-center text-purple-400 mb-6">
          {isLogin ? "Login to TrainGenie" : "Create an Account"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Full Name"
              className="w-full p-3 bg-zinc-700 border border-zinc-600 rounded focus:outline-none"
              required
            />
          )}
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Email"
            className="w-full p-3 bg-zinc-700 border border-zinc-600 rounded focus:outline-none"
            required
          />
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Password"
            className="w-full p-3 bg-zinc-700 border border-zinc-600 rounded focus:outline-none"
            required
          />
          <button
            type="submit"
            className="w-full py-3 bg-purple-600 hover:bg-purple-700 rounded font-semibold transition-all duration-200"
          >
            {isLogin ? "Login" : "Sign Up"}
          </button>
        </form>

        <p className="text-center text-zinc-400 mt-4">
          {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
          <span
            onClick={() => setIsLogin(!isLogin)}
            className="text-purple-400 cursor-pointer hover:underline"
          >
            {isLogin ? "Sign Up" : "Login"}
          </span>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
