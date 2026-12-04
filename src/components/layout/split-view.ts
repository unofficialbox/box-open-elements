import { BaseElement } from "../../core/index.js";
import { boeMotionDuration, boeMotionEasing } from "../../foundations/motion/index.js";

const DEFAULT_TAG_NAME = "box-split-view";

/** Width of the separator track while it is shown, in px. */
const SEPARATOR_SIZE = 12;
const DEFAULT_RATIO = 0.38;
const DEFAULT_PANE_SIZE = 320;
const DEFAULT_MIN_SIZE = 180;
const DEFAULT_MIN_OTHER = 180;
const MASTER_DETAIL_BREAKPOINT = 640;
const RAIL_TRACK = "var(--box-split-view-rail-size, 2.75rem)";
const STORAGE_PREFIX = "box-split-view:";
const COLUMNS_PROPERTY = "--_boe-split-columns";

const splitViewStyles = `
  :host {
    display: block;
  }

  /* The host's own display would otherwise beat the UA rule for [hidden],
     leaving the element on screen when a host hides it. */
  :host([hidden]) {
    display: none !important;
  }

  [part="split-view"] {
    display: grid;
    grid-template-columns: var(--_boe-split-columns, minmax(180px, 38%) minmax(0, 1fr));
    align-items: stretch;
    height: 100%;
  }

  /* Panes are auto-placed, never pinned to a grid area: hosts restyle
     ::part(split-view) (for example one column that stacks the panes on
     narrow screens) and rely on the visible children flowing into rows. The
     track list always matches the visible children; the rail joins by order. */

  [part="primary"],
  [part="secondary"] {
    min-width: 0;
    min-height: 0;
  }

  /* Panes take programmatic focus only when the default rail expands them. */
  [part="primary"]:focus,
  [part="secondary"]:focus {
    outline: none;
  }

  [part="primary"][data-collapsed],
  [part="secondary"][data-collapsed] {
    display: none;
  }

  [part="rail"] {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 0;
    padding-block: 0.5rem;
    border-inline-start: 1px solid color-mix(in srgb, var(--boe-token-stroke-stroke, #e8e8e8) 82%, transparent);
    background: var(--boe-token-surface-surface-secondary, #fbfbfb);
  }

  [part="rail"][data-pane="primary"] {
    order: -1;
    border-inline-start: 0;
    border-inline-end: 1px solid color-mix(in srgb, var(--boe-token-stroke-stroke, #e8e8e8) 82%, transparent);
  }

  [part="rail"][hidden] {
    display: none;
  }

  [part="rail-button"] {
    appearance: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 2rem;
    block-size: 2rem;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 0.375rem;
    background: transparent;
    color: var(--boe-token-text-text-secondary, #6f6f6f);
    cursor: pointer;
  }

  [part="rail-button"]:hover {
    background: var(--boe-token-surface-surface-hover, #f4f4f4);
    color: var(--boe-token-text-text, #222222);
  }

  [part="rail-button"]:focus-visible {
    outline: 2px solid var(--boe-token-surface-surface-brand, #0061d5);
    outline-offset: 1px;
  }

  [part="rail-button"] svg {
    inline-size: 1rem;
    block-size: 1rem;
  }

  /* The default glyph points the way the pane will open. */
  [part="rail"][data-pane="primary"] [part="rail-button"] svg {
    transform: scaleX(-1);
  }

  [part="separator"] {
    position: relative;
    display: grid;
    place-items: center;
    cursor: col-resize;
    touch-action: none;
  }

  [part="separator"]:focus-visible {
    outline: 2px solid var(--boe-token-surface-surface-brand, #0061d5);
    outline-offset: -2px;
  }

  [part="separator"][hidden] {
    display: none;
  }

  /* While a resizable split is collapsed, the separator holds its (0px)
     column so the track count stays three and the collapse can animate. It
     is invisible, inert to pointers and out of the accessibility tree. */
  [part="separator"][data-placeholder] {
    visibility: hidden;
    pointer-events: none;
  }

  [part="separator"]::before {
    content: "";
    width: 1px;
    height: 100%;
    background: color-mix(in srgb, var(--boe-token-stroke-stroke, #e8e8e8) 82%, transparent);
  }

  /* Only a collapse or expand animates; drags and key steps stay immediate.
     Reduced motion gets the end state without a transition. */
  @media (prefers-reduced-motion: no-preference) {
    [part="split-view"][data-animate] {
      transition: grid-template-columns ${boeMotionDuration.slow} ${boeMotionEasing.standard};
    }
  }

  :host {
    container-type: inline-size;
  }

  /* Master-detail collapse (opt-in via collapse="auto"): when the container
     narrows, the primary pane takes the full width and the secondary pane
     becomes a slide-over that the host opens with detail-open — typically on
     selection — and closes by clearing it (Escape asks via detail-dismissed).
     The slotted content never moves; only the shadow wrapper changes shape. */
  @container (max-width: 640px) {
    :host([collapse="auto"]) [part="split-view"] {
      grid-template-columns: minmax(0, 1fr) !important;
    }

    :host([collapse="auto"]) [part="separator"] {
      display: none;
    }

    :host([collapse="auto"]) [part="secondary"] {
      display: none;
    }

    /* A user collapse yields to master-detail: the primary pane always shows
       and the rail steps aside, so the two modes never fight. The collapsed
       state is kept and returns when the container widens again. */
    :host([collapse="auto"]) [part="primary"][data-collapsed] {
      display: block;
    }

    :host([collapse="auto"]) [part="rail"] {
      display: none;
    }

    :host([collapse="auto"][detail-open]) [part="secondary"] {
      display: block;
      position: fixed;
      inset-block: 0;
      inset-inline-end: 0;
      z-index: 1100;
      width: min(90vw, 26rem);
      overflow: auto;
      background: var(--boe-token-surface-surface, #ffffff);
      border-inline-start: 1px solid var(--boe-token-stroke-stroke, #e8e8e8);
      box-shadow: -12px 0 32px rgb(0 0 0 / 18%);
    }
  }
`;

