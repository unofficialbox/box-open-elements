import { BaseElement } from "../../core/index.js";
import { boeNeutralInteractiveStyles } from "../../foundations/tokens/interaction.js";
import { boeMotionDuration, boeMotionEasing } from "../../foundations/motion/index.js";
import { boeRadius } from "../../foundations/geometry/index.js";

const DEFAULT_TAG_NAME = "box-sidebar-toggle-button";

const sidebarToggleButtonStyles = `
  :host {
    display: inline-block;
    color: inherit;
    font: inherit;
  }

  /* The host's own display would otherwise beat the UA rule for [hidden],
     leaving the element on screen when a host hides it. */
  :host([hidden]) {
    display: none !important;
  }

  [part="button"] {
    appearance: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 2.1rem;
    block-size: 2.1rem;
    padding: 0;
    border: 1px solid color-mix(in srgb, var(--boe-token-stroke-stroke, #e8e8e8) 82%, transparent);
    border-radius: ${boeRadius.control};
    background: var(--boe-token-surface-surface, #ffffff);
    color: var(--boe-token-text-text-secondary, #6f6f6f);
    cursor: pointer;
    transition: background ${boeMotionDuration.interactive} ${boeMotionEasing.standard}, border-color ${boeMotionDuration.interactive} ${boeMotionEasing.standard}, color ${boeMotionDuration.interactive} ${boeMotionEasing.standard};
  }

  [part="button"] svg {
    inline-size: 1.1rem;
    block-size: 1.1rem;
  }

  ${boeNeutralInteractiveStyles('[part="button"]')}

  [part="button"]:hover:not(:disabled) {
    color: var(--boe-token-text-text, #222222);
  }

  /* Point the glyph the way the next activation will move (left sidebar default). */
  [part="button"][data-expanded="false"] svg {
    transform: scaleX(-1);
  }

  /* Right-side sidebar mirrors the direction. */
  [part="button"][data-direction="right"][data-expanded="true"] svg {
    transform: scaleX(-1);
  }

  [part="button"][data-direction="right"][data-expanded="false"] svg {
    transform: none;
  }
`;

/**
 * A disclosure control that expands and collapses a companion `box-nav-sidebar`.
 * It owns only its own `expanded` state and announces changes with a `toggle`
 * event (`detail.expanded`); a host wires that to the sidebar's `collapsed`
 * property. `controls` names the region it operates by ID, resolved in the
 * host's tree and related to the inner button through ARIA element reflection
 * (`ariaControlsElements`), because an `aria-controls` ID cannot cross the
 * shadow boundary.
 */
export class SidebarToggleButton extends BaseElement {
  static readonly tagName: string = DEFAULT_TAG_NAME;
  static get observedAttributes(): string[] {
    return ["controls", "disabled", "expanded", "label", "direction"];
  }

  private buttonEl!: HTMLButtonElement;

  /** Which side the companion sidebar sits on: `left` (default) or `right`. */
  get direction(): string {
    return this.getAttribute("direction") === "right" ? "right" : "left";
  }

  set direction(value: string) {
    this.setAttribute("direction", value);
  }

  get expanded(): boolean {
    // Default to expanded: a sidebar renders open until the user collapses it.
    return !this.hasAttribute("expanded") || this.getAttribute("expanded") !== "false";
  }

  set expanded(value: boolean) {
    this.setAttribute("expanded", value ? "true" : "false");
  }

  get disabled(): boolean {
    return this.hasAttribute("disabled");
  }

  set disabled(value: boolean) {
    this.toggleAttribute("disabled", value);
  }

  get label(): string {
    return this.getAttribute("label") ?? "Toggle sidebar";
  }

  set label(value: string) {
    this.setAttribute("label", value);
  }

  get controls(): string {
    return this.getAttribute("controls") ?? "";
  }

  set controls(value: string) {
    this.setAttribute("controls", value);
  }

  /** Flip the expanded state and announce it, unless disabled. */
  toggle(): void {
    if (this.disabled) {
      return;
    }
    this.expanded = !this.expanded;
    this.dispatchEvent(
      new CustomEvent("toggle", {
        bubbles: true,
        composed: true,
        detail: { expanded: this.expanded },
      }),
    );
  }

  protected renderTemplate(): void {
    if (!this.shadowRoot) {
      return;
    }

    this.shadowRoot.innerHTML = `
      <style>${sidebarToggleButtonStyles}</style>
      <button type="button" part="button">
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M2.5 4h11M2.5 8h11M2.5 12h7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
    `;
    this.buttonEl = this.shadowRoot.querySelector('[part="button"]')!;
  }

  protected setupListeners(): void {
    // A native <button> turns Enter/Space into a click, so one listener covers
    // pointer and keyboard activation.
    this.buttonEl.addEventListener("click", () => this.toggle());
  }

  protected update(): void {
    if (!this.buttonEl) {
      return;
    }

    const expanded = this.expanded;
    this.buttonEl.dataset.expanded = expanded ? "true" : "false";
    this.buttonEl.dataset.direction = this.direction;
    this.buttonEl.setAttribute("aria-expanded", expanded ? "true" : "false");
    this.buttonEl.setAttribute("aria-label", this.label);
    // Native hover tooltip reflects the action the next click performs.
    this.buttonEl.title = expanded ? "Collapse sidebar" : "Expand sidebar";

    this.syncControls();

    this.buttonEl.disabled = this.disabled;
  }

  connectedCallback(): void {
    super.connectedCallback();
    // The controlled region often renders after the toggle; look again once
    // the current task's markup has landed.
    if (this.controls && !this.resolveControlled()) queueMicrotask(() => this.syncControls());
  }

  /** The element `controls` names, looked up in the tree the host lives in. */
  private resolveControlled(): HTMLElement | null {
    const id = this.controls;
    if (!id || !this.isConnected) return null;
    const root = this.getRootNode() as Document | ShadowRoot;
    return (root.getElementById?.(id) as HTMLElement | null) ?? null;
  }

  /**
   * ID references do not cross shadow boundaries: copying `controls` onto the
   * inner button as `aria-controls` would point at nothing (axe:
   * aria-valid-attr-value) whenever the region lives outside this shadow root,
   * which is the normal case. ARIA element reflection may reference elements
   * in shadow-including ancestor trees, so relate the button to the element
   * itself. Without reflection support the relationship is omitted rather
   * than emitted broken.
   */
  private syncControls(): void {
    if (!this.buttonEl) return;
    this.buttonEl.removeAttribute("aria-controls");
    const target = this.resolveControlled();
    const button = this.buttonEl as HTMLButtonElement & { ariaControlsElements?: Element[] | null };
    if ("ariaControlsElements" in button) {
      button.ariaControlsElements = target ? [target] : null;
    }
  }
}

SidebarToggleButton.register();
