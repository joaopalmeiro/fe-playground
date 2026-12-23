import { useCallback, useRef, useState } from "react";
import type { GazeListener, GazePrediction } from "webgazer";

interface GazeTracking {
  // Latest prediction. Empty while no face is detected.
  readonly gaze: GazePrediction | null;
  // `data-target` of the square under the predicted gaze point. Empty if there's none.
  readonly activeTarget: string;
  // Accumulated milliseconds of gaze per square.
  readonly dwell: ReadonlyMap<string, number>;
  readonly onGaze: GazeListener;
  readonly resetDwell: () => void;
}

const INITIAL_DWELL: ReadonlyMap<string, number> = new Map(),
  // Gaps longer than this (pauses, lost face) aren't counted as dwell time.
  MAX_STEP_MS = 250,
  NO_DWELL = 0,
  NO_TARGET = "";

function findTarget(gaze: GazePrediction | null): string {
  if (gaze) {
    for (const element of document.elementsFromPoint(gaze.x, gaze.y)) {
      if (element instanceof HTMLElement && element.dataset.target) {
        return element.dataset.target;
      }
    }
  }
  return NO_TARGET;
}

function useGazeTracking(): GazeTracking {
  const [activeTarget, setActiveTarget] = useState(NO_TARGET),
    [dwell, setDwell] = useState(INITIAL_DWELL),
    // oxlint-disable-next-line unicorn/no-null -- WebGazer reports a missing face as null.
    [gaze, setGaze] = useState<GazePrediction | null>(null),
    // Time of the previous prediction step. No step has happened yet.
    lastElapsedRef = useRef(Number.NEGATIVE_INFINITY),
    onGaze = useCallback(
      (data: GazePrediction | null, elapsedTime: number) => {
        const step = elapsedTime - lastElapsedRef.current,
          targetId = findTarget(data);
        lastElapsedRef.current = elapsedTime;
        setGaze(data);
        setActiveTarget(targetId);
        if (targetId && step <= MAX_STEP_MS) {
          setDwell((current) => new Map(current).set(targetId, (current.get(targetId) ?? NO_DWELL) + step));
        }
      },
      [setGaze, setActiveTarget, setDwell],
    ),
    resetDwell = useCallback(() => {
      setDwell(INITIAL_DWELL);
    }, [setDwell]);

  return { activeTarget, dwell, gaze, onGaze, resetDwell };
}

export default useGazeTracking;