interface ResizeStyleSession {
  body: HTMLElement;
  owners: Set<SplitView>;
  cursor: string;
  cursorPriority: string;
  userSelect: string;
  userSelectPriority: string;
}

// Multiple pointers may resize separate instances in the same document.
// Restore the shared styles only after the last owner releases them.
const resizeStyleSessions = new WeakMap<HTMLElement, ResizeStyleSession>();

/** One of the two panes. */
export type SplitViewPane = "primary" | "secondary";

/** Which pane is collapsed to a rail; `""` when both panes are expanded. */
export type SplitViewCollapsed = SplitViewPane | "";

/** Detail of `detail-dismissed`: what asked the slide-over to close. */
export interface SplitViewDetailDismissedDetail {
  source: "escape";
}

/** Detail of `ratio-changed`. */
export interface SplitViewRatioChangedDetail {
  ratio: number;
}

/** Detail of `size-changed`: the sized pane's new width in px. */
export interface SplitViewSizeChangedDetail {
  size: number;
  source: "pointer" | "keyboard";
}

/** Detail of `collapsed-changed`. */
export interface SplitViewCollapsedChangedDetail {
  collapsed: SplitViewCollapsed;
  /** `rail` — the default rail's expand button; `api` — `toggleCollapsed()`; `restore` — `persist-key`. */
  source: "rail" | "api" | "restore";
}

interface PersistedState {
  collapsed?: SplitViewCollapsed;
  size?: number;
  ratio?: number;
}

const readNumber = (raw: string | null): number | undefined => {
  if (raw === null || raw.trim() === "") return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
};

const asPane = (raw: string | null): SplitViewPane | "" =>
  raw === "primary" || raw === "secondary" ? raw : "";

