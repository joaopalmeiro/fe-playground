import type { JSX } from "react";
import type { GazePrediction } from "webgazer";

import targets from "./targets.ts";

interface StatsProps {
  readonly status: string;
  // Shown instead of the status when not empty.
  readonly errorMessage: string;
  readonly gaze: GazePrediction | null;
  // Empty when the gaze isn't on a square.
  readonly activeTarget: string;
  readonly dwell: ReadonlyMap<string, number>;
}

const EMPTY = "–",
  MS_PER_SECOND = 1000,
  NO_DWELL = 0,
  SECONDS_DIGITS = 1;

function formatGaze(gaze: GazePrediction | null): string {
  if (!gaze) {
    return EMPTY;
  }
  return `${Math.round(gaze.x)}, ${Math.round(gaze.y)}`;
}

function formatSeconds(ms: number): string {
  return `${(ms / MS_PER_SECOND).toFixed(SECONDS_DIGITS)} s`;
}

function Stats({ status, errorMessage, gaze, activeTarget, dwell }: StatsProps): JSX.Element {
  return (
    <dl className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono">
      <dt>Status</dt>
      <dd title={errorMessage}>{errorMessage || status}</dd>
      <dt>Gaze (x, y)</dt>
      <dd>{formatGaze(gaze)}</dd>
      <dt>Looking at</dt>
      <dd>{activeTarget || EMPTY}</dd>
      {targets.map((target) => (
        <div key={target.id} className="contents">
          <dt>{target.label} dwell</dt>
          <dd>{formatSeconds(dwell.get(target.id) ?? NO_DWELL)}</dd>
        </div>
      ))}
    </dl>
  );
}

export default Stats;
