import React, { useEffect, useState } from "react";
import Calendar from "react-calendar";
import { Link } from "react-router-dom";
import "../styles/TrainGenieCalendar.css";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import { formatLocalDate, parseLocalDate } from "../lib/date";

const muscleGroups = {
  Chest: ["Bench Press", "Incline Bench Press", "Decline Bench Press", "Dumbbell Press", "Cable Fly", "Chest Press Machine", "Push-Ups", "Pec Deck"],
  Back: ["Deadlift", "Pull-Ups", "Chin-Ups", "Lat Pulldown", "Seated Cable Row", "Barbell Row", "T-Bar Row", "Single-Arm Dumbbell Row"],
  Shoulders: ["Overhead Press", "Seated Dumbbell Press", "Arnold Press", "Lateral Raise", "Front Raise", "Rear Delt Fly", "Face Pulls", "Upright Row"],
  Arms: ["Barbell Curl", "Dumbbell Curl", "Hammer Curl", "Preacher Curl", "Skull Crushers", "Tricep Pushdown", "Overhead Tricep Extension", "Close-Grip Bench Press"],
  Legs: ["Back Squat", "Front Squat", "Leg Press", "Walking Lunges", "Romanian Deadlift", "Hamstring Curl", "Leg Extension", "Calf Raise"],
  Core: ["Plank", "Crunches", "Leg Raises", "Russian Twist", "Hanging Knee Raise", "Cable Crunch", "Ab Wheel Rollout", "Mountain Climbers"],
  Glutes: ["Hip Thrust", "Glute Bridge", "Bulgarian Split Squat", "Cable Kickback", "Step-Up", "Sumo Deadlift"],
  Cardio: ["Treadmill Run", "Cycling", "Rowing", "Stair Climber", "Elliptical", "Jump Rope"],
};

