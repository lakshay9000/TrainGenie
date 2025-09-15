import React from "react";
import Typewriter from "typewriter-effect";

function HeroSection() {
  return (
    <div className="relative h-[70vh] w-full overflow-hidden">
      {/* Background */}
      <img
        src="/assets/bg1.jpg" // use any local or public image
        alt="Gym background"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-black opacity-60 z-10" />

      {/* Content */}
      <div className="relative z-20 flex flex-col items-center justify-center h-full text-center text-white px-6">
        <p className="text-xl md:text-2xl text-zinc-300 mb-2 animate-fade-in">
          Welcome to
        </p>
        <div className="text-4xl md:text-6xl font-extrabold drop-shadow-lg h-20">
          <Typewriter
            options={{
              strings: ['TrainGenie'],
              autoStart: true,
              loop: true,
              delay: 75,
              pauseFor: 3000,
            }}
          />
        </div>
        <p className="text-md md:text-lg text-zinc-300 max-w-xl mt-4 animate-fade-in delay-300">
          Your AI-powered fitness tracker to log workouts, monitor calories, and track progress — all in one smart dashboard.
        </p>
      </div>
    </div>
  );
}

export default HeroSection;
