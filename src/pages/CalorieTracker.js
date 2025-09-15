import React, { useState, useEffect } from "react";

function CalorieTracker() {
  const [formData, setFormData] = useState({
    food: "",
    calories: "",
    mealType: "Breakfast",
  });

  const [entries, setEntries] = useState(() => {
    const saved = localStorage.getItem("traingenie-calories");
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem("traingenie-calories", JSON.stringify(entries));
  }, [entries]);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newEntry = {
      ...formData,
      id: Date.now(),
      date: new Date().toLocaleDateString(),
    };
    setEntries((prev) => [newEntry, ...prev]);

    setFormData({
      food: "",
      calories: "",
      mealType: "Breakfast",
    });
  };

  const totalCaloriesToday = entries
    .filter((entry) => entry.date === new Date().toLocaleDateString())
    .reduce((sum, entry) => sum + Number(entry.calories), 0);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 mt-6 mb-16 bg-zinc-900/60 backdrop-blur-lg border border-zinc-700 shadow-xl rounded-xl">
      <h2 className="text-3xl font-bold mb-6 text-center text-white">🍽️ Calorie Tracker</h2>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-sm text-zinc-400 block mb-1">Food</label>
          <input
            type="text"
            name="food"
            value={formData.food}
            onChange={handleChange}
            className="w-full p-2 rounded bg-zinc-800 border border-zinc-700 text-white focus:outline-none"
            placeholder="e.g. Chicken Breast"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-zinc-400 block mb-1">Calories</label>
            <input
              type="number"
              name="calories"
              value={formData.calories}
              onChange={handleChange}
              className="w-full p-2 rounded bg-zinc-800 border border-zinc-700 text-white focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="text-sm text-zinc-400 block mb-1">Meal Type</label>
            <select
              name="mealType"
              value={formData.mealType}
              onChange={handleChange}
              className="w-full p-2 rounded bg-zinc-800 border border-zinc-700 text-white focus:outline-none"
            >
              <option>Breakfast</option>
              <option>Lunch</option>
              <option>Dinner</option>
              <option>Snacks</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="w-full mt-4 py-2 rounded bg-green-600 hover:bg-green-700 transition-all font-semibold shadow-md"
        >
          Add Entry
        </button>
      </form>

      {/* Summary */}
      <div className="mt-8 text-center text-zinc-200">
        <p className="text-lg font-semibold">
          Total Calories Today: <span className="text-green-400">{totalCaloriesToday} kcal</span>
        </p>
      </div>
    </div>
  );
}

export default CalorieTracker;
