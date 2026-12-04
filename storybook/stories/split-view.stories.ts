import type { StoryModule } from "../metadata.js";

const splitView: StoryModule = {
  title: "Components/Layout/Split View",
  meta: {
    id: "split-view",
    tag: "box-split-view",
    shortDescription: "A two-pane layout with optional pointer and keyboard resizing.",
    docsDescription:
      "Slot primary content into `primary`, secondary content in the default slot, `ratio` plus `resizable` for the split. **Master-detail is a composition, not a split-view API**: put a `box-table` (controlled selection built in) or list in the primary pane, a detail surface (`box-item-details-panel`, `box-empty-state` before anything is selected, `box-skeleton` while it loads) in the secondary, and wire `selection-changed` to the detail — selection lives in the list, where it belongs. For narrow containers opt in with `collapse=\"auto\"`: the primary pane takes the full width and the secondary becomes a slide-over shown while you set `detail-open` (typically on selection). Escape asks via `detail-dismissed` and does not close anything itself — the host owns the state.",
    sourceSnippet: `<box-split-view label="Master detail" ratio="0.4" resizable></box-split-view>`,
    referenceRows: [
      { kind: "attribute", name: "label", type: "string", description: "Accessible split view label." },
      { kind: "attribute", name: "ratio", type: "number", description: "Primary pane ratio from 0.2 to 0.8." },
      { kind: "attribute", name: "resizable", type: "boolean", description: "Shows a focusable separator: Left/Right move 1%, Shift moves 10%, Home/End reach 20%/80%." },
      { kind: "attribute", name: "collapse", type: '"auto"', description: "Collapses to master-detail when the container narrows past 640px." },
      { kind: "attribute", name: "detail-open", type: "boolean", description: "Host-controlled: shows the secondary pane as a slide-over while collapsed." },
      { kind: "event", name: "detail-dismissed", type: "CustomEvent", description: "Escape asked to close the slide-over — clear detail-open to comply." },
      { kind: "attribute", name: "collapsed", type: '"primary" | "secondary"', description: "Collapses that pane to a rail: its content is inert and the separator hides. Yields to collapse=\"auto\" below 640px without being cleared." },
      { kind: "attribute", name: "sized-pane", type: '"primary" | "secondary"', description: "Sizes that pane in px instead of the primary-pane ratio." },
      { kind: "attribute", name: "size", type: "number", description: "Width of the sized pane in px, within min-size and max-size." },
      { kind: "attribute", name: "min-size", type: "number", description: "Smallest width of the sized pane in px (default 180)." },
      { kind: "attribute", name: "max-size", type: "number", description: "Largest width of the sized pane in px (unbounded by default)." },
      { kind: "attribute", name: "min-other", type: "number", description: "Smallest width the other pane may shrink to in px (default 180), held as the window shrinks." },
      { kind: "attribute", name: "default-size", type: "number", description: "Where Enter on the separator resets the sized pane; defaults to the authored size." },
      { kind: "attribute", name: "persist-key", type: "string", description: "Remembers size (or ratio) and collapsed state in localStorage. Storage errors are ignored." },
      { kind: "property", name: "toggleCollapsed(pane?)", type: "() => void", description: "Collapses or expands a pane (the sized pane, else secondary) and emits collapsed-changed. Wire box-sidebar-toggle-button's toggle here." },
      { kind: "slot", name: "primary", description: "Primary pane content." },
      { kind: "slot", name: "default", description: "Secondary pane content." },
      { kind: "slot", name: "rail", description: "Content of the rail shown for a collapsed pane; replaces the default expand button." },
      { kind: "event", name: "ratio-changed", type: "CustomEvent", description: "Emitted when the separator changes the ratio." },
      { kind: "event", name: "size-changed", type: "CustomEvent", description: "detail { size, source } — the separator changed a pixel-sized pane." },
      { kind: "event", name: "collapsed-changed", type: "CustomEvent", description: "detail { collapsed, source } — the rail, toggleCollapsed() or a persisted state changed the collapsed pane." },
    ],
  },
  variants: [
    {
      name: "Default",
      html: `<box-split-view label="Master detail" ratio="0.4" resizable>
  <box-grid-view slot="primary" label="Files" value="123" items='[{"value":"123","label":"Quarterly Plan.pdf","meta":"PDF · 2.1 MB","icon":"P"},{"value":"124","label":"Brand Guidelines.pdf","meta":"PDF · 5.4 MB","icon":"P"},{"value":"42","label":"Marketing","meta":"Folder · 18 items","icon":"M"}]'></box-grid-view>
  <box-item-details-panel heading="Quarterly Plan.pdf" eyebrow="PDF · 2.4 MB" owner='{"name":"Morgan Lee","description":"Enterprise Admin"}' meta='[{"label":"Modified","value":"Jul 10, 2026"},{"label":"Status","value":"Shared"}]'></box-item-details-panel>
</box-split-view>`,
    },
    {
      name: "Details pane",
      html: `<box-split-view label="Editor" resizable sized-pane="secondary" size="360" min-size="260" max-size="720" min-other="420" style="height:16rem">
  <div slot="primary" style="padding:0.75rem">Editor</div>
  <section id="story-details-pane" aria-label="Details" style="padding:0.75rem">Network · Box Mount</section>
</box-split-view>`,
    },
    {
      name: "Collapsed to a rail",
      html: `<box-split-view label="Editor" resizable sized-pane="secondary" size="360" collapsed="secondary" style="height:16rem">
  <div slot="primary" style="padding:0.75rem">Editor</div>
  <section aria-label="Details" style="padding:0.75rem">Network · Box Mount</section>
</box-split-view>`,
    },
  ],
};

export default splitView;
