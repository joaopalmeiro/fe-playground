import type { JSX } from "react";
import { useCallback } from "react";

import Controls from "./Controls.tsx";
import Stats from "./Stats.tsx";
import targets from "./targets.ts";
import TargetSquare from "./TargetSquare.tsx";
import useGazeTracking from "./use-gaze-tracking.ts";
import useWebGazer from "./use-webgazer.ts";

function App(): JSX.Element {
  const { activeTarget, dwell, gaze, onGaze, resetDwell } = useGazeTracking(),
    { errorMessage, resetCalibration, start, status, togglePause } = useWebGazer(onGaze),
    handleReset = useCallback(() => {
      resetCalibration();
      resetDwell();
    }, [resetCalibration, resetDwell]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-neutral-100 text-neutral-900">
      {targets.map((target) => (
        <TargetSquare key={target.id} target={target} isActive={activeTarget === target.id} />
      ))}
      <section className="absolute top-4 right-4 w-80 space-y-3 rounded-lg bg-white p-4 text-sm shadow-md">
        <h1 className="text-lg font-semibold">WebGazer.js demo</h1>
        <p>
          Start the tracker and allow camera access. To calibrate, look at the mouse pointer and click about 5 times on
          each square and in each corner. WebGazer learns from every click and mouse move.
        </p>
        <Controls status={status} onStart={start} onTogglePause={togglePause} onReset={handleReset} />
        <Stats status={status} errorMessage={errorMessage} gaze={gaze} activeTarget={activeTarget} dwell={dwell} />
      </section>
    </main>
  );
}

export default App;
