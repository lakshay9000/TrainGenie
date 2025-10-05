// src/pages/WorkoutLogger.js
import React, { useState, useEffect } from "react";
import Calendar from "react-calendar";
import "../styles/TrainGenieCalendar.css";

const muscleGroups = {
  Chest: ["Bench Press", "Incline Press", "Cable Fly", "Push-Ups", "Chest Press Machine"],
  Back: ["Pull-Ups", "Deadlift", "Lat Pulldown", "Seated Row", "Barbell Row"],
  Shoulders: ["Overhead Press", "Lateral Raise", "Front Raise", "Arnold Press", "Face Pulls"],
  Arms: ["Bicep Curl", "Hammer Curl", "Tricep Pushdown", "Skull Crushers", "Preacher Curl"],
  Legs: ["Squats", "Lunges", "Leg Press", "Leg Extension", "Hamstring Curl", "Calf Raise"],
  Core: ["Plank", "Crunches", "Leg Raises", "Russian Twist", "Cable Crunch"],
};

function WorkoutLogger() {
  const [logs, setLogs] = useState(() => {
    const saved = localStorage.getItem("traingenie-workout-sessions");
    return saved ? JSON.parse(saved) : {};
  });
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [sessionName, setSessionName] = useState("");
  const [muscleGroup, setMuscleGroup] = useState("");
  const [exercise, setExercise] = useState("");
  const [sets, setSets] = useState([]);
  const [setInput, setSetInput] = useState({ reps: "", weight: "", type: "normal" });
  const [sessionExercises, setSessionExercises] = useState([]);

  useEffect(() => {
    localStorage.setItem("traingenie-workout-sessions", JSON.stringify(logs));
  }, [logs]);

  const addSet = () => {
    if (!setInput.reps || !setInput.weight) return;
    setSets((prev) => [...prev, setInput]);
    setSetInput({ reps: "", weight: "", type: "normal" });
  };

  const addExercise = () => {
    if (!exercise || sets.length === 0) return;
    const newExercise = { name: exercise, sets };
    setSessionExercises((prev) => [...prev, newExercise]);
    setExercise("");
    setSets([]);
  };

  const handleSaveSession = () => {
    const dateKey = selectedDate.toISOString().split("T")[0];
    if (!sessionName || sessionExercises.length === 0) return;

    const newSession = {
      name: sessionName,
      muscleGroup,
      exercises: sessionExercises,
    };

    setLogs((prev) => {
      const updated = { ...prev };
      if (!updated[dateKey]) updated[dateKey] = [];
      if (!Array.isArray(updated[dateKey])) updated[dateKey] = [updated[dateKey]];
      updated[dateKey].push(newSession);
      return updated;
    });

    setSessionName("");
    setMuscleGroup("");
    setExercise("");
    setSets([]);
    setSessionExercises([]);
  };

  const deleteSession = (date, index) => {
    setLogs((prev) => {
      const updated = { ...prev };
      if (Array.isArray(updated[date])) {
        updated[date].splice(index, 1);
        if (updated[date].length === 0) delete updated[date];
      } else {
        delete updated[date];
      }
      return updated;
    });
  };

  // ✅ Fixed getPRs function
  const getPRs = () => {
    const prs = {};
    Object.values(logs).forEach((sessions) => {
      const sessionsArray = Array.isArray(sessions) ? sessions : [sessions];
      sessionsArray.forEach((session) => {
        session.exercises.forEach((ex) => {
          ex.sets.forEach((set) => {
            const weight = parseFloat(set.weight);
            if (!prs[ex.name] || weight > prs[ex.name]) prs[ex.name] = weight;
          });
        });
      });
    });
    return prs;
  };

  const PRs = getPRs();

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 text-white">
      <h2 className="text-3xl font-bold text-center mb-6 text-purple-400">
        🏋️ Track Your Workout
      </h2>

      <div className="bg-zinc-900 p-6 rounded-xl shadow-md border border-zinc-700 space-y-4">
        {/* Date and Session Name */}
        <div className="flex flex-col md:flex-row gap-4">
          <input
            type="text"
            placeholder="Workout Name (e.g. Push Day)"
            value={sessionName}
            onChange={(e) => setSessionName(e.target.value)}
            className="flex-1 p-2 bg-zinc-800 border border-zinc-700 rounded"
          />
        </div>

        {/* Muscle Group + Exercise Dropdowns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <select
            value={muscleGroup}
            onChange={(e) => {
              setMuscleGroup(e.target.value);
              setExercise("");
            }}
            className="p-2 bg-zinc-800 border border-zinc-700 rounded"
          >
            <option value="">Select Muscle Group</option>
            {Object.keys(muscleGroups).map((group) => (
              <option key={group}>{group}</option>
            ))}
          </select>

          <select
            value={exercise}
            onChange={(e) => setExercise(e.target.value)}
            disabled={!muscleGroup}
            className="p-2 bg-zinc-800 border border-zinc-700 rounded"
          >
            <option value="">Select Exercise</option>
            {muscleGroup &&
              muscleGroups[muscleGroup].map((ex) => (
                <option key={ex}>{ex}</option>
              ))}
          </select>
        </div>

        {/* Sets Input */}
        <div className="grid grid-cols-3 gap-4 items-end">
          <input
            type="number"
            placeholder="Reps"
            value={setInput.reps}
            onChange={(e) => setSetInput({ ...setInput, reps: e.target.value })}
            className="p-2 bg-zinc-800 border border-zinc-700 rounded"
          />
          <input
            type="number"
            placeholder="Weight (kg)"
            value={setInput.weight}
            onChange={(e) => setSetInput({ ...setInput, weight: e.target.value })}
            className="p-2 bg-zinc-800 border border-zinc-700 rounded"
          />
          <select
            value={setInput.type}
            onChange={(e) => setSetInput({ ...setInput, type: e.target.value })}
            className="p-2 bg-zinc-800 border border-zinc-700 rounded"
          >
            <option value="normal">Normal</option>
            <option value="drop">Drop Set</option>
            <option value="super">Super Set</option>
          </select>
        </div>

        <button
          onClick={addSet}
          className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded text-white"
        >
          ➕ Add Set
        </button>

        {sets.length > 0 && (
          <div className="text-sm text-zinc-300">
            <p className="font-semibold mt-2 mb-1">Sets:</p>
            <ul className="list-disc list-inside space-y-1">
              {sets.map((s, i) => (
                <li key={i}>
                  {s.reps} reps × {s.weight} kg ({s.type})
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          onClick={addExercise}
          className="mt-4 bg-green-600 hover:bg-green-700 px-4 py-2 rounded text-white"
        >
          ➕ Add Exercise
        </button>

        <button
          onClick={handleSaveSession}
          className="mt-4 w-full bg-blue-600 hover:bg-blue-700 py-2 rounded text-white font-semibold"
        >
          ✅ Save Session
        </button>
      </div>

      {/* Calendar */}
      <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-700 shadow mt-10">
        <h3 className="text-xl font-bold text-purple-400 mb-3">📅 Calendar</h3>
        <div className="flex justify-center">
          <div className="w-[350px]">
            <Calendar
              onChange={(value) => setSelectedDate(value)}
              value={selectedDate}
              tileClassName={({ date }) => {
                const formatted = date.toISOString().split("T")[0];
                return logs[formatted]
                  ? "bg-purple-600 text-white rounded-full"
                  : "";
              }}
            />
          </div>
        </div>
      </div>

      {/* Workout History */}
      <div className="mt-10">
        <h3 className="text-2xl font-bold text-purple-400 mb-4">📜 Workout History</h3>
        {Object.keys(logs).length === 0 ? (
          <p className="text-zinc-400">No sessions logged yet.</p>
        ) : (
          Object.entries(logs)
            .sort((a, b) => b[0].localeCompare(a[0]))
            .map(([date, sessions]) => {
              const sessionsArray = Array.isArray(sessions) ? sessions : [sessions];
              return (
                <div key={date} className="mb-6">
                  <h4 className="text-lg font-bold text-zinc-200">{date}</h4>
                  {sessionsArray.map((session, i) => (
                    <div
                      key={i}
                      className="bg-zinc-800 p-4 mt-2 rounded-lg border border-zinc-700"
                    >
                      <h5 className="font-semibold text-purple-300 mb-2">
                        {session.name} ({session.muscleGroup})
                      </h5>
                      {session.exercises.map((ex, j) => (
                        <div key={j} className="mb-3">
                          <p className="text-sm font-semibold text-white">
                            {ex.name}
                          </p>
                          <ul className="list-disc list-inside ml-4 text-sm text-zinc-400">
                            {ex.sets.map((s, k) => (
                              <li key={k}>
                                {s.reps} reps × {s.weight} kg ({s.type})
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      <button
                        onClick={() => deleteSession(date, i)}
                        className="mt-2 bg-red-600 hover:bg-red-700 px-3 py-1 text-sm rounded text-white"
                      >
                        🗑 Delete Session
                      </button>
                    </div>
                  ))}
                </div>
              );
            })
        )}
      </div>
    </div>
  );
}

export default WorkoutLogger;
