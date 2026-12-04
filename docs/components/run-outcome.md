# Run outcome surfaces

`box-verdict-banner` communicates a finished run's outcome. Use `tone="passed"`,
`"retry"`, `"missed"` or `"none"`. Colour is always paired with a glyph, the
glyph's accessible label (`tone-label` overrides it) and an explicit heading.
Set `heading-level` (1–6) to fit the host page outline. `reasons` is a string
array property; plain text is used, never HTML. The `action` slot holds the
primary next action; `secondary-action` holds an optional quieter action. The
actions wrap below the outcome when they would leave its text too narrow. Use
`size="large"` for a more prominent heading without changing its semantic
`heading-level`. A passed/missed heading is announced politely once when the
banner first appears; subsequent rerenders do not repeat it. If the host
already announces the outcome, set `announce="off"` before connecting the
banner to avoid duplicate speech.

```html
<box-verdict-banner tone="passed" heading="Passed: both targets met"
  heading-level="3" size="large" announce="off">
  <box-button slot="action" label="Go live" tone="primary"></box-button>
  <box-button slot="secondary-action" label="Change the load" tone="text"></box-button>
</box-verdict-banner>
```

```ts
import { VerdictBanner } from "@unofficialbox/box-open-elements/verdict-banner";
const banner = document.querySelector("box-verdict-banner") as VerdictBanner;
banner.tone = "missed";
banner.heading = "Missed 1 of 2 targets";
banner.reasons = ["3% of step executions failed; target was below 1%."];
```

## Three outcomes

A practice run has three outcomes. Use the same kind for the run's
`box-status-icon` (and `box-code-file-header` `status`) as for the banner, so
the toolbar and the banner always agree. `verdictToneForStatus(kind)` returns
the matching tone.

| Outcome | `box-status-icon` `kind` | `box-verdict-banner` | Icon label |
| --- | --- | --- | --- |
| Passed | `done` (green tick) | `tone="passed"` | Passed |
| Not passed yet: the code ran but the check wasn't met, so try again | `warning` (amber) | `tone="retry"` | Not passed yet |
| Could not run: a server or sign-in error | `failed` (red) | `tone="missed" announce="assertive"` | Missed, or set `tone-label="Could not run"` |

```html
<box-status-icon kind="done" label="Passed"></box-status-icon>
<box-verdict-banner tone="passed" heading="Passed: the folder was created"></box-verdict-banner>

<box-status-icon kind="warning" label="Not passed yet"></box-status-icon>
<box-verdict-banner tone="retry" heading="Not passed yet: the folder name doesn't match">
  <box-button slot="action" label="Try again"></box-button>
</box-verdict-banner>

<box-status-icon kind="failed" label="Could not run"></box-status-icon>
<box-verdict-banner tone="missed" tone-label="Could not run" announce="assertive"
  heading="Could not run: sign in again">
  <box-button slot="action" label="Sign in"></box-button>
</box-verdict-banner>
```

`retry` is amber (`text-status-text-warning` on a `surface-status-surface-inprogress`
tint) with the warning triangle. It reads as "keep going", not "you broke
something". Keep `missed` for outcomes that genuinely failed.

### Announcements

| `announce` | Channel | Use |
| --- | --- | --- |
| `polite` (default) | the shared `role="status"` live region | Passed and not-passed-yet outcomes |
| `assertive` | the shared `role="alert"` live region | A failure to run at all, which needs attention now |
| `off` | none | The host announces the outcome itself |

`box-mode-indicator` states where the *next* run goes, independently of the
latest run's verdict. `mode="dry"` shows “Dry run”; `mode="live"` shows “Live”.
Set `detail` for the target and `name-prefix` (default “Next run”) for the
accessible name. `interactive` makes the indicator a button that emits
`activate`; the host navigates to its mode-setting UI. It is at least 24px
tall. Initial rendering is silent; subsequent mode changes are announced
politely. `live-stripe` adds a local top stripe for prominent live-mode warning;
page-wide treatment remains a host decision.

```html
<box-mode-indicator mode="dry" detail="simulated Box"
  name-prefix="Next run" interactive></box-mode-indicator>
```

Both components stack or truncate supplementary content inside narrow
containers without hiding the primary outcome/mode text. Use the live docs
examples to check light and dark themes at 320px.
