// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SplitView } from "../../../src/components/layout/split-view.js";

describe("SplitView user collapse, pixel sizing and persistence (#635)", () => {
  beforeEach(() => {
    SplitView.register();
    localStorage.clear();
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  const stubWidth = (element: SplitView, width: number): void => {
    Object.defineProperty(element, "getBoundingClientRect", {
      configurable: true,
      value: () => ({ left: 0, width }) as DOMRect,
    });
  };

  const createSized = (attrs: Record<string, string> = {}): SplitView => {
    const element = document.createElement("box-split-view") as SplitView;
    element.setAttribute("resizable", "");
    element.setAttribute("sized-pane", "secondary");
    element.setAttribute("size", "360");
    element.setAttribute("min-size", "260");
    element.setAttribute("max-size", "720");
    element.setAttribute("min-other", "420");
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
    stubWidth(element, 1400);
    document.body.append(element);
    return element;
  };

  const parts = (element: SplitView) => {
    const root = element.shadowRoot!;
    return {
      grid: root.querySelector('[part="split-view"]') as HTMLElement,
      primary: root.querySelector('[part="primary"]') as HTMLElement,
      secondary: root.querySelector('[part="secondary"]') as HTMLElement,
      separator: root.querySelector('[part="separator"]') as HTMLElement,
      rail: root.querySelector('[part="rail"]') as HTMLElement,
      railButton: root.querySelector('[part="rail-button"]') as HTMLButtonElement,
    };
  };

  const press = (target: HTMLElement, key: string, shiftKey = false): KeyboardEvent => {
    const event = new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
  };

  it("lays out the sized pane in px, guaranteeing the other pane min-other in CSS", () => {
    const element = createSized();
    const { grid, separator } = parts(element);
    expect(grid.style.getPropertyValue("--_boe-split-columns")).toBe("minmax(0, 1fr) 12px min(360px, max(0px, calc(100% - 432px)))");
    expect(separator.getAttribute("aria-controls")).toBe("secondary-pane");
    expect(separator.getAttribute("aria-valuenow")).toBe("360");
    expect(separator.getAttribute("aria-valuemin")).toBe("260");
    expect(separator.getAttribute("aria-valuemax")).toBe("720");
    expect(separator.getAttribute("aria-valuetext")).toBe("360 pixels");

    element.sizedPane = "primary";
    expect(grid.style.getPropertyValue("--_boe-split-columns")).toBe("min(360px, max(0px, calc(100% - 432px))) 12px minmax(0, 1fr)");
    expect(separator.getAttribute("aria-controls")).toBe("primary-pane");
  });

  it("drags a right-hand pane between its limits and never squeezes the other pane below min-other", () => {
    const element = createSized();
    const { separator } = parts(element);
    const changed = vi.fn();
    element.addEventListener("size-changed", changed);
    const drag = (clientX: number): void => {
      separator.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, bubbles: true }));
      separator.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX, bubbles: true }));
      separator.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, bubbles: true }));
    };

    drag(1400 - 500 - 6);
    expect(element.size).toBe(500);
    expect(changed.mock.calls[0][0].detail).toEqual({ size: 500, source: "pointer" });
    drag(100);
    expect(element.size).toBe(720);
    drag(1390);
    expect(element.size).toBe(260);

    // A narrow window: 800 - 420 - 12 leaves 368px for the details pane.
    stubWidth(element, 800);
    drag(0);
    expect(element.size).toBe(368);
    expect(separator.getAttribute("aria-valuemax")).toBe("368");
  });

  it("drags a left-hand sized pane from the left edge", () => {
    const element = createSized({ "sized-pane": "primary" });
    const { separator } = parts(element);
    separator.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, bubbles: true }));
    separator.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 406, bubbles: true }));
    separator.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, bubbles: true }));
    expect(element.size).toBe(400);
    press(separator, "ArrowRight");
    expect(element.size).toBe(410);
  });

  it("reports the capped size when the window shrinks below size + min-other", () => {
    const element = createSized({ size: "600" });
    stubWidth(element, 900);
    element.label = "Lab"; // any re-render, as the resize observer triggers
    expect(parts(element).separator.getAttribute("aria-valuenow")).toBe("468");
  });

  it("steps with arrows, reaches limits with Home/End and resets with Enter", () => {
    const element = createSized();
    const { separator } = parts(element);
    separator.focus();
    expect(press(separator, "ArrowLeft").defaultPrevented).toBe(true);
    expect(element.size).toBe(370); // the separator moves left, so the right pane grows
    press(separator, "ArrowRight", true);
    expect(element.size).toBe(320);
    press(separator, "Home");
    expect(element.size).toBe(260);
    press(separator, "End");
    expect(element.size).toBe(720);
    expect(press(separator, "Enter").defaultPrevented).toBe(true);
    expect(element.size).toBe(360);
    element.defaultSize = 400;
    press(separator, "Enter");
    expect(element.size).toBe(400);
    expect(press(separator, "a").defaultPrevented).toBe(false);
    expect(element.shadowRoot!.activeElement).toBe(separator);
  });

  it("does not announce a size that did not change", () => {
    const element = createSized({ size: "260" });
    const changed = vi.fn();
    element.addEventListener("size-changed", changed);
    press(parts(element).separator, "Home");
    expect(changed).not.toHaveBeenCalled();
  });

  it("collapses a pane to a rail with inert content and a hidden separator", () => {
    const element = createSized();
    const { grid, primary, secondary, separator, rail, railButton } = parts(element);
    expect(rail.hidden).toBe(true);

    element.collapsed = "secondary";
    expect(element.getAttribute("collapsed")).toBe("secondary");
    expect(secondary.hasAttribute("inert")).toBe(true);
    expect(secondary.hasAttribute("data-collapsed")).toBe(true);
    // The separator holds its 0px column as an invisible, unfocusable
    // placeholder, so the three-track list can animate.
    expect(separator.hasAttribute("data-placeholder")).toBe(true);
    expect(separator.tabIndex).toBe(-1);
    expect(rail.hidden).toBe(false);
    expect(rail.dataset.pane).toBe("secondary");
    expect(grid.style.getPropertyValue("--_boe-split-columns")).toBe("minmax(0, 1fr) 0px var(--box-split-view-rail-size, 2.75rem)");
    expect(railButton.getAttribute("aria-expanded")).toBe("false");
    expect(railButton.getAttribute("aria-controls")).toBe("secondary-pane");
    expect(grid.hasAttribute("data-animate")).toBe(true);

    element.collapsed = "primary";
    expect(rail.dataset.pane).toBe("primary");
    expect(secondary.hasAttribute("inert")).toBe(false);
    expect(primary.hasAttribute("inert")).toBe(true);
    expect(grid.style.getPropertyValue("--_boe-split-columns")).toBe("var(--box-split-view-rail-size, 2.75rem) 0px minmax(0, 1fr)");

    element.collapsed = "";
    expect(element.hasAttribute("collapsed")).toBe(false);
    expect(rail.hidden).toBe(true);
    expect(separator.hidden).toBe(false);
    expect(separator.hasAttribute("data-placeholder")).toBe(false);
    expect(separator.tabIndex).toBe(0);
    expect(railButton.hasAttribute("aria-controls")).toBe(false);
  });

  it("auto-places panes so hosts can stack them through ::part(split-view)", () => {
    // Regression: explicit grid areas pinned both panes to row 1, so a host
    // forcing one column (box-call-console on narrow screens) overlapped them.
    const element = createSized();
    const css = element.shadowRoot!.querySelector("style")!.textContent!;
    expect(css).not.toMatch(/grid-area|grid-row|grid-column:|grid-template-rows/);
    expect(css).toMatch(/\[part="rail"\]\[data-pane="primary"\] {\s*order: -1;/);
    expect(css).toMatch(/\[part="separator"\]\[data-placeholder\] {\s*visibility: hidden;\s*pointer-events: none;/);
  });

  it("collapses a non-resizable split with two tracks and no separator", () => {
    const element = document.createElement("box-split-view") as SplitView;
    element.setAttribute("collapsed", "secondary");
    document.body.append(element);
    const { grid, separator } = parts(element);
    expect(separator.hidden).toBe(true);
    expect(separator.hasAttribute("data-placeholder")).toBe(false);
    expect(grid.style.getPropertyValue("--_boe-split-columns")).toBe("minmax(0, 1fr) var(--box-split-view-rail-size, 2.75rem)");
    element.collapsed = "primary";
    expect(grid.style.getPropertyValue("--_boe-split-columns")).toBe("var(--box-split-view-rail-size, 2.75rem) minmax(0, 1fr)");
  });

  it("lets a rail slot replace the default expand button", () => {
    const element = createSized({ collapsed: "secondary" });
    const custom = document.createElement("button");
    custom.slot = "rail";
    element.append(custom);
    const slot = element.shadowRoot!.querySelector('slot[name="rail"]') as HTMLSlotElement;
    expect(slot.assignedElements()).toEqual([custom]);
  });

  it("only animates collapse changes, and only without reduced motion", () => {
    vi.useFakeTimers();
    try {
      const element = createSized();
      const { grid } = parts(element);
      expect(grid.hasAttribute("data-animate")).toBe(false);
      const styles = element.shadowRoot!.querySelector("style")!.textContent!;
      expect(styles).toMatch(/@media \(prefers-reduced-motion: no-preference\)\s*{\s*\[part="split-view"\]\[data-animate\]/);
      element.size = 400;
      expect(grid.hasAttribute("data-animate")).toBe(false);
      element.collapsed = "secondary";
      expect(grid.hasAttribute("data-animate")).toBe(true);
      vi.advanceTimersByTime(500);
      expect(grid.hasAttribute("data-animate")).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("expands from the default rail, announcing and moving focus to the separator", () => {
    const element = createSized({ collapsed: "secondary" });
    const changed = vi.fn();
    element.addEventListener("collapsed-changed", changed);
    const { railButton, separator } = parts(element);
    railButton.focus();
    railButton.click();
    expect(element.collapsed).toBe("");
    expect(changed.mock.calls[0][0].detail).toEqual({ collapsed: "", source: "rail" });
    expect(element.shadowRoot!.activeElement).toBe(separator);
  });

  it("focuses the expanded pane from the rail when there is no separator", () => {
    const element = createSized({ collapsed: "primary" });
    element.resizable = false;
    const { railButton, primary } = parts(element);
    railButton.click();
    expect(element.shadowRoot!.activeElement).toBe(primary);
    element.collapsed = "secondary";
    expect(primary.hasAttribute("tabindex")).toBe(false);
  });

  it("pairs with box-sidebar-toggle-button through toggleCollapsed()", () => {
    const element = createSized();
    const changed = vi.fn();
    element.addEventListener("collapsed-changed", changed);
    element.toggleCollapsed();
    expect(element.collapsed).toBe("secondary");
    element.toggleCollapsed("secondary");
    expect(element.collapsed).toBe("");
    element.collapsed = "";
    expect(changed.mock.calls.map(call => call[0].detail)).toEqual([
      { collapsed: "secondary", source: "api" },
      { collapsed: "", source: "api" },
    ]);
  });

  it("ignores resizing while collapsed", () => {
    const element = createSized({ collapsed: "secondary" });
    const changed = vi.fn();
    element.addEventListener("size-changed", changed);
    const { separator } = parts(element);
    press(separator, "End");
    separator.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, bubbles: true }));
    separator.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 10, bubbles: true }));
    expect(changed).not.toHaveBeenCalled();
  });

  it("keeps a collapsed secondary pane operable as the master-detail slide-over", () => {
    const element = createSized({ collapse: "auto", collapsed: "secondary", "detail-open": "" });
    Object.defineProperty(element, "offsetWidth", { configurable: true, value: 480 });
    element.label = "re-render";
    expect(parts(element).secondary.hasAttribute("inert")).toBe(false);
  });

  it("yields to collapse=auto master-detail without losing the user collapse", () => {
    const element = createSized({ collapse: "auto", collapsed: "primary" });
    Object.defineProperty(element, "offsetWidth", { configurable: true, value: 480 });
    element.label = "re-render";
    const { primary, rail } = parts(element);
    // Narrow: the primary pane must stay operable; CSS hides the rail.
    expect(primary.hasAttribute("inert")).toBe(false);
    expect(element.collapsed).toBe("primary");
    const styles = element.shadowRoot!.querySelector("style")!.textContent!;
    expect(styles).toContain(':host([collapse="auto"]) [part="rail"]');
    expect(styles).toContain(':host([collapse="auto"]) [part="primary"][data-collapsed]');
    Object.defineProperty(element, "offsetWidth", { configurable: true, value: 1200 });
    element.label = "wide again";
    expect(primary.hasAttribute("inert")).toBe(true);
    expect(rail.hidden).toBe(false);
  });

  it("keeps ratio behaviour without sized-pane", () => {
    const element = document.createElement("box-split-view") as SplitView;
    element.resizable = true;
    element.ratio = 0.4;
    document.body.append(element);
    const { grid, separator } = parts(element);
    expect(grid.style.getPropertyValue("--_boe-split-columns")).toBe("minmax(180px, 40%) 12px minmax(0, 1fr)");
    expect(separator.hasAttribute("aria-valuetext")).toBe(false);
    expect(element.sizedPane).toBe("");
    element.resizable = false;
    expect(grid.style.getPropertyValue("--_boe-split-columns")).toBe("minmax(180px, 40%) minmax(0, 1fr)");
  });

  it("returns to ratio aria values when sized-pane is removed", () => {
    const element = createSized();
    element.sizedPane = "";
    const { separator } = parts(element);
    expect(element.hasAttribute("sized-pane")).toBe(false);
    expect(separator.getAttribute("aria-valuemin")).toBe("20");
    expect(separator.getAttribute("aria-valuemax")).toBe("80");
    expect(separator.getAttribute("aria-controls")).toBe("primary-pane");
  });

  it("omits aria-valuemax before layout when max-size is unbounded", () => {
    const element = document.createElement("box-split-view") as SplitView;
    element.resizable = true;
    element.sizedPane = "secondary";
    document.body.append(element);
    const { separator } = parts(element);
    expect(element.maxSize).toBe(Number.POSITIVE_INFINITY);
    expect(element.size).toBe(320);
    expect(separator.hasAttribute("aria-valuemax")).toBe(false);
  });

  it("remembers size and collapsed state across reloads with persist-key", () => {
    const first = createSized({ "persist-key": "lab" });
    press(parts(first).separator, "End");
    first.toggleCollapsed();
    expect(JSON.parse(localStorage.getItem("box-split-view:lab")!)).toEqual({ collapsed: "secondary", size: 720 });
    first.remove();

    const restored = vi.fn();
    const second = document.createElement("box-split-view") as SplitView;
    second.addEventListener("collapsed-changed", restored);
    for (const [name, value] of Object.entries({ resizable: "", "sized-pane": "secondary", size: "360", "max-size": "720", "persist-key": "lab" })) {
      second.setAttribute(name, value);
    }
    document.body.append(second);
    expect(second.size).toBe(720);
    expect(second.collapsed).toBe("secondary");
    expect(restored.mock.calls[0][0].detail).toEqual({ collapsed: "secondary", source: "restore" });
    // The authored size remains the reset target.
    second.collapsed = "";
    press(parts(second).separator, "Enter");
    expect(second.size).toBe(360);
  });

  it("restores when persist-key arrives after connection, as framework adapters set it", () => {
    localStorage.setItem("box-split-view:late", JSON.stringify({ collapsed: "", ratio: 0.6 }));
    const element = document.createElement("box-split-view") as SplitView;
    document.body.append(element);
    element.persistKey = "late";
    expect(element.ratio).toBe(0.6);
  });

  it("still works when storage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new DOMException("blocked", "SecurityError"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("blocked", "SecurityError"); });
    const element = createSized({ "persist-key": "blocked" });
    expect(element.size).toBe(360);
    element.toggleCollapsed();
    expect(element.collapsed).toBe("secondary");
  });

  it("ignores corrupt stored state", () => {
    localStorage.setItem("box-split-view:bad", "{not json");
    const element = createSized({ "persist-key": "bad" });
    expect(element.size).toBe(360);
    expect(element.collapsed).toBe("");
  });

  it("normalises unknown values and reflects the numeric properties", () => {
    const element = document.createElement("box-split-view") as SplitView;
    element.setAttribute("collapsed", "sideways");
    element.setAttribute("sized-pane", "middle");
    element.setAttribute("size", "wide");
    document.body.append(element);
    expect(element.collapsed).toBe("");
    expect(element.sizedPane).toBe("");
    expect(element.size).toBe(320);
    element.maxSize = 500;
    expect(element.getAttribute("max-size")).toBe("500");
    element.maxSize = Number.POSITIVE_INFINITY;
    expect(element.hasAttribute("max-size")).toBe(false);
    element.minOther = 300;
    element.minSize = 100;
    element.persistKey = "";
    expect(element.minOther).toBe(300);
    expect(element.minSize).toBe(100);
    expect(element.hasAttribute("persist-key")).toBe(false);
  });

  it("stops observing layout when disconnected", () => {
    const observe = vi.fn();
    const disconnect = vi.fn();
    vi.stubGlobal("ResizeObserver", class { observe = observe; disconnect = disconnect; unobserve = vi.fn(); });
    try {
      const element = createSized();
      expect(observe).toHaveBeenCalledWith(element);
      element.remove();
      expect(disconnect).toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
