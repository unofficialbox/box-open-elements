# Box Brand Reference

This document summarizes the Box brand signals used for the docs site and
component library. Sources are **shipped product assets**, not a Figma file:

| Source | What we take from it |
| --- | --- |
| `@box/blueprint-web-assets` | Design tokens (incl. illustration surfaces) and Blueprint illustration SVGs (Small / Medium / Large / Animated) |
| `box-ui-elements` | Product illustration set (`es/illustration/*`, sized **56** / **140**) and empty-state icons (`src/icons/states/*`) |
| This package | Token registry (`--boe-token-*`), curated illustration keys, and `box-illustration` / `box-empty-state` composition |

## Typography

- Use a clean sans-serif system centered on `Inter` and `Inter Display`.
- Keep hierarchy crisp and product-oriented.
- Avoid warmer editorial/serif baselines when Box mode is active.
- Reserve large type for clear hierarchy, not decorative effect.

## Box Corporate Template (Q3 FY27) alignment

`box-default` follows two sources:

- The **live Box web app** (Blueprint tokens, captured in `docs/audits/box-webapp-reference.data.json`). CI gates on it with zero tolerance.
- The **Box Corporate Template, Q3 FY27** brand guide.

Where they disagree by an imperceptible step, the web app wins, because the components are meant to sit beside real Box UI.

| Role | Brand template (Q3 FY27) | `box-default` | Status |
| --- | --- | --- | --- |
| Box blue: links, primary actions, lines | `#0061D3` | `SurfaceSurfaceBrand` `#0061d5` | Deliberate difference: matches the web app. The 2-step blue delta is not visible, and the webapp audit pins `#0061d5`. |
| Status: pass | `#25C180` | `SurfaceStatusSurfaceSuccess` `#26c281` | Deliberate difference: matches the web app (Δ1 per channel). |
| Status: warning | `#F4B21A` | `SurfaceStatusSurfaceInprogress` `#f5b31b` | Deliberate difference: matches the web app (Δ1 per channel). |
| Status: fail | `#ED3757` | `SurfaceStatusSurfaceError` `#ed3757` | Matches. |
| Standard container outline | `#D0D0D0` | `StrokeStrokeContainer` `#d0d0d0` (semantic `borderContainer`) | Matches. This is a new token, separate from `StrokeStroke` `#e8e8e8`, which stays the field and divider stroke. Dark uses `#454545`. |
| Typeface | Inter Display: headings SemiBold, titles Medium, body Regular | `FontFamilyBase`: `'Inter Display', InterVariable, Inter, …` | Matches. Inter Display comes first, then the web app's InterVariable. |

Status fills are paired with darker text tokens (`TextStatusTextSuccess` `#187657`, `TextStatusTextWarning` `#805600`, `TextStatusTextError` `#b92340`). Use those for status text and icons, not the fills: the fills don't meet 4.5:1 for text on white.

A product that must match the template exactly can register its own tokens on top of `box-default`. They will not pass the webapp audit, and that is expected for a deliberately different system:

```ts
import { applyDesignTokens } from "@unofficialbox/box-open-elements/foundations/tokens";

applyDesignTokens(document.documentElement, {
  SurfaceSurfaceBrand: "#0061d3",
  SurfaceStatusSurfaceSuccess: "#25c180",
  SurfaceStatusSurfaceInprogress: "#f4b21a",
});
```

Re-check this table when a new template ships, and name its version here.

## Fonts

The package ships no font files. `FontFamilyBase` names `Inter Display`, then `InterVariable` and `Inter`, then system fallbacks. So text renders in whichever of those the page provides, and in a system sans-serif otherwise.

**From the network.** Box's own pages load InterVariable from Box's CDN; the docs site uses the same `@font-face`. Any host that can reach a font CDN can do likewise.

**Self-hosted.** LMS and SCORM packages, sandboxed iframes and offline apps often can't load fonts from the network. Inter and Inter Display are released under the SIL Open Font License by the Inter project (rsms.me/inter), so you can ship the files inside your package. Copy the `.woff2` files you need next to your CSS and declare them with relative URLs:

