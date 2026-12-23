// Drag the bob, then let go. The settings are remembered on this device.
export default function PendulumLab() {
  const [length, setLength] = nox.useLocalState("length", 1.6);
  const [gravity, setGravity] = nox.useLocalState("gravity", "9.81");
  const [angle, setAngle] = createSignal(0.7);
  let speed = 0;
  let held = false;
  let last = performance.now();
  let svg;

  const bob = () => ({
    x: 200 + Math.sin(angle()) * length() * 100,
    y: 30 + Math.cos(angle()) * length() * 100,
  });
  // Small swings: T = 2π√(L/g).
  const period = () => 2 * Math.PI * Math.sqrt(length() / Number(gravity()));

  function frame(now) {
    const elapsed = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!held) {
      let next = untrack(angle);
      const steps = 8;
      for (let i = 0; i < steps; i++) {
        speed += (-(Number(gravity()) / length()) * Math.sin(next) - 0.08 * speed) * (elapsed / steps);
        next += speed * (elapsed / steps);
      }
      setAngle(next);
    }
    requestAnimationFrame(frame);
  }
  onSettled(() => void requestAnimationFrame(frame));

  function drag(event) {
    if (!held) return;
    const box = svg.getBoundingClientRect();
    const scale = Math.min(box.width / 400, box.height / 270);
    const x = (event.clientX - box.left - box.width / 2) / scale;
    const y = (event.clientY - box.top - (box.height - 270 * scale) / 2) / scale - 30;
    speed = 0;
    setAngle(Math.atan2(x, y));
  }

  return (
    <div class="bg-dots flex h-full min-h-72 flex-col">
      <svg
        ref={(element) => (svg = element)}
        viewBox="0 0 400 270"
        class="min-h-0 w-full flex-1 touch-none"
        role="img"
        aria-label="A swinging pendulum"
        onPointerMove={drag}
        onPointerUp={() => (held = false)}
        onPointerCancel={() => (held = false)}
      >
        <line x1="160" x2="240" y1="30" y2="30" stroke="var(--fg-faint)" stroke-width="3" stroke-linecap="round" />
        <line x1="200" y1="30" x2={bob().x} y2={bob().y} stroke="var(--fg-muted)" stroke-width="1.5" />
        <circle
          cx={bob().x}
          cy={bob().y}
          r="15"
          fill="var(--accent)"
          class="cursor-grab"
          onPointerDown={(event) => {
            held = true;
            svg.setPointerCapture(event.pointerId);
          }}
        />
      </svg>
      <div class="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 p-4 text-[13px]">
        <label class="flex items-center gap-2">
          Length
          <input
            type="range"
            min="0.5"
            max="2"
            step="0.05"
            value={length()}
            onInput={(event) => setLength(event.currentTarget.valueAsNumber)}
          />
          <span class="w-12 tabular-nums text-fg-muted">{length().toFixed(2)} m</span>
        </label>
        <Kit.Segmented
          label="Gravity"
          value={gravity()}
          onChange={setGravity}
          options={[
            { value: "1.62", label: "Moon" },
            { value: "9.81", label: "Earth" },
            { value: "24.79", label: "Jupiter" },
          ]}
        />
        <span class="tabular-nums text-fg-muted">Period {period().toFixed(2)} s</span>
      </div>
    </div>
  );
}
