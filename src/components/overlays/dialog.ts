import { BaseElement } from "../../core/index.js";
import { dismissModal, promoteModal } from "../../foundations/overlay/index.js";
import { FocusRestore, trapTabKey } from "../../foundations/a11y/index.js";
import { boeControl, boeOverlay, boeRadius, boeSpace } from "../../foundations/geometry/index.js";
import {
  boeBrandInteractiveStyles,
  boeNeutralInteractiveStyles,
} from "../../foundations/tokens/interaction.js";

const DEFAULT_TAG_NAME = "box-dialog";

interface BodyScrollLock {
  owners: Set<Dialog>;
  overflow: string;
  priority: string;
}
const bodyScrollLocks = new WeakMap<HTMLElement, BodyScrollLock>();

export type DialogConfirmTone = "primary" | "danger";
const dangerFill = "var(--boe-button-danger-background, color-mix(in srgb, var(--boe-token-surface-status-surface-error, #ed3757) 80%, var(--boe-token-text-text, #222222) 20%))";

const dialogStyles = `
  :host {
    color: inherit;
    font: inherit;
  }

  /* A <dialog> promoted with showModal(), not a plain box — see
     foundations/overlay/top-layer.ts. The top layer keeps the scrim above the
     page without moving the host node, so an ancestor with a transform,
     filter, or contain cannot clip it. The UA sheet's border/padding/margin and
     max-* are reset because this element is the full-viewport scrim rather
     than a centred card. */
  [part="backdrop"] {
    box-sizing: border-box;
    position: fixed;
    inset: 0;
    z-index: 1200;
    background: ${boeOverlay.modalBackdrop};
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    place-items: center;
    padding: ${boeOverlay.modalPadding};
    border: 0;
    margin: 0;
    max-width: none;
    max-height: none;
    width: auto;
    height: auto;
    color: inherit;
  }

  /* The scrim paints itself; the UA pseudo must not double it up. */
  [part="backdrop"]::backdrop {
    background: transparent;
  }

  /* Without showModal support the element stays hidden, which is the correct
     closed state anyway. */
  [part="backdrop"]:not([open]) {
    display: none;
  }

  [part="dialog"] {
    box-sizing: border-box;
    min-width: 0;
    max-width: 100%;
    max-height: calc(100dvh - ${boeOverlay.modalPadding} - ${boeOverlay.modalPadding});
    width: min(${boeOverlay.modalWidth}, calc(100vw - 3rem));
    background: var(--boe-token-surface-surface, #ffffff);
    border: 0;
    border-radius: ${boeOverlay.modalRadius};
    box-shadow: ${boeOverlay.modalShadow};
    padding: ${boeOverlay.modalPadding};
    display: flex;
    flex-direction: column;
    gap: ${boeSpace[5]};
    color: var(--boe-token-text-text, #222222);
  }

  /* Size options — box-ui-elements Modal sizes. Default (medium) is the base. */
  [part="dialog"][data-size="small"] { width: min(380px, calc(100vw - 3rem)); }
  [part="dialog"][data-size="large"] { width: min(760px, calc(100vw - 3rem)); }
  [part="dialog"][data-size="fullscreen"] {
    width: calc(100vw - 2rem);
    height: calc(100vh - 2rem);
    max-width: 100%;
    border-radius: ${boeRadius.large};
  }

  [part="header"] h2 {
    margin: 0;
    font: inherit;
    font-size: ${boeOverlay.modalTitleSize};
    font-weight: 700;
    line-height: 24px;
  }

  [part="description"] {
    margin: 0;
    color: var(--boe-token-text-text-secondary, #6f6f6f);
    font-size: 14px;
    line-height: 20px;
  }

  [part="description"][hidden] {
    display: none;
  }

  [part="body"] {
    min-height: 0;
    overflow: auto;
    overflow-wrap: anywhere;
    color: var(--boe-token-text-text, #222222);
    font-size: 14px;
    line-height: 20px;
  }

  [part="footer"] {
    display: flex;
    flex-shrink: 0;
    flex-wrap: wrap;
    justify-content: end;
    gap: ${boeSpace[2]};
    margin-top: ${boeSpace[2]};
    padding-top: 0;
    border-top: 0;
  }

  [part="cancel"],
  [part="confirm"] {
    appearance: none;
    box-sizing: border-box;
    border: 1px solid ${boeControl.buttonBorder};
    border-radius: ${boeRadius.med};
    font: inherit;
    font-size: ${boeControl.fontSize};
    font-weight: 700;
    letter-spacing: ${boeControl.letterSpacing};
    min-height: ${boeControl.heightLarge};
    padding: 0 ${boeControl.paddingInline};
    cursor: pointer;
  }

  [part="cancel"] {
    background: var(--boe-token-surface-surface, #ffffff);
    color: var(--boe-token-text-text, #222222);
  }

  [part="confirm"] {
    border-color: var(--boe-token-surface-surface-brand, #0061d5);
    background: var(--boe-token-surface-surface-brand, #0061d5);
    color: var(--boe-token-text-text-on-brand, #ffffff);
  }

  ${boeNeutralInteractiveStyles('[part="cancel"]')}
  ${boeBrandInteractiveStyles('[part="confirm"]')}

  [part="cancel"][hidden] {
    display: none;
  }

  [part="confirm"][data-tone="danger"] {
    color: var(--boe-token-surface-surface, #ffffff);
    background: ${dangerFill};
    border-color: ${dangerFill};
  }
  [part="confirm"][data-tone="danger"]:hover:not(:disabled) {
    background: color-mix(in srgb, ${dangerFill} 92%, white 8%);
    border-color: color-mix(in srgb, ${dangerFill} 92%, white 8%);
  }
  [part="confirm"][data-tone="danger"]:active:not(:disabled) {
    background: color-mix(in srgb, ${dangerFill} 88%, black 12%);
    border-color: color-mix(in srgb, ${dangerFill} 88%, black 12%);
  }
`;

