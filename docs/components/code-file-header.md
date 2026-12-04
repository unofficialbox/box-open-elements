# Code file header

`box-code-file-header` is a compact header for a code file. It shows a language icon, the file name, a run status and actions. Use it above any editor, including Monaco, or in `box-code-editor`'s `header` slot.

```html
<box-code-file-header file-name="createFolder.ts" status="warning" status-label="Not passed yet">
  <box-button slot="actions" tone="neutral" size="small" label="Connect"></box-button>
  <box-button slot="actions" size="small" label="Run"></box-button>
</box-code-file-header>
```

## API

| Attribute / property | Type | Description |
| --- | --- | --- |
| `file-name` / `fileName` | string | File name. It truncates with an ellipsis and keeps the full name in `title`. |
| `language` / `language` | string | Language id or extension (`ts`, `javascript`, `.py`, `bash`). It picks the icon and its accessible label. When unset, it is inferred from the `file-name` extension. Unknown languages show the generic `file-code` glyph labelled "Code". |
| `status` / `status` | `StatusKind` | `done`, `warning`, `failed`, `active`, `pending`, … Aliases such as `pass`, `error` and `running` are accepted. Omit it for no status. |
| `status-label` / `statusLabel` | string | Words shown beside the status icon. Defaults to the kind's label ("Done", "Failed"). |
| `overflow` / `overflow` | `"none"` \| `"menu"` | `menu` moves actions into a "More actions" menu when the header is narrower than 20rem. Defaults to `none`. |

| Slot | Description |
| --- | --- |
| `actions` | Buttons on the right, such as Connect and Run. They never shrink or get clipped. |

Parts: `header`, `file`, `language-icon`, `file-name`, `status`, `status-icon`, `status-label`, `actions`, `more-button`.

## Layout

- The file name gives way first. The icon, status and actions keep their size.
- Below 28rem the status words become visually hidden. The icon stays, and the label is still read by screen readers.
- Actions stay visible at every width by default. With `overflow="menu"`, below 20rem they move behind a "More actions" disclosure button. It has `aria-expanded` and `aria-controls`. Opening it focuses the first action. Escape, choosing an action or clicking outside closes it, and focus returns to the button.

## Accessibility

- The language icon has `role="img"` and an `aria-label` from `labelForLanguage()`, for example "JavaScript".
- Status is always an icon plus words, never colour alone. The glyph is decorative.
- Status changes are announced politely as "file name: status label". The first render isn't announced.

## Status and outcomes

Use the same `StatusKind` here as the run's `box-status-icon` and `box-verdict-banner`. See [run outcome](./run-outcome.md#three-outcomes) for how the kinds map to verdict tones.
