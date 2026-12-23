import { useCallback, useEffect, useState } from "react";
import type { GazeListener } from "webgazer";

import webgazerSession from "./webgazer-session.ts";

type Status = "idle" | "loading" | "running" | "paused" | "error";

interface State {
  readonly status: Status;
  // Empty unless starting or using WebGazer failed.
  readonly errorMessage: string;
}

interface WebGazerControls extends State {
  readonly start: () => void;
  readonly togglePause: () => void;
  readonly resetCalibration: () => void;
}

function withStatus(status: Status): State {
  return { errorMessage: "", status };
}

function failed(error: unknown): State {
  if (error instanceof Error) {
    return { errorMessage: error.message, status: "error" };
  }
  return { errorMessage: String(error), status: "error" };
}

// Pauses or resumes predictions and returns the new status.
async function toggle(status: Status): Promise<Status> {
  if (status === "running") {
    webgazerSession.pause();
    return "paused";
  }
  if (status === "paused") {
    await webgazerSession.resume();
    return "running";
  }
  return status;
}

function useWebGazer(onGaze: GazeListener): WebGazerControls {
  const [state, setState] = useState(withStatus("idle")),
    resetCalibration = useCallback(async () => {
      try {
        await webgazerSession.clearCalibration();
      } catch (error) {
        setState(failed(error));
      }
    }, [setState]),
    start = useCallback(async () => {
      setState(withStatus("loading"));
      try {
        await webgazerSession.start(onGaze);
        setState(withStatus("running"));
      } catch (error) {
        setState(failed(error));
      }
    }, [onGaze, setState]),
    togglePause = useCallback(async () => {
      try {
        setState(withStatus(await toggle(state.status)));
      } catch (error) {
        setState(failed(error));
      }
    }, [state.status, setState]);

  // Turn the camera off when the page unmounts.
  useEffect(() => webgazerSession.stop, []);

  return {
    errorMessage: state.errorMessage,
    resetCalibration,
    start,
    status: state.status,
    togglePause,
  };
}

export default useWebGazer;
