import { Toggle } from "@base-ui/react/toggle";
import { useDebouncedValue } from "@mantine/hooks";
import type { ComponentProps, JSX } from "react";
import { useCallback, useMemo, useState } from "react";
import { createIndex, match } from "sketch-svg-match";

import IconResults from "./IconResults.tsx";
import icons from "./icons.ts";
import SketchCanvas from "./SketchCanvas.tsx";

type Strokes = ComponentProps<typeof SketchCanvas>["strokes"];

const DEBOUNCE_MS = 300,
  // Source: https://github.com/made-in-common/icones/blob/f907c0edf6c25d0ebcbde7a0454002918b897ed5/src/utils/search-groups.ts#L13-L16
  MIN_SCORE = 0.3,
  RESULTS_LIMIT = 10,
  // Rendered by the Toggle below, which merges its props (`aria-pressed`, `data-pressed`, handlers) into it.
  eraserButton = (
    <button type="button" className="data-pressed:underline">
      Eraser
    </button>
  ),
  index = createIndex(icons);

function App(): JSX.Element {
  const [strokes, setStrokes] = useState<Strokes>([]),
    [isEraser, setIsEraser] = useState(false),
    [debouncedStrokes] = useDebouncedValue(strokes, DEBOUNCE_MS),
    handleClear = useCallback(() => {
      setStrokes([]);
    }, [setStrokes]),
    // Only runs once the sketch settles. An empty sketch returns no matches, so results only show up when there's a sketch.
    matches = useMemo(
      () => match(index, debouncedStrokes, { limit: RESULTS_LIMIT, minScore: MIN_SCORE }),
      [debouncedStrokes],
    );

  return (
    <main>
      <h1>Icon sketch finder</h1>
      <SketchCanvas strokes={strokes} isEraser={isEraser} onStrokesChange={setStrokes} />
      <Toggle pressed={isEraser} onPressedChange={setIsEraser} render={eraserButton} />
      <button type="button" onClick={handleClear}>
        Clear
      </button>
      <IconResults matches={matches} />
    </main>
  );
}

export default App;