```css
/* fonts.css — shipped inside the package, next to the font files */
@font-face {
  font-family: "Inter Display";
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url("./fonts/InterDisplay-Regular.woff2") format("woff2");
}
@font-face {
  font-family: "Inter Display";
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url("./fonts/InterDisplay-Medium.woff2") format("woff2");
}
@font-face {
  font-family: "Inter Display";
  font-style: normal;
  font-weight: 600;
  font-display: swap;
  src: url("./fonts/InterDisplay-SemiBold.woff2") format("woff2");
}
/* Optional: one variable file covers every weight of Inter. */
@font-face {
  font-family: "InterVariable";
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
  src: url("./fonts/InterVariable.woff2") format("woff2");
}
```

- **Relative URLs** keep working when a SCORM player or LMS serves the package from an unknown path.
- **`font-display: swap`** shows the fallback immediately instead of hiding text while the font loads.
- **Weights:** the brand uses Regular (400) for body text, Medium (500) for titles and SemiBold (600) for headings. Ship only those three, or the one variable file.
- **No font at all:** if fonts can't be bundled, the stack falls back to the system sans-serif and the layout still works. Nothing in the components depends on Inter's metrics.

Shadow DOM does not block inherited fonts. Declaring the faces once in the page stylesheet is enough for every component.

## Color

- Use Box blue as the primary interactive and selected-state color.
- Default surfaces should be white and cool neutral, not beige or parchment.
- Support colors can be broader, but they should not replace Box blue as the primary UI signal.
- Gradients belong on intentional brand surfaces, not routine component chrome.

## Logos

- Use the official Box wordmark.
- Do not recolor or distort the logo.
- Preserve simple, high-contrast placement with adequate whitespace.

## Imagery

Box product UI does **not** use lifestyle photography or multi-hue marketing art
in empty/education moments. Upstream illustrations are **monochrome vector art**
painted with the illustration surface token (Box blue), layered with opacity for
depth.

### Visual rules (from Blueprint + UI Elements)

| Rule | Evidence |
| --- | --- |
| Paint with the illustration token | Blueprint SVGs use `var(--surface-illustration-surface-box-neutral)` (resolves to Box blue `#0061d5`); UI Elements design tokens describe it as the color for illustrations |
| Layer opacity, not extra hues | Typical fills use full / `0.25` / `0.1` opacity of that single surface — not a rainbow palette |
| Size for the moment | UI Elements illustrations are named with **56** (compact) or **140** (hero empty/education); Blueprint groups Small / Medium / Large / Animated |
| Use for empty / education / error interstitials | UI Elements `illustration/*` and `icons/states/*` (e.g. `FolderEmptyState`, `SearchEmptyState`, `ErrorEmptyState`, `UploadEmptyState`) |
| Prefer icons for chrome | Dense toolbars and list rows use iconography; illustrations are for larger empty or onboarding surfaces (see [iconography.md](./iconography.md)) |
| Do not invent photography | No partner/trademark page or UI Elements package ships a photo style for product chrome — stay on vector illustrations |

### Library contract in this repo

| Rule | Detail |
| --- | --- |
| Registry keys | Prefer `resolveDesignIllustration(name)` / `box-illustration` `asset` over one-off SVGs inside feature components |
| Built-in keys | Box default bundle ships `empty-state-folder` and `files-information` (adapted from the UI Elements / Blueprint empty-folder and files motifs) |
| Paint | Illustration fills use `--boe-token-surface-illustration-*` with Box-blue fallbacks |
| Composition | Empty / educational states pair art with `heading` + `message` (`box-illustration`, `box-empty-state`) |

```ts
import { resolveDesignIllustration } from "@unofficialbox/box-open-elements/foundations/tokens";

const markup = resolveDesignIllustration("empty-state-folder");
```

```html
<box-illustration asset="empty-state-folder" heading="Nothing here yet" message="Upload a file to get started."></box-illustration>
```

Expanding the illustration inventory means porting more Blueprint / UI Elements
assets into the design-system registry — not inventing a new art direction.

## Implementation rules

- Box mode should use the `Inter`-style sans stack.
- Box mode should use cool neutral surfaces and Box-blue emphasis.
- Insights components should default to blue-first data-viz semantics.
- The docs-site catalog should display the official Box wordmark rather than an approximation.
- Selected states use Box blue, not black or warm accent fills.
- Product empty states and education moments use registered illustrations + tokens above; do not hardcode alternate illustration palettes in components.