export class SplitView extends BaseElement {
  static readonly tagName: string = DEFAULT_TAG_NAME;
  static get observedAttributes(): string[] {
    return [
      "collapse",
      "collapsed",
      "default-size",
      "detail-open",
      "label",
      "max-size",
      "min-other",
      "min-size",
      "persist-key",
      "ratio",
      "resizable",
      "size",
      "sized-pane",
    ];
  }

  private isResizing = false;
  private resizePointerId?: number;
  private resizeStyles: ResizeStyleSession | null = null;
  private splitViewEl!: HTMLElement;
  private primaryEl!: HTMLElement;
  private secondaryEl!: HTMLElement;
  private separatorEl!: HTMLElement;
  private railEl!: HTMLElement;
  private railButtonEl!: HTMLButtonElement;
  private resizeObserver: ResizeObserver | null = null;
  private renderedCollapsed: SplitViewCollapsed | null = null;
  private animateTimer: ReturnType<typeof setTimeout> | undefined;
  /** The `size` authored before any interaction: Enter's reset target when no `default-size`. */
  private authoredSize: number | undefined;
  private restoredKey = "";
  private persistedSnapshot = "";
  private restoring = false;

  get label(): string {
    return this.getAttribute("label") ?? "Split View";
  }

  set label(value: string) {
    this.setAttribute("label", value);
  }

  get ratio(): number {
    const raw = Number(this.getAttribute("ratio") ?? String(DEFAULT_RATIO));
    if (!Number.isFinite(raw)) {
      return DEFAULT_RATIO;
    }
    return Math.max(0.2, Math.min(0.8, raw));
  }

  set ratio(value: number) {
    this.setAttribute("ratio", String(value));
  }

  get resizable(): boolean {
    return this.hasAttribute("resizable");
  }

  set resizable(value: boolean) {
    this.toggleAttribute("resizable", value);
  }

  /** "auto" collapses to master-detail when the container narrows. */
  get collapse(): string {
    return this.getAttribute("collapse") ?? "";
  }

  set collapse(value: string) {
    if (value) {
      this.setAttribute("collapse", value);
    } else {
      this.removeAttribute("collapse");
    }
  }

  /**
   * Host-controlled: whether the secondary pane shows as a slide-over while
   * collapsed. The host sets it on selection and clears it on
   * `detail-dismissed` — selection state stays where it lives, in the list.
   */
  get detailOpen(): boolean {
    return this.hasAttribute("detail-open");
  }

  set detailOpen(value: boolean) {
    this.toggleAttribute("detail-open", Boolean(value));
  }

  /**
   * The pane a person has collapsed to a rail, or `""`. Independent of
   * `collapse="auto"`: below the master-detail breakpoint the automatic layout
   * wins and this state waits until the container widens again.
   */
  get collapsed(): SplitViewCollapsed {
    return asPane(this.getAttribute("collapsed"));
  }

  set collapsed(value: SplitViewCollapsed | null | undefined) {
    const pane = asPane(value ?? null);
    if (pane) {
      this.setAttribute("collapsed", pane);
    } else {
      this.removeAttribute("collapsed");
    }
  }

  /**
   * Opts one pane into pixel sizing. Without it the split is a ratio of the
   * primary pane, exactly as before.
   */
  get sizedPane(): SplitViewPane | "" {
    return asPane(this.getAttribute("sized-pane"));
  }

  set sizedPane(value: SplitViewPane | "" | null | undefined) {
    const pane = asPane(value ?? null);
    if (pane) {
      this.setAttribute("sized-pane", pane);
    } else {
      this.removeAttribute("sized-pane");
    }
  }

  /** Smallest width of the sized pane, in px. */
  get minSize(): number {
    return Math.max(0, readNumber(this.getAttribute("min-size")) ?? DEFAULT_MIN_SIZE);
  }

  set minSize(value: number) {
    this.setAttribute("min-size", String(value));
  }

  /** Largest width of the sized pane, in px. `Infinity` when unset. */
  get maxSize(): number {
    const raw = readNumber(this.getAttribute("max-size"));
    return raw === undefined ? Number.POSITIVE_INFINITY : Math.max(this.minSize, raw);
  }

