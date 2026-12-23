declare module "webgazer" {
  // Minimal types for the parts of WebGazer used here. WebGazer does not ship its own type declarations.
  // Source: https://github.com/brownhci/WebGazer/blob/3.5.3/src/index.mjs

  interface GazePrediction {
    // Predicted gaze position in viewport (client) pixels.
    x: number;
    y: number;
    eyeFeatures: unknown;
  }

  // Called on every prediction step. `data` is null when no face is detected.
  // `elapsedTime` is the number of milliseconds since `begin()` was called.
  type GazeListener = (data: GazePrediction | null, elapsedTime: number) => void;

  interface WebGazer {
    params: { faceMeshSolutionPath: string };
    begin: (onFail?: () => void) => Promise<WebGazer>;
    pause: () => WebGazer;
    resume: () => Promise<WebGazer>;
    end: () => WebGazer;
    stopVideo: () => WebGazer;
    clearData: () => Promise<void>;
    setGazeListener: (listener: GazeListener) => WebGazer;
    clearGazeListener: () => WebGazer;
    saveDataAcrossSessions: (value: boolean) => WebGazer;
    showVideoPreview: (value: boolean) => WebGazer;
    showPredictionPoints: (value: boolean) => WebGazer;
    applyKalmanFilter: (value: boolean) => WebGazer;
  }

  const webgazer: WebGazer;

  // oxlint-disable-next-line import/no-named-export -- Types for a third-party module.
  export type { GazeListener, GazePrediction, WebGazer };
  export default webgazer;
}