export class Dialog extends BaseElement {
  static readonly tagName: string = DEFAULT_TAG_NAME;
  static get observedAttributes(): string[] {
    return ["actions", "cancel-label", "confirm-busy", "confirm-busy-label", "confirm-disabled", "confirm-label", "confirm-tone", "description", "heading", "open", "size"];
  }

  private openValue = false;
  private wasOpen = false;
  private lockedBody: HTMLElement | null = null;
  private hostEl!: HTMLElement;
  private titleEl: HTMLElement | null = null;
  private descriptionEl: HTMLElement | null = null;
  private backdropEl: HTMLElement | null = null;
  private confirmEl: HTMLButtonElement | null = null;
  private readonly focusRestore = new FocusRestore();

  get open(): boolean {
    return this.openValue;
  }

  set open(value: boolean) {
    const nextOpen = Boolean(value);
    if (this.openValue === nextOpen) {
      return;
    }

    this.openValue = nextOpen;

    if (nextOpen) {
      this.setAttribute("open", "");
    } else {
      this.removeAttribute("open");
    }

    this.dispatchEvent(new CustomEvent("open-changed", { bubbles: true, composed: true, detail: { open: nextOpen } }));
  }

  get heading(): string {
    return this.getAttribute("heading") ?? "Dialog";
  }

  set heading(value: string) {
    this.setAttribute("heading", value);
  }

  get description(): string {
    return this.getAttribute("description") ?? "";
  }

  set description(value: string) {
    this.setAttribute("description", value);
  }

  get confirmLabel(): string {
    return this.getAttribute("confirm-label") ?? (this.actions === "single" ? "Close" : "Confirm");
  }

  /**
   * `"single"` (alias `"acknowledge"`) renders one button — the confirm part,
   * labelled by `confirm-label` (default "Close") — for read-only content.
   * `"default"` renders Cancel and Confirm.
   */
  get actions(): "default" | "single" {
    const value = this.getAttribute("actions");
    return value === "single" || value === "acknowledge" ? "single" : "default";
  }

  set actions(value: "default" | "single") {
    if (value === "single") {
      this.setAttribute("actions", "single");
    } else {
      this.removeAttribute("actions");
    }
  }

  /** Wording of the cancel button; defaults to "Cancel". */
  get cancelLabel(): string {
    return this.getAttribute("cancel-label") ?? "Cancel";
  }

  set cancelLabel(value: string) {
    this.setAttribute("cancel-label", value);
  }

  set confirmLabel(value: string) {
    this.setAttribute("confirm-label", value);
  }

  get confirmTone(): DialogConfirmTone {
    return this.getAttribute("confirm-tone") === "danger" ? "danger" : "primary";
  }

