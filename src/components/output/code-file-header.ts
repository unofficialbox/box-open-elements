import { BaseElement } from "../../core/index.js";
import { FeedbackAnnouncement } from "../../foundations/a11y/announcer.js";
import { boeRadius } from "../../foundations/geometry/index.js";
import { boxUiGlyphs, iconNameForLanguage, labelForLanguage } from "../../foundations/icons/ui/index.js";
import { boeStatusDocumentStyles, boeStatusGlyph, statusLabel, toStatusKind, type StatusKind } from "../../foundations/status/index.js";
import { boeNeutralInteractiveStyles } from "../../foundations/tokens/interaction.js";

const DEFAULT_TAG_NAME = "box-code-file-header";

const codeFileHeaderStyles = `
  :host {
    display: block;
    container-type: inline-size;
    color: var(--boe-token-text-text, #222222);
    font: inherit;
  }

  :host([hidden]) {
    display: none !important;
  }

  [part="header"] {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-block-size: 2.5rem;
    padding-block: 0.25rem;
    padding-inline: 0.75rem 0.5rem;
    background: var(--boe-token-surface-surface-secondary, #fbfbfb);
    border-block-end: 1px solid color-mix(in srgb, var(--boe-token-stroke-stroke, #e8e8e8) 82%, transparent);
    font-size: 0.875rem;
    line-height: 1.25rem;
  }

  /* Identity: icon and name take whatever room the actions leave, and the
     name is the first thing to give way. */
  [part="file"] {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex: 1 1 auto;
    min-inline-size: 0;
  }

  [part="language-icon"] {
    display: inline-flex;
    flex: none;
    color: var(--boe-token-text-text-secondary, #6f6f6f);
    font-size: 1rem;
  }

  [part="language-icon"] svg {
    display: block;
  }

  [part="file-name"] {
    min-inline-size: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
  }

  [part="status"] {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    flex: none;
    color: var(--boe-token-text-text-secondary, #6f6f6f);
  }

  [part="status"][hidden] {
    display: none;
  }

  /* Actions keep their full size at every width. */
  [part="actions"] {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    flex: none;
    margin-inline-start: auto;
  }

  ::slotted([slot="actions"]) {
    flex: none;
  }

  [part="more-button"] {
    display: none;
    appearance: none;
    align-items: center;
    justify-content: center;
    flex: none;
    inline-size: 2rem;
    block-size: 2rem;
    margin-inline-start: auto;
    padding: 0;
    border: 1px solid transparent;
    border-radius: ${boeRadius.control};
    background: transparent;
    color: var(--boe-token-text-text-secondary, #6f6f6f);
    font: inherit;
    cursor: pointer;
  }

  ${boeNeutralInteractiveStyles('[part="more-button"]')}

  ${boeStatusDocumentStyles}

  /* Narrow: the status keeps its icon and accessible label, but its words
     step aside so the file name and actions keep their room. */
  @container (max-width: 28rem) {
    [part="status-label"] {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }

  /* Opt-in overflow menu: below 20rem the actions move into a menu behind a
     "More actions" button rather than squeezing the name to nothing. */
  @container (max-width: 20rem) {
    :host([overflow="menu"]) [part="more-button"] {
      display: inline-flex;
    }

    :host([overflow="menu"]) [part="actions"] {
      display: none;
      position: absolute;
      inset-block-start: calc(100% + 0.25rem);
      inset-inline-end: 0.5rem;
      z-index: 10;
      flex-direction: column;
      align-items: stretch;
      min-inline-size: 10rem;
      padding: 0.375rem;
      border: 1px solid var(--boe-token-stroke-stroke, #e8e8e8);
      border-radius: ${boeRadius.large};
      background: var(--boe-token-surface-surface, #ffffff);
      box-shadow: 0 8px 24px rgb(0 0 0 / 14%);
    }

    :host([overflow="menu"]) [part="actions"][data-open] {
      display: flex;
    }
  }
`;

