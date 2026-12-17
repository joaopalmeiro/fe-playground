import { useDebouncedValue } from "@mantine/hooks";
import type { ChangeEvent, ComponentProps, JSX } from "react";
import { useCallback, useMemo, useState } from "react";
import { createIndex, match } from "sketch-svg-match";

import IconResults from "./IconResults.tsx";
import icons from "./icons.ts";
import SketchCanvas from "./SketchCanvas.tsx";

type Strokes = ComponentProps<typeof SketchCanvas>["strokes"];

const DEBOUNCE_MS = 300,
  // Same cutoff as Icônes' sketch search (`SEARCH_MIN_SCORE` in `src/utils/search-groups.ts`).
  MIN_SCORE = 0.3,
  RESULTS_LIMIT = 10,
  index = createIndex(icons);

function App(): JSX.Element {
  const [strokes, setStrokes] = useState<Strokes>([]),
    [isEraser, setIsEraser] = useState(false),
    [debouncedStrokes] = useDebouncedValue(strokes, DEBOUNCE_MS),
    handleClear = useCallback(() => {
      setStrokes([]);
    }, [setStrokes]),
    handleEraserChange = useCallback(
      (event: ChangeEvent<HTMLInputElement>) => {
        setIsEraser(event.target.checked);
      },
      [setIsEraser],
    ),
    // Only runs once the sketch settles. An empty sketch returns no matches, so results only show up when there's a sketch.
    matches = useMemo(
      () => match(index, debouncedStrokes, { limit: RESULTS_LIMIT, minScore: MIN_SCORE }),
      [debouncedStrokes],
    );

  return (
    <main>
      <h1>Icon sketch finder</h1>
      <SketchCanvas strokes={strokes} isEraser={isEraser} onStrokesChange={setStrokes} />
      <label>
        <input type="checkbox" checked={isEraser} onChange={handleEraserChange} />
        Eraser
      </label>
      <button type="button" onClick={handleClear}>
        Clear
      </button>
      <IconResults matches={matches} />
    </main>
  );
}

export default App;
