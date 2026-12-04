# Dialog confirmation states

`box-dialog` keeps Cancel and Escape available while confirmation is disabled
or waiting on a prerequisite. `confirm-disabled` prevents activation without a
busy state. `confirm-busy` disables confirmation and applies `aria-busy` to the
confirm control; `confirm-busy-label` replaces only that control's text, not the
dialog's accessible heading. Clearing the flags enables confirmation in place.

```ts
import { Dialog } from "@unofficialbox/box-open-elements/dialog";

const dialog = document.querySelector("box-dialog") as Dialog;
dialog.confirmBusy = true;
dialog.confirmBusyLabel = "Waiting for setup";
dialog.show();
await finishSetup();
dialog.confirmBusy = false;
```

React hosts use the same controlled state:

```tsx
import { Dialog } from "@unofficialbox/box-open-elements-react";

<Dialog
  open={open}
  heading="Start deployment?"
  confirmLabel="Start deployment"
  confirmBusy={setupPending}
  confirmBusyLabel="Waiting for setup"
  confirmDisabled={!targetsValid}
  onConfirm={() => startDeployment()}
  onOpenChanged={event => setOpen(event.detail.open)}
/>
```

See the **Waiting for setup** variant in the live Dialog docs for a simulated
prerequisite completing while the dialog remains open.

## Read-only content: one action

For content with nothing to confirm, such as a comparison or a help panel, use
`actions="single"`. The dialog shows one button: the `confirm` part, labelled
by `confirm-label`, which defaults to "Close". It focuses that button when it
opens.

```html
<box-dialog actions="single" size="large" heading="Compare with a working solution">
  <!-- Bound the rows, not the element, so Previous/Next stay in view. -->
  <box-diff-viewer before-label="Your code" after-label="Solution" language="javascript"
    style="--boe-diff-max-height: 60vh"></box-diff-viewer>
</box-dialog>
```

| Way out | Event |
| --- | --- |
| The button | `confirm` |
| Escape | `cancel` |
| Backdrop click | `cancel` |

Every way out also emits `open-changed` with `open: false`, so a host that only
needs to know the dialog closed can listen for that alone. `actions` also
accepts `"acknowledge"` as an alias.

To keep both buttons with different wording, set `cancel-label`:

```html
<box-dialog heading="Discard changes?" confirm-label="Discard" cancel-label="Keep editing"></box-dialog>
```

In React, these are `actions="single"` and `cancelLabel` on `Dialog`.

## Destructive confirmations

Use `confirm-tone="danger"` (property `confirmTone`, including the React
wrapper) for destructive actions. The default is `primary`. Danger uses the
shared danger button colors and initially focuses Cancel, so pressing Enter
cancels. Moving focus to the confirm button deliberately activates it. Busy
and disabled confirmation, Escape and opener focus restoration still work.

```tsx
<Dialog open={open} heading="Delete run?" confirmLabel="Delete"
  confirmTone="danger" onConfirm={deleteRun}
  onOpenChanged={event => setOpen(event.detail.open)} />
```
