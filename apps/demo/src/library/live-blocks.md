A Markdown note can hold running components. They read and write the note's own properties, so the text, the controls and the Properties panel always agree.

## Hover to preview, click to save

```solid id="rating"
const [rating, setRating] = nox.useProperty("rating");
<div class="flex gap-1" onPointerLeave={setRating.cancel}>
  <Repeat count={5}>
    {i => (
      <button
        type="button"
        class="cursor-pointer border-0 bg-transparent p-0"
        aria-label={`Rate ${i + 1} out of 5`}
        onPointerEnter={() => setRating.preview(i + 1)}
        onClick={() => setRating(rating.shared() === i + 1 ? null : i + 1)}
      >
        <Icon
          icon={Icons.Star}
          size={26}
          class={(rating() ?? 0) > i ? "fill-amber-400 text-amber-400" : "text-fg-faint"}
        />
      </button>
    )}
  </Repeat>
</div>
```

The saved rating is **{{rating}}**. It changes when you click, not when you hover.

## Drag to preview, release to save

```solid id="progress"
const [progress, setProgress] = nox.useProperty("progress");
<label class="flex items-center gap-3 text-sm">
  Progress
  <input
    type="range" min="0" max="100" class="w-56"
    value={progress() ?? 0}
    onInput={event => setProgress.preview(event.currentTarget.valueAsNumber)}
    onChange={setProgress.commit}
  />
</label>
```

`ProgressBar` below comes from the component library. Edit it once and every note that uses it changes.

```solid id="bar"
<ProgressBar value={properties.progress} />
```

Click **Edit** on any block to change its code. See [[Welcome to Nox]] for more to try.
