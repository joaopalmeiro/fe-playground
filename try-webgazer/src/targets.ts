interface Target {
  readonly id: string;
  readonly label: string;
  // Position and color.
  readonly className: string;
}

// The top-left corner stays empty because WebGazer places its webcam preview there.
const targets: readonly Target[] = [
  { className: "top-[55%] left-[6%] bg-rose-500", id: "red", label: "Red" },
  { className: "top-[12%] left-[42%] bg-sky-500", id: "blue", label: "Blue" },
  { className: "bottom-[8%] right-[12%] bg-emerald-500", id: "green", label: "Green" },
];

export default targets;
