import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import { formatLocalDate } from "../lib/date";

function ProgressPage() {
  const { token, isAuthenticated, user } = useAuth();
  const [weights, setWeights] = useState([]);
  const [summary, setSummary] = useState({ totalSessions: 0, totalVolume: 0, personalRecords: {} });
  const [form, setForm] = useState({
    weight: "",
    date: formatLocalDate(),
    notes: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProgress() {
      if (!token) {
        setWeights([]);
        setSummary({ totalSessions: 0, totalVolume: 0, personalRecords: {} });
        setError("");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await apiRequest("/progress/weights", { token });
        setWeights(data.weights);
        setSummary(data.summary);
        setError("");
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
      }
    }

    loadProgress();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (!isAuthenticated) {
        throw new Error("Log in to save weight progress and workout insights.");
      }

      const data = await apiRequest("/progress/weights", {
        method: "POST",
        token,
        body: form,
      });
      setWeights((prev) => [data.entry, ...prev]);
      setForm({
        weight: "",
        date: formatLocalDate(),
        notes: "",
      });
      setError("");
    } catch (submitError) {
      setError(submitError.message);
    }
  };

  const deleteEntry = async (id) => {
    try {
      await apiRequest(`/progress/weights/${id}`, {
        method: "DELETE",
        token,
      });
      setWeights((prev) => prev.filter((entry) => entry.id !== id));
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const latestWeight = weights[0]?.weight;
  const firstWeight = weights[weights.length - 1]?.weight;
  const weightChange = (() => {
    if (!latestWeight || !firstWeight) return 0;
    return Number((latestWeight - firstWeight).toFixed(1));
  })();

  return (
    <div className="max-w-5xl mx-auto text-white px-4 py-10">
      <h2 className="text-3xl font-bold mb-6 text-center">Your Progress</h2>

      {!isAuthenticated ? (
        <div className="mb-6 rounded-lg border border-purple-500/30 bg-purple-500/10 p-4 text-zinc-100">
          This page shows progress summaries once you sign in. <Link to="/login" className="text-purple-300 underline">Log in</Link> to store weight logs and see your saved PRs.
        </div>
      ) : (
        <div className="mb-6 rounded-lg border border-zinc-700 bg-zinc-900/80 p-4 text-zinc-300">
          Logged in as <span className="text-white font-semibold">{user?.name}</span>. Your progress data is tied to your account.
        </div>
      )}

      {error ? (
        <div className="mb-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-red-100">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-3 mb-8">
        <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-5">
          <p className="text-zinc-400">Latest weight</p>
          <p className="mt-2 text-3xl font-bold text-purple-400">{latestWeight || "--"} kg</p>
        </div>
        <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-5">
          <p className="text-zinc-400">Weight change</p>
          <p className="mt-2 text-3xl font-bold text-purple-400">
            {weights.length > 1 ? `${weightChange > 0 ? "+" : ""}${weightChange} kg` : "--"}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-5">
          <p className="text-zinc-400">Workout sessions</p>
          <p className="mt-2 text-3xl font-bold text-purple-400">{summary.totalSessions}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <form onSubmit={handleSubmit} className="rounded-xl border border-zinc-700 bg-zinc-900 p-6 space-y-4">
          <h3 className="text-xl font-semibold text-purple-400">Log weight</h3>
          <input
            type="number"
            step="0.1"
            placeholder="Weight in kg"
            value={form.weight}
            onChange={(e) => setForm((prev) => ({ ...prev, weight: e.target.value }))}
            className="w-full rounded border border-zinc-700 bg-zinc-800 p-3"
            required
          />
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
            className="w-full rounded border border-zinc-700 bg-zinc-800 p-3"
            required
          />
          <textarea
            placeholder="Optional notes"
            value={form.notes}
            onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
            className="w-full rounded border border-zinc-700 bg-zinc-800 p-3"
            rows={4}
          />
          <button type="submit" className="w-full rounded bg-purple-600 px-4 py-3 font-semibold hover:bg-purple-700">
            Save weight entry
          </button>
        </form>

        <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-6">
          <h3 className="text-xl font-semibold text-purple-400 mb-4">Weight History</h3>
          {loading ? (
            <p className="text-zinc-500">Loading progress...</p>
          ) : weights.length === 0 ? (
            <p className="text-zinc-500">Add your first weight entry to start tracking progress.</p>
          ) : (
            <div className="space-y-3">
              {weights.map((entry) => (
                <div key={entry.id} className="flex items-start justify-between rounded-lg border border-zinc-800 bg-zinc-800 p-4">
                  <div>
                    <p className="font-semibold text-white">{entry.weight} kg</p>
                    <p className="text-sm text-zinc-400">{entry.date}</p>
                    {entry.notes ? <p className="mt-1 text-sm text-zinc-300">{entry.notes}</p> : null}
                  </div>
                  <button onClick={() => deleteEntry(entry.id)} className="text-sm text-red-300 hover:text-red-200">
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-zinc-700 bg-zinc-900 p-6">
        <h3 className="text-xl font-semibold text-purple-400 mb-4">Personal Records</h3>
        {Object.entries(summary.personalRecords).length === 0 ? (
          <p className="text-zinc-500">Log workouts to generate exercise PRs.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {Object.entries(summary.personalRecords).map(([exercise, weight]) => (
              <div key={exercise} className="rounded-lg bg-zinc-800 p-4">
                <p className="font-medium">{exercise}</p>
                <p className="text-zinc-400">{weight} kg max logged weight</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ProgressPage;
