# Code editor

`box-code-editor` is an optional CodeMirror 6 integration. It is deliberately
excluded from the root catalog's runtime exports: import the flat entrypoint.
CodeMirror packages are optional dependencies; deployments that omit optional
dependencies cannot import this component. Other components remain independent.

```ts
import { CodeEditor } from "@unofficialbox/box-open-elements/code-editor";
const editor = document.querySelector("box-code-editor") as CodeEditor;
editor.language = "typescript"; // also go or javascript
editor.value = 'flow().step("Read file");';
editor.completions = [{ label: "step", type: "method" }];
editor.problems = [{ line: 1, col: 1, endCol: 5, message: "Unknown builder", tone: "error" }];
editor.addEventListener("value-changed", event => {
  // Validate and save event.detail.value through your host application.
});
editor.revealLine(1);
editor.selection = { anchor: 0, head: 4 }; // zero-based document offsets
editor.lineAt(7); // { number, from, to }; one-based line, UTF-16 offsets
editor.lineStart(2); // start offset for line 2
editor.bracketColors = true; // or bracket-colors attribute
editor.passKeys = "Mod-Enter Mod-s"; // reserve host shortcuts
```

Edits emit `value-changed` after 200ms without input, flushed on blur and detach.
Programmatic value updates are silent, excluded from typing history, and preserve the editor instance. Use
`setValue(text, { addToHistory: true })` only for an intentional undoable replacement. The
`readonly` property/attribute disables editing. Diagnostics use one-based lines
and columns; stale out-of-document lines are ignored. Previous/Next problem
buttons select and announce diagnostics. Control-Space opens host completions.

## Host integration

`selection-changed` emits `{ anchor, head }` immediately when the cursor or range
changes. Offsets use UTF-16, as JavaScript strings do. A host can select a step in
its visual builder from this event; setting an identical selection does not emit.
Diagnostics can instead supply `{ from, to, message, tone }`; finite offsets are
clamped to the document and take precedence over line/column positions.

```ts
editor.wrap = true; // or the wrap attribute
editor.highlights = [{ from: 20, to: 80 }];
editor.revealLine(3, { center: true, select: false, focus: false });
editor.completionSource = context => ({
  from: context.pos,
  options: [{ label: "load.files", type: "function" }],
});
```

`completionSource` accepts CodeMirror's synchronous or asynchronous
`CompletionSource` contract and overrides the static list until cleared.
`revealLine` selects and focuses the target line by default. Set both
`select: false` and `focus: false` to scroll it into view without changing the
host's selection or keyboard focus. `center: true` centers it; otherwise the
nearest visible position is used. This avoids a selection feedback event when
the host highlights a step from another view.

`highlights` tint all intersected lines and add a left bar. They expose
`::part(highlight)` and `--boe-code-highlight-background`. Hosts update ranges
after document changes; out-of-range offsets are safely clamped.
The left bar also accepts `--boe-code-highlight-bar-color` and
`--boe-code-highlight-bar-width`; set the background to `transparent` for a
bar-only step highlight. The bar remains visible when the highlighted line is
also the active line with `current-line-style="border"`.

```mermaid
flowchart LR
  Builder[Host visual selection] --> Ranges[UTF-16 highlights]
  Builder --> Scroll[revealLine scroll-only]
  Ranges --> Editor[CodeEditor]
  Scroll --> Editor
  Editor --> Cursor[selection-changed]
  Cursor --> Builder
  Editor --> Text[value-changed]
  Text --> Parser[Host parser and diagnostics]
  Parser --> Editor
```