/**
 * A compact header for a code file: language icon, file name, run status and
 * actions. Place it above any editor (including Monaco), or in
 * `box-code-editor`'s `header` slot.
 *
 * The file name truncates first and actions never shrink. With
 * `overflow="menu"`, actions move into a "More actions" menu when the header
 * is narrower than 20rem.
 */
export class CodeFileHeader extends BaseElement {
  static readonly tagName: string = DEFAULT_TAG_NAME;
  static get observedAttributes(): string[] {
    return ["file-name", "language", "overflow", "status", "status-label"];
  }

  private readonly announcement = new FeedbackAnnouncement();
  private renderedStatus: string | null = null;
  private iconEl!: HTMLElement;
  private nameEl!: HTMLElement;
  private statusEl!: HTMLElement;
  private statusGlyphEl!: HTMLElement;
  private statusLabelEl!: HTMLElement;
  private actionsEl!: HTMLElement;
  private moreButtonEl!: HTMLButtonElement;
  private readonly onDocumentPointerDown = (event: Event): void => {
    if (!event.composedPath().includes(this)) this.closeMenu(false);
  };

  get fileName(): string {
    return this.getAttribute("file-name") ?? "";
  }

  set fileName(value: string) {
    this.setAttribute("file-name", value);
  }

  /** Language id or file extension; picks the icon and its accessible label. Inferred from `file-name` when unset. */
  get language(): string {
    return this.getAttribute("language") ?? "";
  }

  set language(value: string) {
    this.setAttribute("language", value);
  }

  /** A `StatusKind` (`done`, `warning`, `failed`, `active`, …), or `""` for no status. */
  get status(): StatusKind | "" {
    const raw = this.getAttribute("status");
    return raw ? toStatusKind(raw) : "";
  }

  set status(value: StatusKind | "") {
    if (value) {
      this.setAttribute("status", value);
    } else {
      this.removeAttribute("status");
    }
  }

  /** Words for the status, shown beside its icon and announced on change. Defaults to the kind's label. */
  get statusLabel(): string {
    const status = this.status;
    return this.getAttribute("status-label") ?? (status ? statusLabel(status) : "");
  }

  set statusLabel(value: string) {
    this.setAttribute("status-label", value);
  }

  /** `"menu"` moves actions into an overflow menu below 20rem; `"none"` (default) keeps them inline. */
  get overflow(): "menu" | "none" {
    return this.getAttribute("overflow") === "menu" ? "menu" : "none";
  }

  set overflow(value: "menu" | "none") {
    this.setAttribute("overflow", value);
  }

  private get effectiveLanguage(): string {
    if (this.language) return this.language;
    const match = /\.([a-z0-9]+)$/i.exec(this.fileName);
    return match?.[1] ?? "";
  }

  disconnectedCallback(): void {
    this.closeMenu(false);
    this.announcement.reset();
    super.disconnectedCallback();
  }

  private openMenu(): void {
    this.actionsEl.toggleAttribute("data-open", true);
    this.moreButtonEl.setAttribute("aria-expanded", "true");
    this.ownerDocument.addEventListener("pointerdown", this.onDocumentPointerDown, true);
    const first = (this.actionsEl.querySelector("slot") as HTMLSlotElement | null)
      ?.assignedElements({ flatten: true })
      .find(el => el instanceof HTMLElement) as HTMLElement | undefined;
    first?.focus();
  }

  private closeMenu(restoreFocus: boolean): void {
    if (!this.actionsEl?.hasAttribute("data-open")) return;
    this.actionsEl.removeAttribute("data-open");
    this.moreButtonEl.setAttribute("aria-expanded", "false");
    this.ownerDocument.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
    if (restoreFocus) this.moreButtonEl.focus();
  }

