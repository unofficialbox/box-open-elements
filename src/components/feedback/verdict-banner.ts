import { BaseElement } from "../../core/index.js";
import { FeedbackAnnouncement } from "../../foundations/a11y/announcer.js";
import { boeRadius } from "../../foundations/geometry/index.js";
import { toStatusKind, type StatusKind } from "../../foundations/status/index.js";
import { toneIcon } from "./tone.js";

const styles = `
  :host { display:block; font:inherit; color:var(--boe-token-text-text,#222); container-type:inline-size; }
  :host([hidden]) { display:none!important; }
  [part="banner"] { display:flex; flex-wrap:wrap; align-items:start; gap:.7rem; padding:1rem; border-radius:${boeRadius.med}; border:1px solid var(--boe-token-stroke-stroke,#dedede); background:var(--boe-token-surface-surface-secondary,#f4f4f4); }
  [part="main"] { display:grid; grid-template-columns:20px minmax(0,1fr); gap:.7rem; flex:1 1 calc(20px + .7rem + 16rem); min-inline-size:min(100%,calc(20px + .7rem + 16rem)); }
  :host([tone="passed"]) [part="banner"] { border-color:var(--boe-token-text-status-text-success,#187657); background:color-mix(in srgb,var(--boe-token-surface-status-surface-success,#26c281) 9%,var(--boe-token-surface-surface,#fff)); }
  :host([tone="missed"]) [part="banner"] { border-color:var(--boe-token-text-status-text-error,#b92340); background:color-mix(in srgb,var(--boe-token-surface-status-surface-error,#ed3757) 9%,var(--boe-token-surface-surface,#fff)); }
  :host([tone="retry"]) [part="banner"] { border-color:var(--boe-token-text-status-text-warning,#805600); background:color-mix(in srgb,var(--boe-token-surface-status-surface-inprogress,#f5b31b) 12%,var(--boe-token-surface-surface,#fff)); }
  [part="icon"] { inline-size:20px; block-size:20px; color:var(--boe-token-text-text-secondary,#6f6f6f); }
  :host([tone="passed"]) [part="icon"] { color:var(--boe-token-text-status-text-success,#187657); }
  :host([tone="missed"]) [part="icon"] { color:var(--boe-token-text-status-text-error,#b92340); }
  :host([tone="retry"]) [part="icon"] { color:var(--boe-token-text-status-text-warning,#805600); }
  [part="icon"] svg { inline-size:100%; block-size:100%; }
  [part="body"] { min-inline-size:0; }
  [part="heading"] { margin:0; font:inherit; font-weight:700; overflow-wrap:anywhere; }
  :host([size="large"]) [part="heading"] { font-size:var(--boe-verdict-heading-font-size,1.125rem); line-height:1.35; }
  [part="reasons"] { margin:.45rem 0 0; padding-inline-start:1.2rem; overflow-wrap:anywhere; }
  [part="reasons"]:empty { display:none; }
  [part="action"] { display:flex; flex-wrap:wrap; align-items:center; gap:.5rem; max-inline-size:100%; }
  [part="action"] slot { display:contents; }
  @container (max-width:640px) { [part="action"] { margin-inline-start:calc(20px + .7rem); max-inline-size:calc(100% - 20px - .7rem); } }
`;

/** `passed` — met; `retry` — ran but not met yet, keep going; `missed` — not met or could not run. */
export type VerdictTone = "passed" | "retry" | "missed" | "none";
export type VerdictAnnounce = "polite" | "assertive" | "off";

const TONE_GLYPH: Record<VerdictTone, string> = { passed: "success", retry: "warning", missed: "error", none: "info" };
const TONE_LABEL: Record<Exclude<VerdictTone, "none">, string> = { passed: "Passed", retry: "Not passed yet", missed: "Missed" };

/**
 * The verdict tone that agrees with a run's `box-status-icon` kind:
 * `done`/`approved` → `passed`, `warning` → `retry`, `failed`/`rejected` →
 * `missed`, anything else → `none`.
 */
export const verdictToneForStatus = (kind: StatusKind | string): VerdictTone => {
  const status = toStatusKind(kind);
  if (status === "done" || status === "approved") return "passed";
  if (status === "warning") return "retry";
  if (status === "failed" || status === "rejected") return "missed";
  return "none";
};

