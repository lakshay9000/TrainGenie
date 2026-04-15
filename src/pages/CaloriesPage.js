import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import { formatLocalDate } from "../lib/date";

const mealTypes = ["Breakfast", "Lunch", "Snacks", "Dinner"];

function getDefaultQuantityMode(food) {
  if (!food) return "serving";
  return food.serving_unit === "g" || food.serving_unit === "ml" ? "weight" : "serving";
}

const CaloriesPage = () => {
  const { token, isAuthenticated, user } = useAuth();
  const [query, setQuery] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [selectedMeal, setSelectedMeal] = useState("Breakfast");
  const [selectedFood, setSelectedFood] = useState(null);
  const [quantityMode, setQuantityMode] = useState("serving");
  const [foodLogs, setFoodLogs] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState(formatLocalDate());

  useEffect(() => {
    async function loadMeals() {
      if (!token) {
        setFoodLogs([]);
        setError("");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await apiRequest(`/meals?date=${selectedDate}`, { token });
        setFoodLogs(data.meals);
        setError("");
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
      }
    }

    loadMeals();
  }, [selectedDate, token]);

  const handleSearch = async () => {
    if (!query) return;
    try {
      const data = await apiRequest(`/nutrition/search?query=${encodeURIComponent(query)}`, {
        token,
      });
      setSearchResults(data.results);
      setError("");
    } catch (searchError) {
      setError(searchError.message);
    }
  };

  const fetchNutrition = async (foodName) => {
    try {
      const data = await apiRequest("/nutrition/details", {
        method: "POST",
        token,
        body: { query: foodName },
      });
      setSelectedFood(data.food);
      setQuantity(1);
      setQuantityMode(getDefaultQuantityMode(data.food));
      setSearchResults([]);
      setError("");
    } catch (nutritionError) {
      setError(nutritionError.message);
    }
  };

  const getBaseMeasure = () => {
    if (!selectedFood) return 1;
    if (quantityMode === "weight") {
      return selectedFood.serving_weight_grams || selectedFood.serving_qty || 1;
    }
    return selectedFood.serving_qty || 1;
  };

  const getQuantityLabel = () => {
    if (!selectedFood) return "Quantity";
    if (quantityMode === "weight") {
      return selectedFood.serving_unit === "ml" ? "Volume (ml)" : "Weight (g)";
    }
    return `Servings (${selectedFood.serving_unit})`;
  };

  const getDisplayUnit = () => {
    if (!selectedFood) return "";
    if (quantityMode === "weight") {
      return selectedFood.serving_unit === "ml" ? "ml" : "g";
    }
    return selectedFood.serving_unit;
  };

  const calculateFactor = () => {
    if (!selectedFood) return 0;
    return quantity / getBaseMeasure();
  };

  const handleAddToLog = async () => {
    if (!selectedFood) return;

    const factor = calculateFactor();
    const displayUnit = getDisplayUnit();

    const logItem = {
      mealType: selectedMeal,
      name: selectedFood.food_name,
      quantity,
      unit: displayUnit,
      calories: parseFloat(((selectedFood.nf_calories || 0) * factor).toFixed(1)),
      protein: parseFloat(((selectedFood.nf_protein || 0) * factor).toFixed(1)),
      carbs: parseFloat(((selectedFood.nf_total_carbohydrate || 0) * factor).toFixed(1)),
      fat: parseFloat(((selectedFood.nf_total_fat || 0) * factor).toFixed(1)),
      date: selectedDate,
    };

    try {
      if (!isAuthenticated) {
        throw new Error("Log in to save meal logs and daily macros to your account.");
      }

      const data = await apiRequest("/meals", {
        method: "POST",
        token,
        body: logItem,
      });
      setFoodLogs((prev) => [...prev, data.meal]);
      setQuery("");
      setSelectedFood(null);
      setQuantity(1);
      setError("");
    } catch (saveError) {
      setError(saveError.message);
    }
  };

  const deleteLog = async (id) => {
    try {
      await apiRequest(`/meals/${id}`, { method: "DELETE", token });
      setFoodLogs((prev) => prev.filter((item) => item.id !== id));
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const getMealEntries = (meal) => foodLogs.filter((item) => item.mealType === meal);

  const getMealMacros = (meal) => {
    const logs = getMealEntries(meal);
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
        <h1 className="text-4xl font-bold text-center text-purple-500 mb-6">Calorie & Macro Tracker</h1>

        {!isAuthenticated ? (
          <div className="rounded-lg border border-purple-500/30 bg-purple-500/10 p-4 text-zinc-100">
            Search foods and preview macros here. <Link to="/login" className="text-purple-300 underline">Log in</Link> to save meal logs by date.
          </div>
        ) : (
          <div className="rounded-lg border border-zinc-700 bg-zinc-900/80 p-4 text-zinc-300">
            Logged in as <span className="text-white font-semibold">{user?.name}</span>. Meals and macros are stored per date.
          </div>
        )}

        {error ? (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-red-100">
            {error}
          </div>
        ) : null}

        <div className="flex items-center justify-center">
          <div className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3">
            <label className="mr-3 text-sm text-zinc-400">Selected date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded bg-zinc-800 border border-zinc-700 px-3 py-2"
            />
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-4">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. chicken curry, roti"
            className="flex-1 px-4 py-2 bg-zinc-800 border border-zinc-700 rounded"
          />
          <button onClick={handleSearch} className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded">
            Search
          </button>
        </div>

        {searchResults.length > 0 ? (
          <div className="bg-zinc-800 p-4 rounded shadow-md">
            <h3 className="text-lg font-semibold text-purple-400 mb-2">Select food</h3>
            <ul className="space-y-2">
              {searchResults.map((item, idx) => (
                <li
                  key={`${item.food_name}-${idx}`}
                  onClick={() => fetchNutrition(item.food_name)}
                  className="cursor-pointer hover:text-purple-300"
                >
                  {item.food_name}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {selectedFood ? (
          <div className="bg-zinc-800 p-4 rounded space-y-4 shadow-md">
            <h2 className="text-xl font-bold text-purple-400 capitalize">{selectedFood.food_name}</h2>
            <p className="text-zinc-400">
              Default: {selectedFood.serving_qty} {selectedFood.serving_unit} = {selectedFood.nf_calories} kcal
            </p>
            {selectedFood.serving_weight_grams ? (
              <p className="text-zinc-500 text-sm">
                Approx serving weight: {selectedFood.serving_weight_grams} g
              </p>
            ) : null}

            <div className="flex flex-wrap gap-4 items-center">
              <select
                value={quantityMode}
                onChange={(e) => {
                  setQuantityMode(e.target.value);
                  setQuantity(1);
                }}
                className="px-3 py-1 bg-zinc-900 border border-zinc-700 rounded text-white"
              >
                <option value="serving">By serving</option>
                <option value="weight">By weight</option>
              </select>
              <input
                type="number"
                min="0"
                step={quantityMode === "weight" ? "1" : "0.5"}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-24 px-3 py-1 bg-zinc-900 border border-zinc-700 rounded"
                aria-label={getQuantityLabel()}
              />
              <span className="text-zinc-400 text-sm">{getQuantityLabel()}</span>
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
              <button onClick={handleAddToLog} className="bg-purple-600 hover:bg-purple-700 px-4 py-1 rounded">
                Add
              </button>
            </div>

            <div className="text-zinc-300 mt-2">
              <p>Calories: {((selectedFood.nf_calories || 0) * calculateFactor()).toFixed(1)} kcal</p>
              <p>Protein: {((selectedFood.nf_protein || 0) * calculateFactor()).toFixed(1)} g</p>
              <p>Carbs: {((selectedFood.nf_total_carbohydrate || 0) * calculateFactor()).toFixed(1)} g</p>
              <p>Fat: {((selectedFood.nf_total_fat || 0) * calculateFactor()).toFixed(1)} g</p>
            </div>
          </div>
        ) : null}

        <div className="bg-zinc-800 border border-zinc-700 p-6 rounded-lg text-center shadow-lg">
          <h3 className="text-xl font-semibold mb-2 text-purple-400">Daily Summary</h3>
          {loading ? <p className="text-zinc-500 mb-4">Loading today's meals...</p> : null}
          {mealTypes.map((meal) => {
            const m = getMealMacros(meal);
            const mealEntries = getMealEntries(meal);
            return (
              <div key={meal} className="mb-4 text-zinc-300">
                <p className="font-semibold">{meal}</p>
                <p>{m.calories} kcal | {m.protein}g protein | {m.carbs}g carbs | {m.fat}g fat</p>
                {mealEntries.map((entry) => (
                  <div key={entry.id} className="mt-2 flex items-center justify-between rounded bg-zinc-900 px-3 py-2 text-sm">
                    <span>
                      {entry.name} ({entry.quantity} {entry.unit})
                    </span>
                    <button onClick={() => deleteLog(entry.id)} className="text-red-300 hover:text-red-200">
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            );
          })}
          <div className="mt-4 text-white font-bold">
            Total: {dailyMacros.calories} kcal | {dailyMacros.protein}g protein | {dailyMacros.carbs}g carbs | {dailyMacros.fat}g fat
          </div>
        </div>
      </div>
    </div>
  );
};

export default CaloriesPage;