  set maxSize(value: number) {
    if (Number.isFinite(value)) {
      this.setAttribute("max-size", String(value));
    } else {
      this.removeAttribute("max-size");
    }
  }

  /** Smallest width the other pane may shrink to, in px. Wins over `min-size` in a tight container. */
  get minOther(): number {
    return Math.max(0, readNumber(this.getAttribute("min-other")) ?? DEFAULT_MIN_OTHER);
  }

  set minOther(value: number) {
    this.setAttribute("min-other", String(value));
  }

  /** Where Enter on the separator resets to, in px. Falls back to the authored `size`. */
  get defaultSize(): number {
    return this.clampToLimits(
      readNumber(this.getAttribute("default-size")) ?? this.authoredSize ?? DEFAULT_PANE_SIZE,
    );
  }

  set defaultSize(value: number) {
    this.setAttribute("default-size", String(value));
  }

  /** Requested width of the sized pane in px, within `min-size`/`max-size`. */
  get size(): number {
    const raw = readNumber(this.getAttribute("size"));
    return raw === undefined ? this.defaultSize : this.clampToLimits(raw);
  }

  set size(value: number) {
    this.setAttribute("size", String(value));
  }

  /**
   * Remembers size (or ratio) and collapsed state in `localStorage` under this
   * key. Storage failures — blocked in some embedded iframes — are ignored.
   */
  get persistKey(): string {
    return this.getAttribute("persist-key") ?? "";
  }

  set persistKey(value: string) {
    if (value) {
      this.setAttribute("persist-key", value);
    } else {
      this.removeAttribute("persist-key");
    }
  }

  /**
   * Collapse `pane` to a rail, or expand it when it is already collapsed, and
   * announce the change with `collapsed-changed`. Wire a
   * `box-sidebar-toggle-button`'s `toggle` event here.
   */
  toggleCollapsed(pane: SplitViewPane = this.sizedPane || "secondary"): void {
    this.setCollapsedFromUser(this.collapsed === pane ? "" : pane, "api");
  }

  /** The sized pane's width as laid out now: `size` capped so the other pane keeps `min-other`. */
  private get effectiveSize(): number {
    return Math.max(0, Math.min(this.size, this.availableSize ?? Number.POSITIVE_INFINITY));
  }

  /** Room the sized pane may take without squeezing the other below `min-other`; undefined before layout. */
  private get availableSize(): number | undefined {
    const width = this.getBoundingClientRect().width;
    if (!width) return undefined;
    return Math.max(0, width - this.minOther - (this.resizable ? SEPARATOR_SIZE : 0));
  }

  private get effectiveMaxSize(): number {
    return Math.min(this.maxSize, this.availableSize ?? Number.POSITIVE_INFINITY);
  }

  private clampToLimits(value: number): number {
    return Math.round(Math.max(this.minSize, Math.min(this.maxSize, value)));
  }

  private isMasterDetail(): boolean {
    return this.collapse === "auto" && this.offsetWidth <= MASTER_DETAIL_BREAKPOINT;
  }

  private canResize(): boolean {
    return this.resizable && !this.collapsed && !this.isMasterDetail();
  }

  private setRatioFromResize(nextRatio: number): void {
    const clamped = Math.max(0.2, Math.min(0.8, nextRatio));
    const previous = this.ratio;
    if (previous === clamped) {
      return;
    }

    this.setAttribute("ratio", String(clamped));
    this.dispatchEvent(
      new CustomEvent<SplitViewRatioChangedDetail>("ratio-changed", {
        bubbles: true,
        composed: true,
        detail: { ratio: clamped },
      }),
    );
    if (this.isRendered) {
      this.update();
    }
  }

