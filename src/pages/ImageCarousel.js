import React, { useEffect, useState } from "react";
import gym1 from "../assets/images/gym-01.jpg";
import gym2 from "../assets/images/gym-02.jpg";
import gym3 from "../assets/images/gym-03.jpg";
import gym4 from "../assets/images/gym-04.jpg";
import gym5 from "../assets/images/gym-05.jpg";
import gym6 from "../assets/images/gym-06.jpg";
import gym7 from "../assets/images/gym-07.jpg";
import gym8 from "../assets/images/gym-08.jpg";

const images = [gym1, gym2, gym3, gym4, gym5, gym6, gym7, gym8];

function ImageCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 3000); // every 3 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full h-[400px] rounded-lg overflow-hidden shadow-xl border border-zinc-800">
      <img
        src={images[currentIndex]}
        alt="Gym"
        className="w-full h-full object-cover transition-opacity duration-700 ease-in-out opacity-80"
      />
      {/* Optional overlay */}
      <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center">
        <h2 className="text-white text-4xl font-bold">Welcome to TrainGenie</h2>
      </div>
    </div>
  );
}

export default ImageCarousel;
