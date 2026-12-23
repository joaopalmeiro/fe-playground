// oxlint-disable unicorn/no-null -- `null` means no session has started, as with WebGazer's own state.
import type { GazeListener, WebGazer } from "webgazer";

// WebGazer loads the MediaPipe Face Mesh model files (WASM and data) from this path at runtime.
// The version matches the `@mediapipe/face_mesh` package that WebGazer installs.
const FACE_MESH_SOLUTION_PATH = "https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619";

// WebGazer is a singleton, so this module keeps the one that's running.
let session: WebGazer | null = null;

// WebGazer and TensorFlow.js are about 1.3 MB of JavaScript, so they're only loaded when tracking starts.
async function start(onGaze: GazeListener): Promise<void> {
  const { default: webgazer } = await import("webgazer");
  webgazer.params.faceMeshSolutionPath = FACE_MESH_SOLUTION_PATH;
  // Start each session uncalibrated instead of reusing the calibration stored in IndexedDB.
  await webgazer.saveDataAcrossSessions(false).setGazeListener(onGaze).begin();
  session = webgazer.showVideoPreview(true).showPredictionPoints(true).applyKalmanFilter(true);
}

function pause(): void {
  if (session) {
    session.pause();
  }
}

async function resume(): Promise<void> {
  if (session) {
    await session.resume();
  }
}

// Forgets the clicks and mouse moves WebGazer has learned from so far.
async function clearCalibration(): Promise<void> {
  if (session) {
    await session.clearData();
  }
}

// Turns the camera off and removes the webcam preview and gaze dot that WebGazer adds to the page.
function stop(): void {
  if (session) {
    session.clearGazeListener().stopVideo().end();
    session = null;
  }
}

// oxlint-disable-next-line one-var -- It must come after the functions it groups.
const webgazerSession = { clearCalibration, pause, resume, start, stop };

export default webgazerSession;