  set confirmTone(value: DialogConfirmTone) {
    this.setAttribute("confirm-tone", value);
  }

  get confirmDisabled(): boolean { return this.hasAttribute("confirm-disabled"); }
  set confirmDisabled(value: boolean) { this.toggleAttribute("confirm-disabled", Boolean(value)); }

  get confirmBusy(): boolean { return this.hasAttribute("confirm-busy"); }
  set confirmBusy(value: boolean) { this.toggleAttribute("confirm-busy", Boolean(value)); }

  get confirmBusyLabel(): string { return this.getAttribute("confirm-busy-label") ?? ""; }
  set confirmBusyLabel(value: string) {
    if (value) this.setAttribute("confirm-busy-label", value);
    else this.removeAttribute("confirm-busy-label");
  }

  /** Modal size — box-ui-elements Modal sizes. Default `medium`. */
  get size(): "small" | "medium" | "large" | "fullscreen" {
    const size = this.getAttribute("size");
    return size === "small" || size === "large" || size === "fullscreen" ? size : "medium";
  }

  set size(value: "small" | "medium" | "large" | "fullscreen") {
    this.setAttribute("size", value);
  }

  /** Lock/unlock background page scroll while the modal is open. */
  private setScrollLock(locked: boolean): void {
    if (locked) {
      if (this.lockedBody || !this.isConnected) return;
      const body = this.ownerDocument.body;
      if (!body) return;
      let lock = bodyScrollLocks.get(body);
      if (!lock) {
        lock = {
          owners: new Set(),
          overflow: body.style.getPropertyValue("overflow"),
          priority: body.style.getPropertyPriority("overflow"),
        };
        bodyScrollLocks.set(body, lock);
        body.style.setProperty("overflow", "hidden");
      }
      lock.owners.add(this);
      this.lockedBody = body;
      return;
    }

    const body = this.lockedBody;
    if (!body) return;
    this.lockedBody = null;
    const lock = bodyScrollLocks.get(body);
    if (!lock) return;
    lock.owners.delete(this);
    if (lock.owners.size) return;
    bodyScrollLocks.delete(body);
    // Release only the value still owned by the dialogs, preserving host edits.
    if (body.style.getPropertyValue("overflow") === "hidden"
      && body.style.getPropertyPriority("overflow") === "") {
      if (lock.overflow) body.style.setProperty("overflow", lock.overflow, lock.priority);
      else body.style.removeProperty("overflow");
    }
  }

  disconnectedCallback(): void {
    this.setScrollLock(false);
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (name === "open") {
      this.openValue = this.hasAttribute("open");
    }
    super.attributeChangedCallback(name, oldValue, newValue);
  }

  show(): void {
    this.open = true;
  }

  close(): void {
    this.open = false;
  }

  protected renderTemplate(): void {
    if (!this.shadowRoot) {
      return;
    }

    // Keep styles inside the host so a closed dialog has empty textContent.
    this.shadowRoot.innerHTML = `<div part="host"></div>`;
    this.hostEl = this.shadowRoot.querySelector('[part="host"]')!;
  }

  protected setupListeners(): void {
    this.hostEl.addEventListener("click", event => {
      const target = event.target as HTMLElement | null;
      if (!target) {
        return;
      }

      if (target.getAttribute("part") === "backdrop") {
        // A backdrop dismissal is a cancel, exactly like Escape, so hosts
        // can handle every way out of the dialog in one place.
        this.dispatchEvent(new CustomEvent("cancel", { bubbles: true, composed: true }));
        this.close();
        return;
      }

      if (target.closest('[part="cancel"]')) {
        this.dispatchEvent(new CustomEvent("cancel", { bubbles: true, composed: true }));
        this.close();
        return;
      }

      if (target.closest('[part="confirm"]')) {
        if (this.confirmDisabled || this.confirmBusy) return;
        this.dispatchEvent(new CustomEvent("confirm", { bubbles: true, composed: true }));
        this.close();
      }
    });

    this.hostEl.addEventListener("keydown", event => {
      const keyboardEvent = event as KeyboardEvent;
      if (keyboardEvent.defaultPrevented) return;
      // Slotted controls are not DOM descendants of the surface; their event
      // path still crosses it. closest() misses keyboard events from slots.
      const dialog = keyboardEvent.composedPath().find(node =>
        node instanceof HTMLElement && node.getAttribute("part") === "dialog",
      ) as HTMLElement | undefined;
      if (!dialog || !this.hostEl.contains(dialog)) {
        return;
      }

      if (keyboardEvent.key === "Escape") {
        keyboardEvent.preventDefault();
        this.dispatchEvent(new CustomEvent("cancel", { bubbles: true, composed: true }));
        this.close();
        return;
      }

      if (keyboardEvent.key === "Tab") {
        trapTabKey(keyboardEvent, dialog);
      }
    });
  }

