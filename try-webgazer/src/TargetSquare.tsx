import type { JSX } from "react";

import type targets from "./targets.ts";

interface TargetSquareProps {
  readonly target: (typeof targets)[number];
  readonly isActive: boolean;
}

function ringClass(isActive: boolean): string {
  if (isActive) {
    return "ring-8 ring-yellow-300";
  }
  return "";
}

// `data-target` is how gaze predictions are matched to a square (see `use-gaze-tracking.ts`).
function TargetSquare({ target, isActive }: TargetSquareProps): JSX.Element {
  return (
    <div
      data-target={target.id}
      className={`absolute flex size-40 items-center justify-center rounded-lg text-xl font-semibold text-white shadow-lg ${target.className} ${ringClass(isActive)}`}
    >
      {target.label}
    </div>
  );
}

export default TargetSquare;
