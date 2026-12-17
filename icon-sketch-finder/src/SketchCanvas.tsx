import type { Dispatch, JSX, PointerEvent, SetStateAction } from "react";
import { useCallback, useEffect, useRef } from "react";

type Point = readonly [number, number];
type Strokes = (readonly Point[])[];

interface SketchCanvasProps {
  readonly strokes: Strokes;
  readonly isEraser: boolean;
  readonly onStrokesChange: Dispatch<SetStateAction<Strokes>>;
}

// One pointer event, with the previous pointer position (`from`) and the current one (`to`).
interface Sample {
  readonly from: Point;
  readonly isEraser: boolean;
  readonly isStart: boolean;
  readonly to: Point;
}

const CANVAS_SIZE = 400,
  // Like Icônes, the eraser and the ink each contribute half the line width to the clipping distance.
  ERASER_RADIUS = 4,
  LAST = -1,
  LINE_WIDTH = 4,
  // Drawn points are at most this far apart, so the eraser can cut a stroke anywhere by dropping points.
  MAX_POINT_GAP = 2,
  MIN_FRAGMENT_LENGTH = 2,
  NO_BUTTONS = 0,
  ORIGIN = 0,
  PATH_END = 1,
  PATH_START = 0,
  STEP = 1;

function toPoint(event: PointerEvent<HTMLCanvasElement>): Point {
  return [event.nativeEvent.offsetX, event.nativeEvent.offsetY];
}

function distance([fromX, fromY]: Point, [toX, toY]: Point): number {
  return Math.hypot(toX - fromX, toY - fromY);
}

// Point at `amount` (0 = `from`, 1 = `to`) along the segment between `from` and `to`.
function interpolate([fromX, fromY]: Point, [toX, toY]: Point, amount: number): Point {
  return [fromX + (toX - fromX) * amount, fromY + (toY - fromY) * amount];
}

// Distance from `point` to the eraser's path between two pointer samples, so fast drags don't skip ink.
function distanceToPath(point: Point, from: Point, to: Point): number {
  const [pointX, pointY] = point,
    [fromX, fromY] = from,
    [toX, toY] = to,
    dot = (pointX - fromX) * (toX - fromX) + (pointY - fromY) * (toY - fromY),
    length = distance(from, to),
    // Closest position on the path (0 = `from`, 1 = `to`). `EPSILON` avoids dividing by 0 when the pointer didn't move.
    position = Math.min(PATH_END, Math.max(PATH_START, dot / Math.max(length * length, Number.EPSILON)));
  return distance(point, interpolate(from, to, position));
}

// Splits a stroke into the runs of points left after removing the erased ones.
function split(stroke: readonly Point[], isErased: (point: Point) => boolean): Strokes {
  const fragments: Point[][] = [];
  let fragment: Point[] = [];
  for (const point of stroke) {
    if (isErased(point)) {
      fragments.push(fragment);
      fragment = [];
    } else {
      fragment.push(point);
    }
  }
  fragments.push(fragment);
  return fragments.filter((piece) => piece.length >= MIN_FRAGMENT_LENGTH);
}

// Sweeps a round eraser from `from` to `to`, cutting strokes where they cross it (like Icônes).
function erase(strokes: Strokes, from: Point, to: Point): Strokes {
  function isErased(point: Point): boolean {
    return distanceToPath(point, from, to) <= ERASER_RADIUS;
  }
  function isHit(stroke: readonly Point[]): boolean {
    return stroke.some((point) => isErased(point));
  }

  // Returning the same array when nothing was hit skips a re-render and doesn't restart the search debounce.
  if (!strokes.some((stroke) => isHit(stroke))) {
    return strokes;
  }
  return strokes.flatMap((stroke) => {
    if (isHit(stroke)) {
      return split(stroke, isErased);
    }
    return [stroke];
  });
}

// Points from `from` (excluded) to `to` (included), at most `MAX_POINT_GAP` apart.
function fill(from: Point, to: Point): Point[] {
  const filled: Point[] = [],
    steps = Math.ceil(distance(from, to) / MAX_POINT_GAP);
  for (let step = STEP; step <= steps; step += STEP) {
    filled.push(interpolate(from, to, step / steps));
  }
  return filled;
}

// Adds `point` to the stroke being drawn (the last one).
function extend(strokes: Strokes, point: Point): Strokes {
  const stroke = strokes.at(LAST) ?? [];
  return [...strokes.slice(ORIGIN, LAST), [...stroke, ...fill(stroke.at(LAST) ?? point, point)]];
}

// Applies one pointer sample: the eraser sweeps from the previous sample, the pen starts or extends a stroke.
function applySample(strokes: Strokes, { from, isEraser, isStart, to }: Sample): Strokes {
  if (isEraser && isStart) {
    return erase(strokes, to, to);
  }
  if (isEraser) {
    return erase(strokes, from, to);
  }
  if (isStart) {
    return [...strokes, [to]];
  }
  return extend(strokes, to);
}

function drawStroke(context: CanvasRenderingContext2D, [start, ...rest]: readonly Point[]): void {
  if (start) {
    context.beginPath();
    context.moveTo(...start);
    // Including `start` again renders single-point strokes as dots.
    for (const point of [start, ...rest]) {
      context.lineTo(...point);
    }
    context.stroke();
  }
}

function draw(canvas: HTMLCanvasElement, strokes: Strokes): void {
  const context = canvas.getContext("2d");
  if (context) {
    context.clearRect(ORIGIN, ORIGIN, CANVAS_SIZE, CANVAS_SIZE);
    context.lineWidth = LINE_WIDTH;
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const stroke of strokes) {
      drawStroke(context, stroke);
    }
  }
}

// Custom cursors defined as theme variables in `index.css`.
function cursorClass(isEraser: boolean): string {
  if (isEraser) {
    return "cursor-kenney-drawing-eraser";
  }
  return "cursor-kenney-drawing-pen";
}

function SketchCanvas({ strokes, isEraser, onStrokesChange }: SketchCanvasProps): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null),
    // Previous pointer sample: the eraser sweeps from there to the current one.
    cursor = useRef<Point>([ORIGIN, ORIGIN]),
    handlePointer = useCallback(
      (event: PointerEvent<HTMLCanvasElement>) => {
        const isStart = event.type === "pointerdown",
          sample: Sample = { from: cursor.current, isEraser, isStart, to: toPoint(event) };
        cursor.current = sample.to;
        if (isStart) {
          // Keep receiving moves even if the pointer leaves the canvas mid-gesture.
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        onStrokesChange((previous) => applySample(previous, sample));
      },
      [isEraser, onStrokesChange],
    ),
    handlePointerMove = useCallback(
      (event: PointerEvent<HTMLCanvasElement>) => {
        // Only draw/erase while a mouse button is held or a pen/finger touches the canvas.
        if (event.buttons !== NO_BUTTONS) {
          handlePointer(event);
        }
      },
      [handlePointer],
    );

  // The canvas is a view of `strokes`: redraw everything whenever they change.
  useEffect(() => {
    if (canvasRef.current) {
      draw(canvasRef.current, strokes);
    }
  }, [strokes]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_SIZE}
      height={CANVAS_SIZE}
      aria-label="Sketch area"
      className={cursorClass(isEraser)}
      onPointerDown={handlePointer}
      onPointerMove={handlePointerMove}
    />
  );
}

export default SketchCanvas;
