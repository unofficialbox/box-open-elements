export interface CatalogEntry {
  id: string;
  tier: "components" | "patterns";
  category: string;
  tag: string;
}

const c = (category: string, ids: string[], tagPrefix = "box-"): CatalogEntry[] =>
  ids.map(id => ({ id, tier: "components" as const, category, tag: `${tagPrefix}${id}` }));

const p = (category: string, ids: string[], tagPrefix = "box-"): CatalogEntry[] =>
  ids.map(id => ({ id, tier: "patterns" as const, category, tag: `${tagPrefix}${id}` }));

export const catalog: CatalogEntry[] = [
  ...c("Feedback", ["status-icon"]),
  ...c("Collections", ["fact-list", "check-list", "document-list", "result-blocks"]),
  ...p("Runs", ["run-summary"]),
  ...p("Agent Chat", ["agent-workspace"]),
  ...p("Developer Tools", ["call-console"]),
  // Components
  ...c("Actions", ["button", "button-group", "icon-button", "link-button", "menu", "menu-item", "segmented-control", "toolbar"]),
  ...c("Collections", ["card", "carousel", "datalist-item", "resource-row", "draggable-list", "grid-view", "pagination", "table", "thumbnail-card", "tree", "tree-grid"]),
  ...c("Feedback", [
    "alert", "badge", "badgeable", "chip", "due-badge", "empty-state", "error-mask", "help-text", "indicator", "mode-indicator", "nudge", "path", "progress-bar", "progress-ring",
    "progress-steps", "skeleton", "spinner", "toast", "verdict-banner",
  ]),
  ...c("Files", ["drop-zone"]),
  ...c("Output", ["formatted-date", "formatted-duration", "relative-time", "formatted-number", "formatted-file-size", "code-block", "code-file-header"]),
  ...c("Forms", [
    "code-editor",
    "calendar", "category-selector", "checkbox", "checkbox-group", "color-picker", "combobox", "date-field", "dropdown",
    "dual-listbox", "multi-select", "number-input", "radio-group", "range-slider", "rating",
    "fieldset", "pill-cloud", "pill-selector-dropdown", "rich-text-input", "search-field", "select", "slider", "spin-button", "switch",
    "tag-input", "text-area", "text-field", "tile-group", "time-field",
  ]),
  ...c("Identity", ["avatar", "contact-datalist-item", "persona"]),
  ...c("Layout", ["app-shell", "divider", "grid", "nav-sidebar", "section", "sidebar-toggle-button", "split-view"]),
  ...c("Navigation", ["accordion", "breadcrumb", "tabs"]),
  ...c("Overlays", ["command-palette", "context-menu", "dialog", "drawer", "guide-tooltip", "popover", "shortcuts-overlay", "tooltip"]),
  ...c("Visuals", ["illustration"]),

  // Patterns
  ...p("Content Explorer", ["folder-tree", "folder-tree-diff"]),
  { id: "content-explorer", tier: "patterns", category: "Content Explorer", tag: "box-content-explorer" },
  ...p("Content Explorer", ["explorer-breadcrumbs", "explorer-toolbar", "explorer-list", "explorer-table", "explorer-items", "explorer-action-menu"], "box-"),
  { id: "content-picker", tier: "patterns", category: "Content Picker", tag: "box-content-picker" },
  { id: "content-uploader", tier: "patterns", category: "Content Uploader", tag: "box-content-uploader" },
  { id: "content-sidebar", tier: "patterns", category: "Content Sidebar", tag: "box-content-sidebar" },
  { id: "form-wizard", tier: "patterns", category: "Form Wizard", tag: "box-form-wizard" },
  { id: "wizard-summary", tier: "patterns", category: "Form Wizard", tag: "box-wizard-summary" },
  { id: "timeline", tier: "patterns", category: "Timeline", tag: "box-timeline" },
  { id: "diff-viewer", tier: "patterns", category: "Diff", tag: "box-diff-viewer" },
  { id: "compare-view", tier: "patterns", category: "Diff", tag: "box-compare-view" },
  { id: "work-queue", tier: "patterns", category: "Work Queue", tag: "box-work-queue" },
  { id: "workload-board", tier: "patterns", category: "Work Queue", tag: "box-workload-board" },
  { id: "version-list", tier: "patterns", category: "Versions", tag: "box-version-list" },
  { id: "version-graph", tier: "patterns", category: "Versions", tag: "box-version-graph" },
  { id: "lineage-graph", tier: "patterns", category: "Lineage", tag: "box-lineage-graph" },
  { id: "provenance-strip", tier: "patterns", category: "Lineage", tag: "box-provenance-strip" },
  { id: "signature-ceremony", tier: "patterns", category: "Signature", tag: "box-signature-ceremony" },
  { id: "run-trace", tier: "patterns", category: "Runs", tag: "box-run-trace" },
  { id: "trace-waterfall", tier: "patterns", category: "Runs", tag: "box-trace-waterfall" },
  { id: "agent-chat", tier: "patterns", category: "Agent Chat", tag: "box-agent-chat" },
  { id: "audit-log", tier: "patterns", category: "Audit", tag: "box-audit-log" },
  { id: "activity-density", tier: "patterns", category: "Audit", tag: "box-activity-density" },
  { id: "notification-bell", tier: "patterns", category: "Notifications", tag: "box-notification-bell" },
  { id: "notification-inbox", tier: "patterns", category: "Notifications", tag: "box-notification-inbox" },
  ...p("Search", ["filter-bar", "search-results-header", "saved-view-picker"]),
  ...p("Item", ["item-form", "item-details-panel", "bulk-action-bar", "preview-header"]),
  ...p("Metadata", ["metadata-filter-builder", "metadata-inspector"]),
  ...p("Share", ["share-panel", "permission-matrix", "access-stats", "collaborator-avatars", "presence", "invite-collaborators-modal", "unified-share-modal"]),
  ...p("Comments", ["comment-thread"]),
  ...p("Preview", ["annotation-toolbar", "annotation-inspector", "annotation-thread", "preview-element"]),
  ...p("File Request", ["file-request-builder"]),
  ...p("Task", ["task-assignment-panel", "review-queue-item"]),
  ...p("Governance", ["governance-panel", "findings-disclosure"]),
  ...p("Insights", ["metric-card", "chart-panel", "bar-chart", "stacked-bar-chart", "grouped-bar-chart", "scatter-chart", "bubble-chart", "area-chart", "mixed-chart", "pie-chart", "radar-chart", "polar-area-chart", "range-chart", "line-chart", "donut-chart", "box-plot", "distribution-timeline"]),
  ...p("Builders", ["flow-builder", "process-modeler"]),
];

export const titleOf = (id: string): string =>
  id
    .split("-")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
