import React from "react";
import WorkoutLogger from "../pages/WorkoutLogger";

function WorkoutPage() {
  return (
    <div>
      <h2 className="text-3xl font-bold mb-4 text-center">Track Your Workouts</h2>
      <WorkoutLogger />
    </div>
  );
}

export default WorkoutPage;