Highlighting, line numbers, folding, search, bracket matching and history use
[CodeMirror's basic setup](https://codemirror.net/examples/basic/). Tab indents;
Escape followed by Tab leaves the editor, following
[CodeMirror's keyboard escape contract](https://codemirror.net/examples/tab/).
The same instruction appears below the editor. Tokens control light/dark
surfaces and highlighting; `--boe-code-editor-height` controls the scroll height.

`bracket-colors` colors parsed `()`, `[]`, and `{}` pairs by nesting depth,
cycling through `--boe-code-bracket-1`, `--boe-code-bracket-2`, and
`--boe-code-bracket-3`; unmatched brackets use
`--boe-code-bracket-unmatched`. Strings and comments are excluded. It is off by
default, and does not draw bracket guides. Choose colors with at least 4.5:1
contrast against the editor surface in both themes. The extension caches its
decorations and recomputes them on document or viewport changes, rather than
on every cursor movement. `pass-keys` accepts space-separated CodeMirror key
names such as `Mod-Enter Mod-s`. Those combinations do not run lower-priority
editor commands; the keydown event still bubbles to the host. The host should
handle and prevent its own browser-default shortcuts.

For a fixed-height host, set `fill-height` on the editor and give its parent a
definite height; the CodeMirror scroller then takes the remaining space after
the component's own chrome. `--boe-code-editor-height: 100%` alone does not
account for the problem bar. `current-line-style="border"` draws thin top and
bottom rules instead of the default fill; `"none"` removes both. When `wrap`
is enabled, continuation lines inherit the source line's leading indentation.
Use `hide-help` and `hide-problems` when the host presents those instructions
and diagnostics elsewhere. These flags hide only the component chrome; the
keyboard escape behavior and diagnostic API remain available. With the problem
toolbar hidden, Escape then Tab uses the browser's normal focus order instead
of targeting a hidden toolbar button.

Hosts can restyle the editor without reaching into its shadow root. Set
`--boe-code-background`, `--boe-code-foreground`,
`--boe-code-gutter-background`, `--boe-code-gutter`,
`--boe-code-gutter-active`, `--boe-code-gutter-border`, `--boe-code-caret`,
`--boe-code-selection`, `--boe-code-font-family`, `--boe-code-font-size`, and
`--boe-code-line-height` on the element. The gutter background defaults to
`--boe-code-background` unless `--boe-code-gutter-background` is set explicitly.
Syntax roles have separate variables:
`--boe-code-control`, `--boe-code-keyword`, `--boe-code-function`,
`--boe-code-type`, `--boe-code-property`, `--boe-code-variable`,
`--boe-code-string`, `--boe-code-number`, `--boe-code-comment`, and
`--boe-code-punctuation`. `--boe-code-comment-style` controls comment italics.
All fall back to the Box tokens when omitted. `lineAt(position)` and
`lineStart(number)` clamp invalid/out-of-range inputs and work before mount.

Search and selection-match backgrounds use `--boe-code-search-match`,
`--boe-code-search-match-selected`,
`--boe-code-search-match-selected-foreground`,
`--boe-code-selection-match`, and `--boe-code-matching-bracket`. Tooltips,
problems, and suggestions share `--boe-code-popup-background`,
`--boe-code-popup-foreground`, `--boe-code-popup-border`,
`--boe-code-popup-selected-background`, and
`--boe-code-popup-selected-foreground`. Line numbers use tabular numerals.

Hosts own parsing, compilation and persistence. The component does not execute
code or infer application-specific diagnostics.

For composed inspector editors, `--boe-code-content-padding`,
`--boe-code-line-number-padding` and `--boe-code-fold-gutter-padding` control
CodeMirror content and the two named gutters independently. Defaults preserve
the ordinary editor spacing; the lint gutter is unaffected. Combine them with
the existing font family, font size, line height and gutter color properties,
and `::part(editor)` for the outer border/radius.

The `header` slot sits above the editor. Put a
[`box-code-file-header`](./code-file-header.md) there for the language icon,
file name, run status and actions. The editor squares off its top corners while
the slot has content, so the two read as one surface.

The fold gutter exports `fold-marker`, `fold-marker-open` and
`fold-marker-closed` parts. Their native text, title and click behavior remain
intact; hosts can style the two states separately, including a visual marker
through `::before`.
