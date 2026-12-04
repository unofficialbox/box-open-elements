// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CodeFileHeader } from "../../../src/components/output/code-file-header.js";



const create = (attrs: Record<string, string> = {}): CodeFileHeader => {
  const element = document.createElement("box-code-file-header") as CodeFileHeader;
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  document.body.append(element);
  return element;
};

const part = (element: CodeFileHeader, name: string): HTMLElement =>
  element.shadowRoot!.querySelector(`[part="${name}"]`) as HTMLElement;

const flush = (): Promise<void> => new Promise(resolve => queueMicrotask(resolve));

describe("box-code-file-header (#641)", () => {
  beforeEach(() => {
    CodeFileHeader.register();
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("shows a labelled language icon and the file name", () => {
    const element = create({ "file-name": "createFolder.ts", language: "typescript" });
    const icon = part(element, "language-icon");
    expect(icon.getAttribute("role")).toBe("img");
    expect(icon.getAttribute("aria-label")).toBe("TypeScript");
    expect(icon.dataset.glyph).toBe("lang-typescript");
    expect(icon.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 16 16");
    expect(part(element, "file-name").textContent).toBe("createFolder.ts");
    expect(part(element, "file-name").title).toBe("createFolder.ts");
  });

  it("infers the language from the file extension and falls back to a generic file", () => {
    const element = create({ "file-name": "main.go" });
    expect(part(element, "language-icon").getAttribute("aria-label")).toBe("Go");
    element.fileName = "notes";
    expect(part(element, "language-icon").getAttribute("aria-label")).toBe("Code");
    expect(part(element, "language-icon").dataset.glyph).toBe("file-code");
    element.fileName = "";
    expect(part(element, "file-name").hasAttribute("title")).toBe(false);
  });

  it("lets the file name truncate first and never shrinks the actions", () => {
    const element = create();
    const css = element.shadowRoot!.querySelector("style")!.textContent!;
    expect(css).toMatch(/\[part="file-name"\] {[^}]*text-overflow: ellipsis/);
    expect(css).toMatch(/\[part="file-name"\] {[^}]*min-inline-size: 0/);
    expect(css).toMatch(/\[part="actions"\] {[^}]*flex: none/);
    expect(css).toContain('::slotted([slot="actions"])');
    expect(css).toMatch(/\[part="file"\] {[^}]*flex: 1 1 auto/);
  });

  it("slots actions on the right", () => {
    const element = create();
    const run = document.createElement("button");
    run.slot = "actions";
    run.textContent = "Run";
    element.append(run);
    const slot = part(element, "actions").querySelector("slot") as HTMLSlotElement;
    expect(slot.assignedElements()).toEqual([run]);
  });

  it("shows status as an icon plus words, never colour alone", () => {
    const element = create({ "file-name": "a.js" });
    expect(part(element, "status").hidden).toBe(true);
    element.status = "warning";
    element.statusLabel = "Not passed yet";
    expect(part(element, "status").hidden).toBe(false);
    expect(part(element, "status-icon").querySelector("svg")?.getAttribute("data-kind")).toBe("warning");
    expect(part(element, "status-icon").querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(part(element, "status-label").textContent).toBe("Not passed yet");
    element.removeAttribute("status-label");
    element.status = "done";
    expect(part(element, "status-label").textContent).toBe("Done");
    element.setAttribute("status", "error");
    expect(element.status).toBe("failed");
    // The label narrows to visually hidden, never display:none.
    const css = element.shadowRoot!.querySelector("style")!.textContent!;
    expect(css).toMatch(/@container \(max-width: 28rem\) {\s*\[part="status-label"\] {[^}]*clip-path: inset\(50%\)/);
    element.status = "";
    expect(element.hasAttribute("status")).toBe(false);
    expect(part(element, "status").hidden).toBe(true);
  });

  it("announces status changes politely, but not the first render", async () => {
    vi.useFakeTimers();
    try {
      const polite = (): string => document.querySelector('[data-boe-announcer] [aria-live="polite"]')?.textContent ?? "";
      const settle = async (): Promise<void> => {
        await flush();
        await vi.advanceTimersByTimeAsync(200);
      };
      const element = create({ "file-name": "lab.ts", status: "active", "status-label": "Running" });
      await settle();
      expect(polite()).toBe("");
      element.status = "done";
      element.statusLabel = "Passed";
      await settle();
      expect(polite()).toBe("lab.ts: Passed");
      expect(document.querySelector('[data-boe-announcer] [aria-live="polite"]')?.getAttribute("role")).toBe("status");
    } finally {
      vi.useRealTimers();
    }
  });

  it("opens and closes the opt-in overflow menu with focus management", () => {
    const element = create({ overflow: "menu" });
    const run = document.createElement("button");
    run.slot = "actions";
    run.textContent = "Run";
    element.append(run);
    const more = part(element, "more-button") as HTMLButtonElement;
    const actions = part(element, "actions");
    expect(element.overflow).toBe("menu");
    expect(more.getAttribute("aria-controls")).toBe("actions");
    expect(more.getAttribute("aria-expanded")).toBe("false");

    more.click();
    expect(actions.hasAttribute("data-open")).toBe(true);
    expect(more.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(run);

    actions.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect(actions.hasAttribute("data-open")).toBe(false);
    expect(element.shadowRoot!.activeElement).toBe(more);

    more.click();
    run.click(); // choosing an action closes the menu
    expect(actions.hasAttribute("data-open")).toBe(false);

    more.click();
    more.click(); // toggles closed
    expect(actions.hasAttribute("data-open")).toBe(false);

    more.click();
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }));
    expect(actions.hasAttribute("data-open")).toBe(false);

    more.click();
    element.overflow = "none";
    expect(actions.hasAttribute("data-open")).toBe(false);
  });

  it("only applies the overflow menu when opted in", () => {
    const element = create();
    expect(element.overflow).toBe("none");
    const css = element.shadowRoot!.querySelector("style")!.textContent!;
    expect(css).toContain(':host([overflow="menu"]) [part="more-button"]');
    expect(css).toContain(':host([overflow="menu"]) [part="actions"][data-open]');
  });

  it("closes the menu when disconnected", () => {
    const element = create({ overflow: "menu" });
    part(element, "more-button").click();
    element.remove();
    expect(part(element, "actions").hasAttribute("data-open")).toBe(false);
  });

  it("reflects its properties", () => {
    const element = create();
    element.language = "py";
    element.fileName = "a";
    expect(element.getAttribute("language")).toBe("py");
    expect(element.getAttribute("file-name")).toBe("a");
    expect(part(element, "language-icon").getAttribute("aria-label")).toBe("Python");
  });
});
