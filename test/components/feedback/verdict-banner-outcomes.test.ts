// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VerdictBanner, verdictToneForStatus } from "../../../src/components/feedback/verdict-banner.js";

const create = (attrs: Record<string, string>): VerdictBanner => {
  const banner = document.createElement("box-verdict-banner") as VerdictBanner;
  for (const [name, value] of Object.entries(attrs)) banner.setAttribute(name, value);
  document.body.append(banner);
  return banner;
};

const region = (live: "polite" | "assertive"): HTMLElement | null =>
  document.querySelector(`[data-boe-announcer] [aria-live="${live}"]`);

const settle = async (): Promise<void> => {
  await Promise.resolve();
  await vi.advanceTimersByTimeAsync(200);
};

describe("box-verdict-banner outcomes (#638)", () => {
  beforeEach(() => {
    VerdictBanner.register();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("renders retry as an amber warning with a labelled icon", () => {
    const banner = create({ tone: "retry", heading: "Not passed yet: the folder name doesn't match" });
    expect(banner.tone).toBe("retry");
    const icon = banner.shadowRoot!.querySelector('[part="icon"]')!;
    expect(icon.getAttribute("role")).toBe("img");
    expect(icon.getAttribute("aria-label")).toBe("Not passed yet");
    expect(icon.hasAttribute("aria-hidden")).toBe(false);
    // The warning triangle, not the error mark: shape carries meaning too.
    expect(icon.innerHTML).toContain("M9.13 2.6");
    const css = banner.shadowRoot!.querySelector("style")!.textContent!;
    expect(css).toContain(':host([tone="retry"]) [part="banner"] { border-color:var(--boe-token-text-status-text-warning,#805600); background:color-mix(in srgb,var(--boe-token-surface-status-surface-inprogress,#f5b31b) 12%');
    expect(css).toContain(':host([tone="retry"]) [part="icon"] { color:var(--boe-token-text-status-text-warning,#805600); }');
  });

  it("labels every tone's icon, overridable for localisation, and hides it for none", () => {
    const banner = create({ tone: "passed", heading: "Passed" });
    const icon = banner.shadowRoot!.querySelector('[part="icon"]')!;
    expect(icon.getAttribute("aria-label")).toBe("Passed");
    banner.tone = "missed";
    expect(icon.getAttribute("aria-label")).toBe("Missed");
    banner.toneLabel = "Could not run";
    expect(icon.getAttribute("aria-label")).toBe("Could not run");
    banner.removeAttribute("tone-label");
    banner.tone = "none";
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(icon.hasAttribute("role")).toBe(false);
    expect(icon.hasAttribute("aria-label")).toBe(false);
    expect(banner.toneLabel).toBe("");
    banner.setAttribute("tone", "bogus");
    expect(banner.tone).toBe("none");
  });

  it("announces assertively through role=alert when asked", async () => {
    create({ tone: "missed", heading: "Could not run: sign in again", announce: "assertive" });
    await settle();
    expect(region("assertive")?.getAttribute("role")).toBe("alert");
    expect(region("assertive")?.textContent).toBe("Could not run: sign in again");
    expect(region("polite")?.textContent).toBe("");
  });

  it("keeps polite announcements on role=status by default", async () => {
    const banner = create({ tone: "retry", heading: "Not passed yet" });
    expect(banner.announce).toBe("polite");
    await settle();
    expect(region("polite")?.getAttribute("role")).toBe("status");
    expect(region("polite")?.textContent).toBe("Not passed yet");
    expect(region("assertive")?.textContent).toBe("");
  });

  it("reflects announce values", () => {
    const banner = create({});
    banner.announce = "assertive";
    expect(banner.getAttribute("announce")).toBe("assertive");
    banner.setAttribute("announce", "loud");
    expect(banner.announce).toBe("polite");
  });

  it("maps status-icon kinds to agreeing tones", () => {
    expect(verdictToneForStatus("done")).toBe("passed");
    expect(verdictToneForStatus("approved")).toBe("passed");
    expect(verdictToneForStatus("warning")).toBe("retry");
    expect(verdictToneForStatus("failed")).toBe("missed");
    expect(verdictToneForStatus("error")).toBe("missed");
    expect(verdictToneForStatus("rejected")).toBe("missed");
    expect(verdictToneForStatus("active")).toBe("none");
    expect(verdictToneForStatus("pending")).toBe("none");
  });
});
