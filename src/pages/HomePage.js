// src/pages/HomePage.js
import React from "react";
import { Carousel } from "react-responsive-carousel";
import "react-responsive-carousel/lib/styles/carousel.min.css";
import "../index.css";
import Typewriter from "typewriter-effect";

// ✅ Import your local images
import img1 from "../assets/gym-01.jpg";
import img2 from "../assets/gym-02.jpg";
import img3 from "../assets/gym-03.jpg";
import img4 from "../assets/gym-04.jpg";
import img5 from "../assets/gym-05.jpg";
import img6 from "../assets/gym-06.jpg";
import img7 from "../assets/gym-07.jpg";
import img8 from "../assets/gym-08.jpg";

// ✅ Define image array
const imageUrls = [img1, img2, img3, img4, img5, img6, img7, img8];

const HomePage = () => {
  return (
    <>
      {/* Carousel Section */}
      <div className="relative h-screen">
        <Carousel
          autoPlay
          infiniteLoop
          interval={4000}
          showThumbs={false}
          showArrows={false}
          showStatus={false}
          transitionTime={1000}
          className="h-screen"
        >
          {imageUrls.map((url, index) => (
            <div key={index} className="h-screen w-full">
              <img
                src={url}
                alt={`Gym ${index + 1}`}
                className="object-cover h-screen w-full"
              />
              <div className="absolute inset-0 bg-black opacity-60 z-10"></div>
            </div>
          ))}
        </Carousel>

        {/* Overlay Content */}
        <div className="absolute top-0 left-0 w-full h-full flex flex-col justify-center items-center text-white text-center z-20 px-6">
          <h1 className="text-5xl md:text-6xl font-extrabold mb-4 animate-fade-in leading-tight">
            <span className="block text-white mb-2">Welcome to</span>
            <span className="text-6xl font-bold">
              <Typewriter
                options={{
                  strings: [
                    `<span style="color: #a855f7;">Train</span><span style="color: #fff;">Genie</span>`,
                  ],
                  autoStart: true,
                  loop: true,
                  delay: 75,
                }}
              />
            </span>
          </h1>
          <p className="text-lg text-zinc-300 max-w-xl mb-6">
            Your smart fitness companion to log workouts, track calories,
            monitor progress, and get AI-powered advice.
          </p>
          <a
            href="/workout"
            className="inline-block bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-full transition duration-300 shadow-md"
          >
            Start Tracking
          </a>
        </div>
      </div>

      {/* Features Section */}
      <div className="bg-zinc-900 text-white py-16 px-6 md:px-16">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">
            Why <span className="text-purple-500">Train</span>
            <span className="text-white">Genie</span>?
          </h2>
          <p className="text-zinc-400 text-lg mb-12">
            Built to empower your fitness journey. Track smarter. Train harder.
            Transform faster.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            {/* Feature 1 */}
            <div className="bg-zinc-800 rounded-lg p-6 shadow-lg hover:shadow-xl transition-all duration-300">
              <h3 className="text-xl font-semibold mb-2 text-purple-400">
                📓 Workout Logging
              </h3>
              <p className="text-zinc-400">
                Track exercises, sets, reps & weight with ease. Visualize your
                training split and stay consistent.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-zinc-800 rounded-lg p-6 shadow-lg hover:shadow-xl transition-all duration-300">
              <h3 className="text-xl font-semibold mb-2 text-purple-400">
                🍎 Calorie Tracker
              </h3>
              <p className="text-zinc-400">
                Monitor your meals and macros — breakfast to dinner. Fuel your
                gains with smart food logging.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-zinc-800 rounded-lg p-6 shadow-lg hover:shadow-xl transition-all duration-300">
              <h3 className="text-xl font-semibold mb-2 text-purple-400">
                🤖 AI Fitness Coach
              </h3>
              <p className="text-zinc-400">
                Ask fitness questions anytime. From bulking tips to recovery
                advice, your AI coach has your back.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default HomePage;