  private setSizeFromResize(nextSize: number, source: SplitViewSizeChangedDetail["source"]): void {
    // A tight container may leave less room than min-size; the other pane's
    // floor wins, so the stored size never exceeds what fits.
    const ceiling = Math.max(this.minSize, this.effectiveMaxSize);
    const clamped = Math.round(Math.max(this.minSize, Math.min(ceiling, nextSize)));
    if (clamped === this.size) {
      return;
    }

    this.setAttribute("size", String(clamped));
    this.dispatchEvent(
      new CustomEvent<SplitViewSizeChangedDetail>("size-changed", {
        bubbles: true,
        composed: true,
        detail: { size: clamped, source },
      }),
    );
  }

  private setCollapsedFromUser(next: SplitViewCollapsed, source: SplitViewCollapsedChangedDetail["source"]): void {
    if (next === this.collapsed) return;
    this.collapsed = next;
    this.dispatchEvent(
      new CustomEvent<SplitViewCollapsedChangedDetail>("collapsed-changed", {
        bubbles: true,
        composed: true,
        detail: { collapsed: next, source },
      }),
    );
  }

  private ownsPointer(pointerId?: number): boolean {
    return this.resizePointerId === undefined || pointerId === undefined || pointerId === this.resizePointerId;
  }

  private stopResize(pointerId?: number): void {
    if (!this.isResizing || !this.ownsPointer(pointerId)) return;
    const capturedId = this.resizePointerId;
    const previous = this.resizeStyles;
    this.isResizing = false;
    this.resizePointerId = undefined;
    this.resizeStyles = null;
    if (capturedId !== undefined && this.separatorEl.hasPointerCapture?.(capturedId)) {
      this.separatorEl.releasePointerCapture(capturedId);
    }
    if (previous) previous.owners.delete(this);
    if (previous && previous.owners.size === 0) {
      resizeStyleSessions.delete(previous.body);
      const style = previous.body.style;
      if (style.cursor === "col-resize" && !style.getPropertyPriority("cursor")) style.setProperty("cursor", previous.cursor, previous.cursorPriority);
      if (style.userSelect === "none" && !style.getPropertyPriority("user-select")) style.setProperty("user-select", previous.userSelect, previous.userSelectPriority);
    }
  }

  connectedCallback(): void {
    if (!this.isRendered) {
      this.authoredSize = readNumber(this.getAttribute("size"));
    }
    super.connectedCallback();
    if (!this.resizeObserver && typeof ResizeObserver !== "undefined") {
      // Keeps aria-valuemax/valuenow honest as the window resizes and
      // re-evaluates inertness when collapse="auto" crosses its breakpoint.
      this.resizeObserver = new ResizeObserver(() => this.update());
      this.resizeObserver.observe(this);
    }
  }

  disconnectedCallback(): void {
    this.stopResize();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    clearTimeout(this.animateTimer);
    super.disconnectedCallback?.();
  }

  private storageKey(): string {
    return `${STORAGE_PREFIX}${this.persistKey}`;
  }

  private snapshot(): string {
    const state: PersistedState = { collapsed: this.collapsed };
    if (this.sizedPane) {
      if (this.hasAttribute("size")) state.size = this.size;
    } else if (this.hasAttribute("ratio")) {
      state.ratio = this.ratio;
    }
    return JSON.stringify(state);
  }

  private restorePersisted(): void {
    this.restoredKey = this.persistKey;
    let raw: string | null = null;
    try {
      raw = globalThis.localStorage?.getItem(this.storageKey()) ?? null;
    } catch {
      raw = null; // Storage can throw in sandboxed iframes; fall back to authored state.
    }
    let state: PersistedState = {};
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : {};
      if (parsed && typeof parsed === "object") state = parsed as PersistedState;
    } catch {
      state = {};
    }