function WorkoutLogger() {
  const { token, isAuthenticated, user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState({ totalSessions: 0, totalVolume: 0, personalRecords: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [sessionName, setSessionName] = useState("");
  const [muscleGroup, setMuscleGroup] = useState("");
  const [exercise, setExercise] = useState("");
  const [customExercise, setCustomExercise] = useState("");
  const [sets, setSets] = useState([]);
  const [setInput, setSetInput] = useState({ reps: "", weight: "", type: "normal" });
  const [sessionExercises, setSessionExercises] = useState([]);
  const selectedDateKey = formatLocalDate(selectedDate);

  useEffect(() => {
    async function loadWorkouts() {
      if (!token) {
        setLogs([]);
        setSummary({ totalSessions: 0, totalVolume: 0, personalRecords: {} });
        setError("");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await apiRequest("/workouts", { token });
        setLogs(data.workouts);
        setSummary(data.summary);
        setError("");
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
      }
    }

    loadWorkouts();
  }, [token]);

  const refreshWorkouts = async () => {
    if (!token) {
      setLogs([]);
      setSummary({ totalSessions: 0, totalVolume: 0, personalRecords: {} });
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await apiRequest("/workouts", { token });
      setLogs(data.workouts);
      setSummary(data.summary);
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  const addSet = () => {
    if (!setInput.reps || !setInput.weight) return;
    setSets((prev) => [...prev, { ...setInput }]);
    setSetInput({ reps: "", weight: "", type: "normal" });
  };

  const addExercise = () => {
    const exerciseName = exercise === "__custom__" ? customExercise.trim() : exercise;
    if (!exerciseName || sets.length === 0) return;
    setSessionExercises((prev) => [...prev, { name: exerciseName, sets }]);
    setExercise("");
    setCustomExercise("");
    setSets([]);
  };

  const handleSaveSession = async () => {
    if (!isAuthenticated) {
      setError("Log in to save workouts to your account and load them by date.");
      return;
    }

    if (!sessionName || !muscleGroup || sessionExercises.length === 0) {
      setError("Add a workout name, muscle group, and at least one exercise.");
      return;
    }

    try {
      await apiRequest("/workouts", {
        method: "POST",
        token,
        body: {
          name: sessionName,
          muscleGroup,
          sessionDate: selectedDateKey,
          exercises: sessionExercises,
        },
      });

      setSessionName("");
      setMuscleGroup("");
      setExercise("");
      setSets([]);
      setSessionExercises([]);
      setError("");
      await refreshWorkouts();
    } catch (saveError) {
      setError(saveError.message);
    }
  };

  const deleteSession = async (sessionId) => {
    try {
      await apiRequest(`/workouts/${sessionId}`, {
        method: "DELETE",
        token,
      });
      await refreshWorkouts();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const logsByDate = logs.reduce((acc, session) => {
    if (!acc[session.sessionDate]) {
      acc[session.sessionDate] = [];
    }
    acc[session.sessionDate].push(session);
    return acc;
  }, {});

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 text-white">
      <h2 className="text-3xl font-bold text-center mb-6 text-purple-400">Track Your Workout</h2>

      {!isAuthenticated ? (
        <div className="mb-6 rounded-lg border border-purple-500/30 bg-purple-500/10 p-4 text-zinc-100">
          You can explore the tracker here. <Link to="/login" className="text-purple-300 underline">Log in</Link> to save workouts for each date and load them later.
        </div>
      ) : (
        <div className="mb-6 rounded-lg border border-zinc-700 bg-zinc-900/80 p-4 text-zinc-300">
          Logged in as <span className="text-white font-semibold">{user?.name}</span>. Your workouts are saved by date in the database.
        </div>
      )}

      {error ? (
        <div className="mb-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-red-100">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="bg-zinc-900 p-6 rounded-xl shadow-md border border-zinc-700 space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <input
              type="text"
              placeholder="Workout Name (e.g. Push Day)"
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              className="flex-1 p-2 bg-zinc-800 border border-zinc-700 rounded"
            />
            <input
              type="date"
              value={selectedDateKey}
              onChange={(e) => setSelectedDate(parseLocalDate(e.target.value))}
              className="p-2 bg-zinc-800 border border-zinc-700 rounded"
            />
          </div>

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
                <option key={group} value={group}>
                  {group}
                </option>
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
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              <option value="__custom__">Custom Exercise</option>
            </select>
          </div>

          {exercise === "__custom__" ? (
            <input
              type="text"
              value={customExercise}
              onChange={(e) => setCustomExercise(e.target.value)}
              placeholder="Enter custom exercise name"
              className="w-full p-2 bg-zinc-800 border border-zinc-700 rounded"
            />
          ) : null}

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

          <button onClick={addSet} className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded text-white">
            Add Set
          </button>

          {sets.length > 0 ? (
            <div className="text-sm text-zinc-300">
              <p className="font-semibold mt-2 mb-1">Current exercise sets</p>
              <ul className="list-disc list-inside space-y-1">
                {sets.map((s, i) => (
                  <li key={`${s.reps}-${s.weight}-${i}`}>
                    {s.reps} reps x {s.weight} kg ({s.type})
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <button
            onClick={addExercise}
            className="mt-4 bg-green-600 hover:bg-green-700 px-4 py-2 rounded text-white"
          >
            Add Exercise
          </button>

          {sessionExercises.length > 0 ? (
            <div className="rounded-lg border border-zinc-700 bg-zinc-800 p-4">
              <p className="font-semibold text-purple-300 mb-2">Session preview</p>
              {sessionExercises.map((item, index) => (
                <div key={`${item.name}-${index}`} className="mb-3">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-zinc-400">{item.sets.length} sets added</p>
                </div>
              ))}
            </div>
          ) : null}

          <button
            onClick={handleSaveSession}
            className="mt-4 w-full bg-blue-600 hover:bg-blue-700 py-2 rounded text-white font-semibold"
          >
            Save Session
          </button>
        </div>

        <div className="space-y-6">
          <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-700 shadow">
            <h3 className="text-xl font-bold text-purple-400 mb-3">Calendar</h3>
            <div className="flex justify-center">
              <div className="w-[350px]">
                <Calendar
                  onChange={(value) => setSelectedDate(value)}
                  value={selectedDate}
                  tileClassName={({ date }) => {
                    const formatted = formatLocalDate(date);
                    return logsByDate[formatted] ? "bg-purple-600 text-white rounded-full" : "";
                  }}
                />
              </div>
            </div>
          </div>

          <div className="bg-zinc-900 rounded-xl border border-zinc-700 p-4">
            <h3 className="text-xl font-bold text-purple-400 mb-4">Summary</h3>
            <p className="text-zinc-300 mb-2">Sessions logged: {summary.totalSessions}</p>
            <p className="text-zinc-300 mb-4">Training volume: {summary.totalVolume} kg-reps</p>
            <div className="space-y-2">
              {Object.entries(summary.personalRecords).slice(0, 5).map(([name, weight]) => (
                <div key={name} className="flex justify-between text-sm text-zinc-300">
                  <span>{name}</span>
                  <span>{weight} kg</span>
                </div>
              ))}
              {Object.keys(summary.personalRecords).length === 0 ? (
                <p className="text-sm text-zinc-500">Your personal records will show up here.</p>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <h3 className="text-2xl font-bold text-purple-400 mb-4">Workout History</h3>
        {loading ? (
          <p className="text-zinc-400">Loading workouts...</p>
        ) : logs.length === 0 ? (
          <p className="text-zinc-400">No sessions logged yet.</p>
        ) : (
          Object.entries(logsByDate)
            .sort((a, b) => b[0].localeCompare(a[0]))
            .map(([date, sessions]) => (
              <div key={date} className="mb-6">
                <h4 className="text-lg font-bold text-zinc-200">{date}</h4>
                {sessions.map((session) => (
                  <div key={session.id} className="bg-zinc-800 p-4 mt-2 rounded-lg border border-zinc-700">
                    <h5 className="font-semibold text-purple-300 mb-2">
                      {session.name} ({session.muscleGroup})
                    </h5>
                    {session.exercises.map((ex) => (
                      <div key={ex.id} className="mb-3">
                        <p className="text-sm font-semibold text-white">{ex.name}</p>
                        <ul className="list-disc list-inside ml-4 text-sm text-zinc-400">
                          {ex.sets.map((s) => (
                            <li key={s.id}>
                              {s.reps} reps x {s.weight} kg ({s.type})
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    <button
                      onClick={() => deleteSession(session.id)}
                      className="mt-2 bg-red-600 hover:bg-red-700 px-3 py-1 text-sm rounded text-white"
                    >
                      Delete Session
                    </button>
                  </div>
                ))}
              </div>
            ))
        )}
      </div>
    </div>
  );
}

export default WorkoutLogger;
