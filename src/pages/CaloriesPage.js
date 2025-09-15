// src/pages/CaloriesPage.js
import React, { useState, useEffect } from "react";
import axios from "axios";

const APP_ID = "da1b9b56";
const APP_KEY = "36611d529059d77250d0617f3e3ae27a";
const mealTypes = ["Breakfast", "Lunch", "Snacks", "Dinner"];

const CaloriesPage = () => {
  const [query, setQuery] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [selectedMeal, setSelectedMeal] = useState("Breakfast");
  const [selectedFood, setSelectedFood] = useState(null);
  const [servingUnit, setServingUnit] = useState("g");
  const [foodLogs, setFoodLogs] = useState(() => {
    const saved = localStorage.getItem("foodLogs");
    return saved ? JSON.parse(saved) : {};
  });
  const [searchResults, setSearchResults] = useState([]);

  const currentDate = new Date().toISOString().split("T")[0];

  useEffect(() => {
    localStorage.setItem("foodLogs", JSON.stringify(foodLogs));
  }, [foodLogs]);

  const handleSearch = async () => {
    if (!query) return;
    try {
      const res = await axios.get("https://trackapi.nutritionix.com/v2/search/instant", {
        params: { query },
        headers: {
          "x-app-id": APP_ID,
          "x-app-key": APP_KEY,
        },
      });
      setSearchResults(res.data.common.slice(0, 5));
    } catch (err) {
      console.error("Search error:", err);
      alert("Error fetching search results");
    }
  };

  const fetchNutrition = async (foodName) => {
    try {
      const res = await axios.post(
        "https://trackapi.nutritionix.com/v2/natural/nutrients",
        { query: foodName },
        {
          headers: {
            "x-app-id": APP_ID,
            "x-app-key": APP_KEY,
            "Content-Type": "application/json",
          },
        }
      );
      setSelectedFood(res.data.foods[0]);
      setServingUnit(res.data.foods[0].serving_unit);
      setQuantity(1);
      setSearchResults([]);
    } catch (err) {
      console.error("Nutrition error:", err);
      alert("Error fetching nutrition info");
    }
  };

  const handleAddToLog = () => {
    if (!selectedFood) return;

    const baseQty = selectedFood.serving_qty || 1;
    const factor = quantity / baseQty;

    const logItem = {
      name: selectedFood.food_name,
      quantity,
      unit: servingUnit,
      calories: parseFloat((selectedFood.nf_calories * factor).toFixed(1)),
      protein: parseFloat((selectedFood.nf_protein * factor).toFixed(1)),
      carbs: parseFloat((selectedFood.nf_total_carbohydrate * factor).toFixed(1)),
      fat: parseFloat((selectedFood.nf_total_fat * factor).toFixed(1)),
      date: currentDate,
    };

    setFoodLogs((prev) => {
      const updated = { ...prev };
      if (!updated[currentDate]) updated[currentDate] = {};
      if (!updated[currentDate][selectedMeal]) updated[currentDate][selectedMeal] = [];
      updated[currentDate][selectedMeal].push(logItem);
      return updated;
    });

    setQuery("");
    setSelectedFood(null);
    setQuantity(1);
  };

  const getMealMacros = (meal) => {
    const logs = foodLogs[currentDate]?.[meal] || [];
    return logs.reduce(
      (acc, item) => {
        acc.calories += item.calories;
        acc.protein += item.protein;
        acc.carbs += item.carbs;
        acc.fat += item.fat;
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  };

  const dailyMacros = mealTypes.reduce(
    (acc, meal) => {
      const m = getMealMacros(meal);
      acc.calories += m.calories;
      acc.protein += m.protein;
      acc.carbs += m.carbs;
      acc.fat += m.fat;
      return acc;
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return (
    <div className="min-h-screen bg-zinc-900 text-white px-6 py-10">
      <div className="max-w-4xl mx-auto space-y-10">
        <h1 className="text-4xl font-bold text-center text-purple-500 mb-6">
          🥗 Calorie & Macro Tracker
        </h1>

        {/* Food Search */}
        <div className="flex flex-col md:flex-row gap-4">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. chicken curry, roti"
            className="flex-1 px-4 py-2 bg-zinc-800 border border-zinc-700 rounded"
          />
          <button
            onClick={handleSearch}
            className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded"
          >
            Search
          </button>
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="bg-zinc-800 p-4 rounded shadow-md">
            <h3 className="text-lg font-semibold text-purple-400 mb-2">Select food:</h3>
            <ul className="space-y-2">
              {searchResults.map((item, idx) => (
                <li
                  key={idx}
                  onClick={() => fetchNutrition(item.food_name)}
                  className="cursor-pointer hover:text-purple-300"
                >
                  🍴 {item.food_name}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Selected Food Details */}
        {selectedFood && (
          <div className="bg-zinc-800 p-4 rounded space-y-4 shadow-md">
            <h2 className="text-xl font-bold text-purple-400 capitalize">
              {selectedFood.food_name}
            </h2>
            <p className="text-zinc-400">
              Default: {selectedFood.serving_qty} {selectedFood.serving_unit} ={" "}
              {selectedFood.nf_calories} kcal
            </p>

            {/* Input: Quantity & Meal */}
            <div className="flex flex-wrap gap-4 items-center">
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-24 px-3 py-1 bg-zinc-900 border border-zinc-700 rounded"
              />
              <select
                value={selectedMeal}
                onChange={(e) => setSelectedMeal(e.target.value)}
                className="px-3 py-1 bg-zinc-900 border border-zinc-700 rounded text-white"
              >
                {mealTypes.map((meal) => (
                  <option key={meal} value={meal}>
                    {meal}
                  </option>
                ))}
              </select>
              <button
                onClick={handleAddToLog}
                className="bg-purple-600 hover:bg-purple-700 px-4 py-1 rounded"
              >
                Add
              </button>
            </div>

            {/* Calculated Macros */}
            <div className="text-zinc-300 mt-2">
              <p>🔥 Calories: {(selectedFood.nf_calories * quantity / selectedFood.serving_qty).toFixed(1)} kcal</p>
              <p>💪 Protein: {(selectedFood.nf_protein * quantity / selectedFood.serving_qty).toFixed(1)} g</p>
              <p>🍚 Carbs: {(selectedFood.nf_total_carbohydrate * quantity / selectedFood.serving_qty).toFixed(1)} g</p>
              <p>🧈 Fat: {(selectedFood.nf_total_fat * quantity / selectedFood.serving_qty).toFixed(1)} g</p>
            </div>
          </div>
        )}

        {/* Daily Summary */}
        <div className="bg-zinc-800 border border-zinc-700 p-6 rounded-lg text-center shadow-lg">
          <h3 className="text-xl font-semibold mb-2 text-purple-400">📊 Daily Summary</h3>
          {mealTypes.map((meal) => {
            const m = getMealMacros(meal);
            return (
              <div key={meal} className="mb-4 text-zinc-300">
                <p className="font-semibold">{meal}</p>
                <p>🔥 {m.calories} kcal | 💪 {m.protein}g | 🍚 {m.carbs}g | 🧈 {m.fat}g</p>
              </div>
            );
          })}
          <div className="mt-4 text-white font-bold">
            Total: 🔥 {dailyMacros.calories} kcal | 💪 {dailyMacros.protein}g | 🍚 {dailyMacros.carbs}g | 🧈 {dailyMacros.fat}g
          </div>
        </div>
      </div>
    </div>
  );
};

export default CaloriesPage;