  protected renderTemplate(): void {
    if (!this.shadowRoot) return;
    this.shadowRoot.innerHTML = `
      <style>${codeFileHeaderStyles}</style>
      <div part="header">
        <div part="file">
          <span part="language-icon" role="img"></span>
          <span part="file-name"></span>
        </div>
        <span part="status" hidden>
          <span part="status-icon"></span>
          <span part="status-label"></span>
        </span>
        <button type="button" part="more-button" aria-label="More actions" aria-expanded="false" aria-controls="actions">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="3.5" cy="8" r="1.25" fill="currentColor"/><circle cx="8" cy="8" r="1.25" fill="currentColor"/><circle cx="12.5" cy="8" r="1.25" fill="currentColor"/></svg>
        </button>
        <div part="actions" id="actions">
          <slot name="actions"></slot>
        </div>
      </div>
    `;
    this.iconEl = this.shadowRoot.querySelector('[part="language-icon"]')!;
    this.nameEl = this.shadowRoot.querySelector('[part="file-name"]')!;
    this.statusEl = this.shadowRoot.querySelector('[part="status"]')!;
    this.statusGlyphEl = this.shadowRoot.querySelector('[part="status-icon"]')!;
    this.statusLabelEl = this.shadowRoot.querySelector('[part="status-label"]')!;
    this.actionsEl = this.shadowRoot.querySelector('[part="actions"]')!;
    this.moreButtonEl = this.shadowRoot.querySelector('[part="more-button"]')!;
  }

  protected setupListeners(): void {
    this.moreButtonEl.addEventListener("click", () => {
      if (this.actionsEl.hasAttribute("data-open")) {
        this.closeMenu(true);
      } else {
        this.openMenu();
      }
    });
    this.actionsEl.addEventListener("keydown", event => {
      if ((event as KeyboardEvent).key === "Escape" && this.actionsEl.hasAttribute("data-open")) {
        event.preventDefault();
        this.closeMenu(true);
      }
    });
    // Choosing an action closes the menu.
    this.actionsEl.addEventListener("click", event => {
      if (this.actionsEl.hasAttribute("data-open") && event.target !== this.actionsEl) this.closeMenu(true);
    });
  }

  protected update(): void {
    if (!this.nameEl) return;

    const language = this.effectiveLanguage;
    const languageLabel = labelForLanguage(language);
    const glyph = iconNameForLanguage(language);
    if (this.iconEl.dataset.glyph !== glyph) {
      this.iconEl.dataset.glyph = glyph;
      this.iconEl.innerHTML = boxUiGlyphs[glyph];
    }
    this.iconEl.setAttribute("aria-label", languageLabel);
    this.iconEl.title = languageLabel;

    const fileName = this.fileName;
    this.nameEl.textContent = fileName;
    // The full name stays reachable when the ellipsis hides part of it.
    if (fileName) {
      this.nameEl.title = fileName;
    } else {
      this.nameEl.removeAttribute("title");
    }

    const status = this.status;
    const label = this.statusLabel;
    this.statusEl.hidden = !status;
    if (status) {
      if (this.statusGlyphEl.dataset.kind !== status) {
        this.statusGlyphEl.dataset.kind = status;
        this.statusGlyphEl.innerHTML = boeStatusGlyph(status);
      }
      this.statusLabelEl.textContent = label;
    } else {
      delete this.statusGlyphEl.dataset.kind;
      this.statusGlyphEl.innerHTML = "";
      this.statusLabelEl.textContent = "";
    }

    // Announce changes, not the first render: a header that loads with a
    // status should not interrupt.
    const key = status ? `${status}:${label}` : "";
    if (this.renderedStatus !== null && key !== this.renderedStatus && status && label) {
      this.announcement.update(this, fileName ? `${fileName}: ${label}` : label, "polite");
    }
    this.renderedStatus = key;

    if (this.overflow !== "menu") this.closeMenu(false);
  }
}

CodeFileHeader.register();
