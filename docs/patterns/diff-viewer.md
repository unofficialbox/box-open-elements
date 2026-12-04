# Diff viewer

`box-diff-viewer` compares two texts line by line, with word-level `<del>`/`<ins>` marks on changed lines. Use `mode="split"` (default, side by side) or `mode="inline"` (unified).

```html
<box-diff-viewer heading="Your code vs a working solution"
  before-label="Your code" after-label="Solution" language="javascript"></box-diff-viewer>
```

```ts
const diff = document.querySelector("box-diff-viewer");
diff.beforeText = learnerCode;
diff.afterText = solutionCode;
```

## Syntax colouring

Set `language` to colour code on both sides, in both modes:

| `language` | Aliases |
| --- | --- |
| `javascript` | `js`, `jsx`, `mjs`, `cjs` |
| `typescript` | `ts`, `tsx` |
| `go` | `golang` |
| `json` | `jsonc` |
| `plain` (default) | `text`, or any other value |

- **Same colours as the editor.** The diff uses `box-code-editor`'s Lezer parsers and its `--boe-code-*` properties (`--boe-code-keyword`, `--boe-code-string`, `--boe-code-comment`, `--boe-code-number`, `--boe-code-function`, …), so a theme that styles the editor styles the diff too.
- **Whole documents.** Each side is parsed as a whole, so a block comment or template string that spans lines stays coloured on every line.
- **Word-level changes stay visible.** Syntax colours sit inside the existing `<del>`/`<ins>` marks. On those tinted marks, each colour is mixed 40% toward the text colour to keep contrast in light and dark. Added runs are also underlined, so they never rely on a hue alone.
- **Lazy.** The highlighter and its parsers load from a separate chunk the first time `language` is set. Until then, and for `plain`, the markup is exactly the uncoloured output, and the diff viewer's entry chunk does not include the highlighter (`bun run bundles:check` verifies this).
- **Optional dependencies.** The parsers come from the CodeMirror packages, which are optional dependencies of the core package. If they aren't installed, the diff stays plain and fully usable.

When colours have been applied, the scrolling region carries `data-highlight="<language>"`.

## Navigation

Previous and Next step through changes. `goToChange(index)` does the same from code and emits `change-focused` with `{ index, total }`.

The position label reads "1 change" or "3 changes" before any navigation, and "Change 2 of 3" after it. The plural comes from `Intl.PluralRules` in the element's language: its closest `lang` attribute, else the document's. To localise the wording, set `labels`:

```ts
diff.labels = {
  changeCount: (total, locale) =>
    `${total} ${new Intl.PluralRules(locale).select(total) === "one" ? "modification" : "modifications"}`,
  changePosition: (position, total) => `Modification ${position} sur ${total}`,
};
```

## Bounded height

Give the rows a maximum height with `--boe-diff-max-height`. The `scroller` part then becomes the scroll container. `goToChange()` scrolls only the rows, so the header and Previous/Next stay visible, and the page doesn't jump.

```css
box-diff-viewer {
  --boe-diff-max-height: 60vh;
}
```

Prefer this over `max-height` with `overflow: auto` on the element itself. If an ancestor or the host does scroll, the header is `position: sticky`, so it stays in view anyway. When the scroller is unbounded, `goToChange()` asks for the least movement (`scrollIntoView({ block: "nearest" })`) rather than centring the row.