  protected update(): void {
    if (!this.hostEl) {
      return;
    }

    if (!this.openValue) {
      const wasOpen = this.wasOpen;
      this.setScrollLock(false);
      // Leave the top layer before the element is discarded, not after.
      dismissModal(this.backdropEl);
      this.backdropEl = null;
      this.hostEl.innerHTML = "";
      this.titleEl = null;
      this.descriptionEl = null;
      this.confirmEl = null;
      this.wasOpen = false;
      if (wasOpen) {
        this.focusRestore.restore();
      }
      return;
    }

    const justOpened = !this.wasOpen;
    this.wasOpen = true;
    if (justOpened) {
      this.focusRestore.capture();
    }
    this.setScrollLock(true);

    if (!this.hostEl.querySelector('[part="dialog"]')) {
      this.hostEl.innerHTML = `
        <style>${dialogStyles}</style>
        <dialog part="backdrop" aria-labelledby="dialog-title">
          <section part="dialog" tabindex="-1" data-size="${this.size}">
            <header part="header">
              <h2 id="dialog-title"></h2>
            </header>
            <p part="description" hidden></p>
            <div part="body"><slot></slot></div>
            <footer part="footer">
              <button type="button" part="cancel">Cancel</button>
              <button type="button" part="confirm"></button>
            </footer>
          </section>
        </dialog>
      `;
    }

    const freshScrim = this.backdropEl === null;
    this.backdropEl = this.hostEl.querySelector('[part="backdrop"]');
    if (freshScrim && this.backdropEl) {
      // A modal dialog closes itself on Escape and fires `cancel`. Left alone
      // that would bypass close(), leaving `open` true with the dialog gone.
      this.backdropEl.addEventListener("cancel", event => {
        event.preventDefault();
        this.close();
      });
    }
    promoteModal(this.backdropEl);

    this.titleEl = this.hostEl.querySelector("#dialog-title");
    this.descriptionEl = this.hostEl.querySelector('[part="description"]');
    this.confirmEl = this.hostEl.querySelector('[part="confirm"]');

    const dialogEl = this.hostEl.querySelector('[part="dialog"]') as HTMLElement | null;
    if (dialogEl) {
      dialogEl.dataset.size = this.size;
    }

    if (this.titleEl) {
      this.titleEl.textContent = this.heading;
    }
    if (this.descriptionEl) {
      const description = this.description;
      this.descriptionEl.textContent = description;
      this.descriptionEl.hidden = !description;
    }
    const cancelEl = this.hostEl.querySelector<HTMLButtonElement>('[part="cancel"]');
    if (cancelEl) {
      cancelEl.textContent = this.cancelLabel;
      cancelEl.hidden = this.actions === "single";
    }
    if (this.confirmEl) {
      this.confirmEl.textContent = this.confirmBusy && this.confirmBusyLabel
        ? this.confirmBusyLabel : this.confirmLabel;
      this.confirmEl.dataset.tone = this.confirmTone;
      this.confirmEl.disabled = this.confirmDisabled || this.confirmBusy;
      this.confirmEl.setAttribute("aria-busy", String(this.confirmBusy));
    }

    if (justOpened) {
      const surface = this.hostEl.querySelector<HTMLElement>('[part="dialog"]');
      queueMicrotask(() => {
        // A close/reopen or disconnect can supersede the queued opening.
        if (!this.isConnected || !this.open || surface !== this.hostEl.querySelector('[part="dialog"]')) return;
        // Single-action dialogs focus their one button; destructive ones the
        // safe choice; otherwise the surface, so reading starts at the top.
        const target = this.actions === "single"
          ? this.confirmEl
          : this.confirmTone === "danger"
            ? this.hostEl.querySelector<HTMLElement>('[part="cancel"]') : surface;
        target?.focus();
      });
    }
  }
}

Dialog.register();
