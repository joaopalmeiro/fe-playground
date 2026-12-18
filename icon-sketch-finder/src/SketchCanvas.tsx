import { distance, pointToSegmentDistance } from "@tscircuit/math-utils";
import { interpolateObject } from "d3-interpolate";
import type { Dispatch, JSX, PointerEvent, SetStateAction } from "react";
import { useCallback, useEffect, useRef } from "react";

// Same shape as `StrokePoint` in `sketch-svg-match` and `Point` in `@tscircuit/math-utils`.
interface Point {
  readonly x: number;
  readonly y: number;
}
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
  // Fixes the on-screen size in CSS pixels, while `draw` sizes the bitmap for the screen's pixel density.
  CANVAS_STYLE = { height: CANVAS_SIZE, width: CANVAS_SIZE },
  LAST = -1,
  // Source: https://github.com/made-in-common/icones/blob/f907c0edf6c25d0ebcbde7a0454002918b897ed5/src/components/SketchPad.vue#L120
  LINE_WIDTH = 4,
  // Source: https://github.com/made-in-common/icones/blob/f907c0edf6c25d0ebcbde7a0454002918b897ed5/src/components/SketchPad.vue#L243
  MAX_PIXEL_RATIO = 2,
  // Drawn points are at most this far apart, so the eraser can cut a stroke anywhere by dropping points.
  MAX_POINT_GAP = 2,
  MIN_FRAGMENT_LENGTH = 2,
  ORIGIN = 0,
  // `PointerEvent.buttons` while the left mouse button, a pen tip, or a finger is pressed.
  PRESSED = 1,
  STEP = 1;

// Like Icônes, the eraser and the ink each contribute half the line width to the clipping distance.
// oxlint-disable-next-line one-var -- `sort-vars` would place it before `LINE_WIDTH` in the list above, before it's defined.
const ERASER_RADIUS = LINE_WIDTH;

function toPoint(event: PointerEvent<HTMLCanvasElement>): Point {
  return { x: event.nativeEvent.offsetX, y: event.nativeEvent.offsetY };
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
  // Distance to the eraser's path between two pointer samples (not just `to`), so fast drags don't skip ink.
  function isErased(point: Point): boolean {
    return pointToSegmentDistance(point, from, to) <= ERASER_RADIUS;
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
    // A new interpolator per point: d3 returns the same (mutated) object on every call to one interpolator.
    filled.push(interpolateObject(from, to)(step / steps));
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
    context.moveTo(start.x, start.y);
    // Including `start` again renders single-point strokes as dots.
    for (const point of [start, ...rest]) {
      context.lineTo(point.x, point.y);
    }
    context.stroke();
  }
}

// One bitmap pixel per screen pixel keeps strokes sharp on high-density (e.g., Retina) screens.
function fitToPixelRatio(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D): void {
  const pixelSize = Math.round(CANVAS_SIZE * Math.min(globalThis.devicePixelRatio, MAX_PIXEL_RATIO)),
    scale = pixelSize / CANVAS_SIZE;
  // Resizing reallocates (and clears) the bitmap, so only do it when the pixel ratio changed.
  if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
    canvas.width = pixelSize;
    canvas.height = pixelSize;
  }
  // Strokes are in CSS pixels (from `offsetX`/`offsetY`), so scale them up to bitmap pixels.
  context.resetTransform();
  context.scale(scale, scale);
}

function draw(canvas: HTMLCanvasElement, strokes: Strokes): void {
  const context = canvas.getContext("2d");
  if (context) {
    fitToPixelRatio(canvas, context);
    context.clearRect(ORIGIN, ORIGIN, CANVAS_SIZE, CANVAS_SIZE);
    context.lineWidth = LINE_WIDTH;
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const stroke of strokes) {
      drawStroke(context, stroke);
    }
  }
}

function cursorClass(isEraser: boolean): string {
  if (isEraser) {
    return "cursor-kenney-drawing-eraser";
  }
  return "cursor-kenney-drawing-pen";
}

function SketchCanvas({ strokes, isEraser, onStrokesChange }: SketchCanvasProps): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null),
    // Previous pointer sample: the eraser sweeps from there to the current one.
    // https://react.dev/learn/referencing-values-with-refs
    cursor = useRef<Point>({ x: ORIGIN, y: ORIGIN }),
    handlePointer = useCallback(
      (event: PointerEvent<HTMLCanvasElement>) => {
        // Draw only while pressing: hover moves and other mouse buttons are ignored.
        if (event.buttons === PRESSED) {
          const isStart = event.type === "pointerdown",
            sample: Sample = { from: cursor.current, isEraser, isStart, to: toPoint(event) };
          cursor.current = sample.to;
          if (isStart) {
            // Keep receiving moves even if the pointer leaves the canvas mid-gesture.
            event.currentTarget.setPointerCapture(event.pointerId);
          }
          onStrokesChange((previous) => applySample(previous, sample));
        }
      },
      [isEraser, onStrokesChange],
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
      style={CANVAS_STYLE}
      aria-label="Sketch area"
      className={cursorClass(isEraser)}
      onPointerDown={handlePointer}
      onPointerMove={handlePointer}
    />
  );
}

export default SketchCanvas;
