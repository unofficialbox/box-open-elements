// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DiffViewer } from "../../../src/patterns/diff/diff-viewer.js";

const create = (before: string, after: string, attrs: Record<string, string> = {}): DiffViewer => {
  const viewer = document.createElement("box-diff-viewer") as DiffViewer;
  for (const [name, value] of Object.entries(attrs)) viewer.setAttribute(name, value);
  viewer.beforeText = before;
  viewer.afterText = after;
  document.body.append(viewer);
  return viewer;
};

const position = (viewer: DiffViewer): string =>
  viewer.shadowRoot!.querySelector('[part="nav"]')!.textContent!.replace(/\s+/g, " ");

describe("box-diff-viewer navigation (#645)", () => {
  beforeEach(() => {
    DiffViewer.register();
  });

  afterEach(() => {
    document.body.innerHTML = "";
    document.documentElement.removeAttribute("lang");
    vi.restoreAllMocks();
  });

  it("pluralises the change count", () => {
    expect(position(create("a\nb\nc", "a\nB\nc"))).toContain("1 change");
    expect(position(create("a\nb\nc", "a\nB\nc"))).not.toContain("1 changes");
    expect(position(create("a\nb\nc\nd\ne", "A\nb\nc\nd\nE"))).toContain("2 changes");
  });

  it("keeps the position label after goToChange", () => {
    const viewer = create("a\nb\nc\nd\ne", "A\nb\nc\nd\nE");
    viewer.goToChange(1);
    expect(position(viewer)).toContain("Change 2 of 2");
  });

  it("lets hosts localise the wording with plurals from the element's language", () => {
    const wrapper = document.createElement("div");
    wrapper.lang = "fr";
    document.body.append(wrapper);
    const viewer = document.createElement("box-diff-viewer") as DiffViewer;
    viewer.labels = {
      changeCount: (total, locale) => {
        const rule = new Intl.PluralRules(locale).select(total);
        return `${total} ${rule === "one" ? "modification" : "modifications"} (${locale})`;
      },
      changePosition: (index, total) => `Modification ${index} sur ${total}`,
    };
    viewer.beforeText = "a\nb";
    viewer.afterText = "A\nb";
    wrapper.append(viewer);
    expect(position(viewer)).toContain("1 modification (fr)");
    viewer.goToChange(0);
    expect(position(viewer)).toContain("Modification 1 sur 1");
    expect(Object.keys(viewer.labels)).toEqual(["changeCount", "changePosition"]);
    viewer.labels = null;
    expect(position(viewer)).toContain("Change 1 of 1");
  });

  it("falls back to the English rule for an invalid lang", () => {
    document.documentElement.setAttribute("lang", "not a locale!!");
    expect(position(create("a", "b"))).toContain("1 change");
  });

  it("scrolls only the bounded scroller, never its ancestors, on goToChange", () => {
    const viewer = create(Array.from({ length: 60 }, (_, i) => `line ${i}`).join("\n"), Array.from({ length: 60 }, (_, i) => (i === 50 ? "changed" : `line ${i}`)).join("\n"));
    const scroller = viewer.shadowRoot!.querySelector('[part="scroller"]') as HTMLElement;
    Object.defineProperty(scroller, "scrollHeight", { configurable: true, value: 1200 });
    Object.defineProperty(scroller, "clientHeight", { configurable: true, value: 200 });
    const rowScroll = vi.fn();
    Element.prototype.scrollIntoView = rowScroll;
    const row = scroller.querySelector('[part="row"]:not([data-kind="equal"])') as HTMLElement;
    expect(row).not.toBeNull();
    Object.defineProperty(row, "offsetHeight", { configurable: true, value: 20 });
    vi.spyOn(scroller, "getBoundingClientRect").mockReturnValue({ top: 100 } as DOMRect);
    const rowRect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 1100 } as DOMRect);

    viewer.goToChange(0);
    expect(rowScroll).not.toHaveBeenCalled();
    // Row sits 1000px into the content; centre it in a 200px viewport.
    expect(scroller.scrollTop).toBe(1000 - (200 - 20) / 2);
    rowRect.mockRestore();
  });

  it("asks for the least movement when the scroller is unbounded", () => {
    const viewer = create("a\nb", "a\nB");
    const rowScroll = vi.fn();
    Element.prototype.scrollIntoView = rowScroll;
    viewer.goToChange(0);
    expect(rowScroll).toHaveBeenCalledWith({ block: "nearest" });
  });

  it("documents a bounded scroller and keeps the header sticky", () => {
    const viewer = create("a", "b");
    const css = viewer.shadowRoot!.querySelector("style")!.textContent!;
    expect(css).toMatch(/\[part="scroller"\] {\s*max-height: var\(--boe-diff-max-height, none\);/);
    expect(css).toMatch(/\[part="header"\] {[^}]*position: sticky;[^}]*inset-block-start: 0;/);
  });
});