    const previousCollapsed = this.collapsed;
    this.restoring = true;
    try {
      if (typeof state.size === "number" && Number.isFinite(state.size)) this.setAttribute("size", String(state.size));
      if (typeof state.ratio === "number" && Number.isFinite(state.ratio)) this.setAttribute("ratio", String(state.ratio));
      if (state.collapsed !== undefined) this.collapsed = asPane(state.collapsed);
    } finally {
      this.restoring = false;
    }
    this.persistedSnapshot = this.snapshot();
    if (this.collapsed !== previousCollapsed) {
      this.dispatchEvent(
        new CustomEvent<SplitViewCollapsedChangedDetail>("collapsed-changed", {
          bubbles: true,
          composed: true,
          detail: { collapsed: this.collapsed, source: "restore" },
        }),
      );
    }
  }

  private persist(): void {
    const next = this.snapshot();
    if (next === this.persistedSnapshot) return;
    this.persistedSnapshot = next;
    try {
      globalThis.localStorage?.setItem(this.storageKey(), next);
    } catch {
      // Quota or a blocked storage partition: the layout still works, it just isn't remembered.
    }
  }

  protected renderTemplate(): void {
    if (!this.shadowRoot) {
      return;
    }

    this.shadowRoot.innerHTML = `
      <style>${splitViewStyles}</style>
      <section part="split-view">
        <div part="primary" id="primary-pane">
          <slot name="primary"></slot>
        </div>
        <div part="separator" role="separator" aria-orientation="vertical" aria-label="Resize panels" aria-controls="primary-pane" aria-valuemin="20" aria-valuemax="80" hidden></div>
        <div part="secondary" id="secondary-pane">
          <slot></slot>
        </div>
        <div part="rail" hidden>
          <slot name="rail">
            <button type="button" part="rail-button" aria-expanded="false" aria-label="Expand panel">
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </slot>
        </div>
      </section>
    `;
    this.splitViewEl = this.shadowRoot.querySelector('[part="split-view"]')!;
    this.primaryEl = this.shadowRoot.querySelector('[part="primary"]')!;
    this.secondaryEl = this.shadowRoot.querySelector('[part="secondary"]')!;
    this.separatorEl = this.shadowRoot.querySelector('[part="separator"]')!;
    this.railEl = this.shadowRoot.querySelector('[part="rail"]')!;
    this.railButtonEl = this.shadowRoot.querySelector('[part="rail-button"]')!;
  }

  protected setupListeners(): void {
    // Escape inside the collapsed slide-over asks the host to close it; the
    // host owns detail-open, so this only asks.
    this.addEventListener("keydown", event => {
      const keyboardEvent = event as KeyboardEvent;
      if (keyboardEvent.key !== "Escape" || !this.detailOpen || this.collapse !== "auto") {
        return;
      }
      // The slide-over only exists under the 640px container query; on a wide
      // container the secondary pane is an ordinary pane and Escape means
      // nothing. Mirror the CSS condition rather than emitting a phantom ask.
      if (this.offsetWidth > MASTER_DETAIL_BREAKPOINT) {
        return;
      }
      keyboardEvent.preventDefault();
      this.dispatchEvent(
        new CustomEvent<SplitViewDetailDismissedDetail>("detail-dismissed", {
          bubbles: true,
          composed: true,
          detail: { source: "escape" },
        }),
      );
    });

    this.railButtonEl.addEventListener("click", () => {
      const pane = this.collapsed;
      if (!pane) return;
      this.setCollapsedFromUser("", "rail");
      // The rail button disappears with the rail; land focus somewhere
      // meaningful instead of dropping it to the document.
      if (!this.separatorEl.hidden) {
        this.separatorEl.focus();
      } else {
        const paneEl = pane === "primary" ? this.primaryEl : this.secondaryEl;
        paneEl.tabIndex = -1;
        paneEl.focus();
      }
    });

    this.separatorEl.addEventListener("keydown", event => {
      const keyboardEvent = event as KeyboardEvent;
      if (!this.canResize()) return;

      if (this.sizedPane) {
        const step = keyboardEvent.shiftKey ? 50 : 10;
        // Arrows move the separator; that grows a primary pane and shrinks a secondary one.
        const direction = this.sizedPane === "primary" ? 1 : -1;
        const current = this.effectiveSize;
        let nextSize: number;
        switch (keyboardEvent.key) {
          case "ArrowLeft": nextSize = current - step * direction; break;
          case "ArrowRight": nextSize = current + step * direction; break;
          case "Home": nextSize = this.minSize; break;
          case "End": nextSize = this.effectiveMaxSize; break;
          case "Enter": nextSize = this.defaultSize; break;
          default: return;
        }
        keyboardEvent.preventDefault();
        this.setSizeFromResize(nextSize, "keyboard");
        return;
      }

      const step = keyboardEvent.shiftKey ? 0.1 : 0.01;
      let nextRatio: number;
      switch (keyboardEvent.key) {
        case "ArrowLeft": nextRatio = this.ratio - step; break;
        case "ArrowRight": nextRatio = this.ratio + step; break;
        case "Home": nextRatio = 0.2; break;
        case "End": nextRatio = 0.8; break;
        default: return;
      }
      keyboardEvent.preventDefault();
      this.setRatioFromResize(Math.round(nextRatio * 10000000000) / 10000000000);
    });

    this.separatorEl.addEventListener("pointerdown", event => {
      const pointerEvent = event as PointerEvent;
      if (!this.canResize() || !this.isConnected || this.isResizing) return;
      try { this.separatorEl.setPointerCapture?.(pointerEvent.pointerId); }
      catch { return; } // The pointer can end before capture is acquired.
      const body = this.ownerDocument.body;
      const style = body.style;
      let session = resizeStyleSessions.get(body);
      if (!session) {
        session = { body, owners: new Set(), cursor: style.cursor, cursorPriority: style.getPropertyPriority("cursor"), userSelect: style.userSelect, userSelectPriority: style.getPropertyPriority("user-select") };
        resizeStyleSessions.set(body, session);
        style.setProperty("cursor", "col-resize");
        style.setProperty("user-select", "none");
      }
      session.owners.add(this);
      this.resizeStyles = session;
      this.isResizing = true;
      this.resizePointerId = pointerEvent.pointerId;
    });

    this.separatorEl.addEventListener("pointermove", event => {
      const pointerEvent = event as PointerEvent;
      if (!this.isResizing || !this.ownsPointer(pointerEvent.pointerId)) {
        return;
      }

      const rect = this.getBoundingClientRect();
      if (!rect.width) {
        return;
      }

      if (this.sizedPane) {
        // Keep the pointer centred on the separator track.
        const half = SEPARATOR_SIZE / 2;
        const nextSize = this.sizedPane === "primary"
          ? pointerEvent.clientX - rect.left - half
          : rect.left + rect.width - pointerEvent.clientX - half;
        this.setSizeFromResize(nextSize, "pointer");
        return;
      }

      const nextRatio = Math.max(0.2, Math.min(0.8, (pointerEvent.clientX - rect.left) / rect.width));
      this.setRatioFromResize(nextRatio);
    });

    this.separatorEl.addEventListener("pointerup", event => {
      this.stopResize((event as PointerEvent).pointerId);
    });

    this.separatorEl.addEventListener("lostpointercapture", event => {
      this.stopResize((event as PointerEvent).pointerId);
    });

    this.separatorEl.addEventListener("pointercancel", event => {
      this.stopResize((event as PointerEvent).pointerId);
    });
  }

  /**
   * One track per visible, auto-placed child. A resizable split always has
   * the separator in flow — 12px, or a 0px placeholder while collapsed — so
   * expanding and collapsing interpolate between three-track lists.
   */
  private columns(collapsed: SplitViewCollapsed): string {
    const resizable = this.resizable;
    const join = (first: string, second: string): string =>
      resizable ? `${first} ${collapsed ? "0px" : `${SEPARATOR_SIZE}px`} ${second}` : `${first} ${second}`;
    if (collapsed === "secondary") return join("minmax(0, 1fr)", RAIL_TRACK);
    if (collapsed === "primary") return join(RAIL_TRACK, "minmax(0, 1fr)");
    const sizedPane = this.sizedPane;
    if (sizedPane) {
      // CSS enforces the other pane's floor on every window resize, so the
      // guarantee does not depend on a resize observer firing in time.
      const reserved = this.minOther + (resizable ? SEPARATOR_SIZE : 0);
      const track = `min(${this.size}px, max(0px, calc(100% - ${reserved}px)))`;
      return sizedPane === "secondary" ? join("minmax(0, 1fr)", track) : join(track, "minmax(0, 1fr)");
    }
    return join(`minmax(180px, ${Math.round(this.ratio * 100)}%)`, "minmax(0, 1fr)");
  }

  protected update(): void {
    if (!this.splitViewEl || !this.separatorEl) {
      return;
    }

    if (this.persistKey && this.persistKey !== this.restoredKey) {
      this.restorePersisted();
    }

    const collapsed = this.collapsed;
    const masterDetail = this.isMasterDetail();
    const resizable = this.resizable;
    const separatorShown = resizable && !collapsed;
    if (!separatorShown) this.stopResize();

    if (this.renderedCollapsed !== null && this.renderedCollapsed !== collapsed) {
      this.splitViewEl.toggleAttribute("data-animate", true);
      clearTimeout(this.animateTimer);
      this.animateTimer = setTimeout(() => this.splitViewEl.removeAttribute("data-animate"), 400);
    }
    this.renderedCollapsed = collapsed;

    // Through a custom property: some CSS engines' inline-style setters reject
    // min()/max() inside track lists even where the cascade accepts them.
    this.splitViewEl.style.setProperty(COLUMNS_PROPERTY, this.columns(collapsed));
    this.splitViewEl.setAttribute("aria-label", this.label);

    for (const [pane, el] of [["primary", this.primaryEl], ["secondary", this.secondaryEl]] as const) {
      const isCollapsed = collapsed === pane;
      el.toggleAttribute("data-collapsed", isCollapsed);
      // Master-detail owns visibility below its breakpoint — the primary pane
      // always shows and the secondary opens as a slide-over — so neither may
      // stay inert from a user collapse there.
      el.toggleAttribute("inert", isCollapsed && !masterDetail);
      if (!isCollapsed) el.removeAttribute("tabindex");
    }

    this.railEl.hidden = !collapsed;
    if (collapsed) {
      this.railEl.dataset.pane = collapsed;
      this.railButtonEl.setAttribute("aria-controls", collapsed === "primary" ? "primary-pane" : "secondary-pane");
    } else {
      delete this.railEl.dataset.pane;
      this.railButtonEl.removeAttribute("aria-controls");
    }

    // In flow whenever resizable (a placeholder while collapsed); removed
    // entirely otherwise, as before collapse existed.
    this.separatorEl.hidden = !resizable;
    this.separatorEl.toggleAttribute("data-placeholder", resizable && Boolean(collapsed));
    this.separatorEl.tabIndex = separatorShown ? 0 : -1;
    const sizedPane = this.sizedPane;
    if (sizedPane) {
      const max = this.effectiveMaxSize;
      const now = Math.round(this.effectiveSize);
      this.separatorEl.setAttribute("aria-controls", sizedPane === "primary" ? "primary-pane" : "secondary-pane");
      this.separatorEl.setAttribute("aria-valuemin", String(Math.round(Math.min(this.minSize, max))));
      if (Number.isFinite(max)) {
        this.separatorEl.setAttribute("aria-valuemax", String(Math.round(max)));
      } else {
        this.separatorEl.removeAttribute("aria-valuemax");
      }
      this.separatorEl.setAttribute("aria-valuenow", String(now));
      this.separatorEl.setAttribute("aria-valuetext", `${now} pixels`);
    } else {
      this.separatorEl.setAttribute("aria-controls", "primary-pane");
      this.separatorEl.setAttribute("aria-valuemin", "20");
      this.separatorEl.setAttribute("aria-valuemax", "80");
      this.separatorEl.setAttribute("aria-valuenow", String(Math.round(this.ratio * 100)));
      this.separatorEl.removeAttribute("aria-valuetext");
    }

    if (this.persistKey && !this.restoring) {
      this.persist();
    }
  }
}

SplitView.register();
