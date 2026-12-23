import type { JSX } from "react";

import type useWebGazer from "./use-webgazer.ts";

type Status = ReturnType<typeof useWebGazer>["status"];

interface ControlsProps {
  readonly status: Status;
  readonly onStart: () => void;
  readonly onTogglePause: () => void;
  readonly onReset: () => void;
}

const PAUSE_LABELS: Record<Status, string> = {
    error: "Pause",
    idle: "Pause",
    loading: "Pause",
    paused: "Resume",
    running: "Pause",
  },
  START_LABELS: Record<Status, string> = {
    error: "Retry",
    idle: "Start",
    loading: "Loading…",
    paused: "Start",
    running: "Start",
  };

function Controls({ status, onStart, onTogglePause, onReset }: ControlsProps): JSX.Element {
  const canStart = status === "idle" || status === "error",
    isStarted = status === "running" || status === "paused";

  return (
    <div className="flex gap-2">
      <button
        type="button"
        className="rounded bg-neutral-900 px-3 py-1.5 text-white disabled:opacity-40"
        disabled={!canStart}
        onClick={onStart}
      >
        {START_LABELS[status]}
      </button>
      <button
        type="button"
        className="rounded border border-neutral-300 px-3 py-1.5 disabled:opacity-40"
        disabled={!isStarted}
        onClick={onTogglePause}
      >
        {PAUSE_LABELS[status]}
      </button>
      <button
        type="button"
        className="rounded border border-neutral-300 px-3 py-1.5 disabled:opacity-40"
        disabled={!isStarted}
        onClick={onReset}
      >
        Reset
      </button>
    </div>
  );
}

export default Controls;
