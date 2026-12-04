# Iconography

Named glyph constants and the lazy registry deliberately own separate copies
of SVG strings. Sharing their constants module makes Rollup pull the whole
registry into the entry chunk when both static glyphs and lazy themes are used.
`bun run bundles:check` tests Bun, Vite, and Rollup production splitting; one
named glyph stays in the entry alongside two tiny immediate status assets.

The Box design system adapts an external icon inventory (the `2023-Icon-collection-{blue,white}-svg` source pack). That pack is not vendored into this repo — a contributor with the source pack runs a generator that emits a repo-local manifest.

## Adaptation rules

- Source SVGs are treated as the system of record.
- Icons are generated into a repo-local manifest rather than copied by hand.
- All icon color fills and strokes are normalized to `currentColor`, so the same markup works on light or dark surfaces without maintaining separate blue/white sets.
- SVG ids are prefixed per icon key so repeated usage does not collide in the DOM.
- The generated manifest exposes raw inventory keys plus a small alias layer for package-friendly names such as `search`, `plus`, `gear`, and `folder`.

## Current status in this repo

The generated manifest and its alias layer are vendored at `src/foundations/icons/` (`box-iconography.generated.ts` + `box-iconography.ts`). The built-in themes load that registry only when a named icon is requested, so theme setup does not ship the full icon inventory in the initial chunk. The bundle keeps a few immediate bespoke assets (`info`, `alert`, `folder-shared`, `file-pdf`) because they are not clean one-to-one matches in the source icon pack.

The generator lives at `tools/iconography/generate-box-iconography.ts`. Fixture coverage is under `test/fixtures/iconography/` and `test/tools/iconography-generator.test.ts`. The committed 472-icon manifest stays until someone regenerates from an updated pack.

### Regenerate from a source pack

```bash
# Preferred: env var
BOX_ICONOGRAPHY_SOURCE=/path/to/pack bun run icons:generate

# Or flag
bun run icons:generate -- --source /path/to/pack

# Dry-run (counts + sample keys, no write)
bun run icons:generate -- --source /path/to/pack --dry-run
```

Accepted source layouts:

- `pack/2023-Icon-collection-blue-svg/*.svg` and `pack/2023-Icon-collection-white-svg/*.svg`
- Any directory tree containing `Icon_*_{blue|white}*.svg` files

Output: `src/foundations/icons/box-iconography.generated.ts`,
`src/foundations/icons/glyphs/constants.ts` and its `index.ts` barrel (aliases
and bespoke assets are left alone). Named glyphs import only constants, never
the full generated registry. A theme controller plus named glyph imports keeps
the registry in its lazy chunk; `bun run bundles:check` guards this boundary.

Key allocation: process blue filenames first (sorted), then white; slug from the name segment; on collision append `-2`, `-3`, ….

## Usage

Import a named glyph when the icon is known at build time. This avoids loading the full registry:

```ts
import { iconCloud } from "@unofficialbox/box-open-elements/foundations/icons/glyphs";
```

The generated name is `icon` followed by the key in PascalCase (for example `cloud` becomes `iconCloud`). Bundling this import alone produces under 1 KB of JavaScript; importing the dynamic registry intentionally retains all icon markup. Run `bun run bundles:check` after changing generation or exports.

Icons are resolved through the design-system registry:

```ts
import { resolveDesignIcon } from "@unofficialbox/box-open-elements/foundations/tokens";

const svg = resolveDesignIcon("info");
```

Components treat icon attributes as asset keys into the active design system and fall back to text or built-in rendering when the key is absent.

## Small UI and language glyphs

A second, separate set sits beside the illustrative iconography. These are line glyphs drawn on a 16px grid for 16–20px use. They have a 1.5px stroke with round caps and joins, and they paint with `currentColor`, so they follow text colour in light and dark themes. They are hand-drawn in `src/foundations/icons/ui/index.ts`, not generated, and they never load the lazy registry.

| Group | Names |
| --- | --- |
| Controls | `chevron-up`, `chevron-down`, `chevron-left`, `chevron-right`, `collapse-panel-left`, `collapse-panel-right`, `external-link`, `copy`, `close`, `power`, `play-triangle` |
| Languages and files | `lang-javascript`, `lang-typescript`, `lang-python`, `lang-go`, `lang-json`, `lang-shell`, `file-code` |

The language glyphs are generic letter badges ("JS", "TS", "Py", "Go", braces, a prompt), not the languages' logos.

`box-default` and `box-dark` register every name statically, so they resolve at first paint:

```ts
import { resolveDesignIcon } from "@unofficialbox/box-open-elements/foundations/tokens";

resolveDesignIcon("chevron-down"); // SVG string
```

```html
<box-icon-button label="Collapse details" icon="collapse-panel-right"></box-icon-button>
<box-icon-button label="Run code" icon="play-triangle"></box-icon-button>
<box-icon-button label="Connect" icon="power"></box-icon-button>
```

`power` is the IEC 5010 standby symbol: a broken circle with a vertical stem. In a round icon button, use `play-triangle`, a bare triangle optically centred on the grid. The illustrative `play` and `solid-play` draw their triangle inside a circle, which reads as a circle within a circle.

To show the right glyph for a `language` an editor or code block already takes, use the helpers:

```ts
import {
  iconForLanguage,
  iconNameForLanguage,
  labelForLanguage,
} from "@unofficialbox/box-open-elements/foundations/icons/ui";

iconNameForLanguage("ts");  // "lang-typescript"
iconNameForLanguage(".py"); // "lang-python"
iconNameForLanguage("rust"); // "file-code" — unknown languages get the generic file
labelForLanguage("js");     // "JavaScript", for aria-label
iconForLanguage("go");      // SVG string
```

They accept language ids and file extensions, with or without the dot, in any case (`js`, `jsx`, `mjs`, `typescript`, `tsx`, `py`, `golang`, `jsonc`, `sh`, `bash`, `zsh`). Decorative uses keep the SVG's `aria-hidden="true"`. When the glyph alone identifies the language, label its container with `labelForLanguage()`.
