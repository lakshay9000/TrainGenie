// src/pages/WorkoutLogger.js

import React, { useState, useEffect } from "react";
import CalendarCustom from "../pages/calendarCustom"; // Make sure this path is correct
import "./calendarCustom.css"; // Import custom styles

function WorkoutLogger() {
  const [logs, setLogs] = useState(() => {
    const saved = localStorage.getItem("traingenie-workout-sessions");
    return saved ? JSON.parse(saved) : {};
  });

  const [sessionDate, setSessionDate] = useState("");
  const [sessionName, setSessionName] = useState("");
  const [muscleGroup, setMuscleGroup] = useState("");
  const [exercise, setExercise] = useState("");
  const [sets, setSets] = useState([]);
  const [setInput, setSetInput] = useState({ reps: "", weight: "", type: "normal" });
  const [sessionExercises, setSessionExercises] = useState([]);

  useEffect(() => {
    localStorage.setItem("traingenie-workout-sessions", JSON.stringify(logs));
  }, [logs]);

  const handleAddSet = () => {
    if (!setInput.reps || !setInput.weight) return;
    setSets([...sets, setInput]);
    setSetInput({ reps: "", weight: "", type: "normal" });
  };

  const handleAddExercise = () => {
    if (!exercise || sets.length === 0) return;
    const newExercise = { name: exercise, sets: sets };
    setSessionExercises([...sessionExercises, newExercise]);
    setExercise("");
    setSets([]);
  };

  const handleSaveSession = () => {
    if (!sessionDate || !sessionName || sessionExercises.length === 0) return;

    const newSession = {
      date: sessionDate,
      name: sessionName,
      muscleGroup,
      exercises: sessionExercises,
    };

    const updatedLogs = {
      ...logs,
      [sessionDate]: [...(logs[sessionDate] || []), newSession],
    };

    setLogs(updatedLogs);
    setSessionName("");
    setMuscleGroup("");
    setExercise("");
    setSets([]);
    setSessionExercises([]);
  };

  const getPRs = () => {
    const prs = {};
    for (const date in logs) {
      logs[date].forEach((session) => {
        session.exercises.forEach((ex) => {
          ex.sets.forEach((set) => {
            if (!prs[ex.name] || parseFloat(set.weight) > parseFloat(prs[ex.name])) {
              prs[ex.name] = set.weight;
            }
          });
        });
      });
    }
    return prs;
  };

  const PRs = getPRs();

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h2 className="text-3xl font-bold text-center mb-6 text-purple-400">
        🏋️ Log Your Workout Session
      </h2>

      <div className="bg-zinc-900 p-6 rounded-xl shadow-md border border-zinc-700 space-y-4">
        <div className="flex flex-col md:flex-row md:space-x-4">
          <input
            type="text"
            placeholder="📝 Session Name"
            className="input"
            value={sessionName}
            onChange={(e) => setSessionName(e.target.value)}
          />
          <input
            type="text"
            placeholder="💪 Muscle Group"
            className="input"
            value={muscleGroup}
            onChange={(e) => setMuscleGroup(e.target.value)}
          />
          <input
            type="date"
            className="input"
            value={sessionDate}
            onChange={(e) => setSessionDate(e.target.value)}
          />
        </div>

        <div className="flex flex-col md:flex-row md:space-x-4">
          <input
            type="text"
            placeholder="🏋️ Exercise"
            className="input"
            value={exercise}
            onChange={(e) => setExercise(e.target.value)}
          />
          <input
            type="number"
            placeholder="🔢 Reps"
            className="input"
            value={setInput.reps}
            onChange={(e) => setSetInput({ ...setInput, reps: e.target.value })}
          />
          <input
            type="number"
            placeholder="🏋️‍♂️ Weight (kg)"
            className="input"
            value={setInput.weight}
            onChange={(e) => setSetInput({ ...setInput, weight: e.target.value })}
          />
          <select
            className="input"
            value={setInput.type}
            onChange={(e) => setSetInput({ ...setInput, type: e.target.value })}
          >
            <option value="normal">Normal</option>
            <option value="drop">Drop</option>
            <option value="warmup">Warmup</option>
          </select>
          <button className="btn" onClick={handleAddSet}>+ Set</button>
        </div>

        {sets.length > 0 && (
          <div className="text-sm text-gray-400">
            <strong>Current Sets:</strong>{" "}
            {sets.map((set, index) => (
              <span key={index}>
                {set.reps} reps x {set.weight} kg ({set.type}){index < sets.length - 1 ? ", " : ""}
              </span>
            ))}
          </div>
        )}

        <button className="btn mt-2" onClick={handleAddExercise}>+ Add Exercise</button>

        {sessionExercises.length > 0 && (
          <div className="mt-4 text-sm text-gray-300">
            <strong>Session Exercises:</strong>
            <ul>
              {sessionExercises.map((ex, index) => (
                <li key={index}>
                  {ex.name} – {ex.sets.length} sets
                </li>
              ))}
            </ul>
          </div>
        )}

        <button className="btn mt-4 bg-green-600 hover:bg-green-700" onClick={handleSaveSession}>
          ✅ Save Workout Session
        </button>
      </div>

      {/* ✅ Replaced old calendar with CalendarCustom */}
      <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-700 shadow mb-8 mt-10">
        <h3 className="text-xl font-bold text-purple-400 mb-3">📅 Calendar</h3>
        <CalendarCustom logs={logs} sessionDate={sessionDate} setSessionDate={setSessionDate} />
      </div>

      {/* Workout history table remains unchanged */}
      <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-700 shadow">
        <h3 className="text-xl font-bold text-purple-400 mb-3">📊 Workout History</h3>
        {Object.keys(logs).length === 0 ? (
          <p className="text-gray-400">No sessions logged yet.</p>
        ) : (
          Object.keys(logs)
            .sort((a, b) => new Date(b) - new Date(a))
            .map((date) => (
              <div key={date} className="mb-4">
                <h4 className="font-semibold text-purple-300">{date}</h4>
                {logs[date].map((session, index) => (
                  <div key={index} className="ml-4">
                    <p className="text-yellow-300">{session.name} ({session.muscleGroup})</p>
                    <ul className="list-disc ml-6 text-gray-300">
                      {session.exercises.map((ex, i) => (
                        <li key={i}>
                          {ex.name}: {ex.sets.map((set, s) => (
                            <span key={s}>
                              {set.reps}x{set.weight}kg ({set.type})
                              {s < ex.sets.length - 1 ? ", " : ""}
                            </span>
                          ))}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ))
        )}
      </div>

      {/* Personal Records (PRs) */}
      <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-700 shadow mt-6">
        <h3 className="text-xl font-bold text-purple-400 mb-3">🏅 Personal Records</h3>
        {Object.keys(PRs).length === 0 ? (
          <p className="text-gray-400">No PRs yet.</p>
        ) : (
          <ul className="list-disc ml-6 text-gray-300">
            {Object.entries(PRs).map(([exercise, weight], index) => (
              <li key={index}>{exercise}: {weight} kg</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default WorkoutLogger;
