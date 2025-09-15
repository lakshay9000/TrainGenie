import React from "react";

function BottomBar() {
  return (
    <footer className="bg-zinc-900 border-t border-zinc-700 text-center py-4 text-sm text-zinc-400 mt-10">
      © {new Date().getFullYear()} TrainGenie — Built with 💪 and ☕ by Lakshay
    </footer>
  );
}

export default BottomBar;
