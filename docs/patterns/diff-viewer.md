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
