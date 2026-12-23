export default function ProgressBar(props) {
  const percent = () => Math.min(100, Math.max(0, Number(props.value) || 0));
  return (
    <div class="flex items-center gap-3 text-sm">
      <div
        class="h-2 w-56 overflow-hidden rounded-full bg-field-hover"
        role="progressbar"
        aria-valuenow={percent()}
      >
        <div class="h-full rounded-full bg-accent transition-[width]" style={{ width: `${percent()}%` }} />
      </div>
      <span class="tabular-nums text-fg-muted">{percent()}%</span>
    </div>
  );
}