let nextHeadingId = 0;
/**
 * Finished-run verdict with optional secondary action and a one-time
 * announcement: polite by default, `assertive` (the alert channel) for a
 * failure that needs attention now, or `off` when the host announces.
 */
export class VerdictBanner extends BaseElement {
  static readonly tagName = "box-verdict-banner";
  static get observedAttributes(): string[] { return ["tone", "tone-label", "heading", "heading-level", "size", "announce"]; }
  private readonly headingId = `boe-verdict-${++nextHeadingId}`;
  private readonly announcement = new FeedbackAnnouncement();
  private headingEl!: HTMLElement;
  private reasonsEl!: HTMLElement;
  private iconEl!: HTMLElement;
  private reasonsValue: string[] = [];
  private announced = false;
  get tone(): VerdictTone { const value = this.getAttribute("tone"); return value === "passed" || value === "retry" || value === "missed" ? value : "none"; }
  set tone(value: VerdictTone) { this.setAttribute("tone", value); }
  /** Accessible name of the tone icon; defaults to "Passed", "Not passed yet" or "Missed". */
  get toneLabel(): string { const tone = this.tone; return this.getAttribute("tone-label") ?? (tone === "none" ? "" : TONE_LABEL[tone]); }
  set toneLabel(value: string) { this.setAttribute("tone-label", value); }
  get heading(): string { return this.getAttribute("heading") ?? ""; }
  set heading(value: string) { this.setAttribute("heading", value); }
  get headingLevel(): number { const value = Number(this.getAttribute("heading-level") ?? 2); return Number.isInteger(value) && value >= 1 && value <= 6 ? value : 2; }
  set headingLevel(value: number) { this.setAttribute("heading-level", String(value)); }
  get size(): "default" | "large" { return this.getAttribute("size") === "large" ? "large" : "default"; }
  set size(value: "default" | "large") { this.setAttribute("size", value); }
  /** `polite` (default, the status channel), `assertive` (the alert channel) or `off`. */
  get announce(): VerdictAnnounce { const value = this.getAttribute("announce"); return value === "off" || value === "assertive" ? value : "polite"; }
  set announce(value: VerdictAnnounce) { this.setAttribute("announce", value); }
  get reasons(): string[] { return [...this.reasonsValue]; }
  set reasons(value: string[]) { this.reasonsValue = [...value]; if (this.isRendered) this.update(); }
  protected renderTemplate(): void {
    this.shadowRoot!.innerHTML = `<style>${styles}</style><section part="banner" role="group" aria-labelledby="${this.headingId}"><div part="main"><span part="icon"></span><div part="body"><div part="heading" id="${this.headingId}" role="heading"></div><ul part="reasons"></ul></div></div><div part="action"><slot name="action"></slot><slot name="secondary-action"></slot></div></section>`;
    this.headingEl = this.shadowRoot!.querySelector('[part="heading"]')!;
    this.reasonsEl = this.shadowRoot!.querySelector('[part="reasons"]')!;
    this.iconEl = this.shadowRoot!.querySelector('[part="icon"]')!;
  }
  protected update(): void {
    const tone = this.tone;
    this.headingEl.textContent = this.heading;
    this.headingEl.setAttribute("aria-level", String(this.headingLevel));
    this.iconEl.innerHTML = toneIcon(TONE_GLYPH[tone]);
    // The icon names the outcome in words as well as colour and shape.
    if (tone === "none") {
      this.iconEl.removeAttribute("role");
      this.iconEl.removeAttribute("aria-label");
      this.iconEl.setAttribute("aria-hidden", "true");
    } else {
      this.iconEl.removeAttribute("aria-hidden");
      this.iconEl.setAttribute("role", "img");
      this.iconEl.setAttribute("aria-label", this.toneLabel);
    }
    this.reasonsEl.replaceChildren(...this.reasonsValue.map(reason => { const item = document.createElement("li"); item.textContent = reason; return item; }));
    if (this.announce === "off") this.announcement.reset();
    else if (!this.announced && this.heading && tone !== "none") {
      this.announced = true;
      this.announcement.update(this, this.heading, this.announce === "assertive" ? "assertive" : "polite");
    }
  }
}

VerdictBanner.register();
