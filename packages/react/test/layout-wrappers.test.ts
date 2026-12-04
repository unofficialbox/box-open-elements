import { act, createElement, createRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  EmptyState,
  SidebarToggleButton,
  SplitView,
  type EmptyStateRef,
  type SidebarToggleButtonRef,
  type SplitViewCollapsed,
  type SplitViewRef,
} from "../src/index.js";
import { SplitView as SplitViewSubpath } from "../src/split-view.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = "";
  localStorage.clear();
});
function mount(): Root {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  return root;
}

describe("Layout wrappers (#636)", () => {
  it("exports each wrapper from its own subpath as the same component", () => {
    expect(SplitViewSubpath).toBe(SplitView);
    expect(SplitView.displayName).toBe("SplitView");
    expect(SidebarToggleButton.displayName).toBe("SidebarToggleButton");
    expect(EmptyState.displayName).toBe("EmptyState");
  });

  it("SplitView syncs ratio props, forwards its ref and surfaces typed events", () => {
    const host = mount();
    const ref = createRef<SplitViewRef>();
    const ratioChanged = vi.fn();
    const dismissed = vi.fn();
    act(() => host.render(createElement(SplitView, {
      ref, label: "Review", ratio: 0.45, resizable: true, collapse: "auto", detailOpen: true,
      onRatioChanged: ratioChanged, onDetailDismissed: dismissed,
    }, createElement("div", { slot: "primary" }, "List"), createElement("div", {}, "Detail"))));
    const element = ref.current!;
    expect(element.tagName.toLowerCase()).toBe("box-split-view");
    expect(element.ratio).toBe(0.45);
    expect(element.resizable).toBe(true);
    expect(element.collapse).toBe("auto");
    expect(element.detailOpen).toBe(true);
    expect(element.label).toBe("Review");
    expect(element.textContent).toBe("ListDetail");

    act(() => {
      element.dispatchEvent(new CustomEvent("ratio-changed", { detail: { ratio: 0.5 } }));
      element.dispatchEvent(new CustomEvent("detail-dismissed", { detail: { source: "escape" } }));
    });
    expect(ratioChanged.mock.calls[0][0].detail).toEqual({ ratio: 0.5 });
    expect(dismissed.mock.calls[0][0].detail).toEqual({ source: "escape" });
  });

  it("SplitView syncs pixel sizing and reports size and collapse changes", () => {
    const host = mount();
    const ref = createRef<SplitViewRef>();
    const sizeChanged = vi.fn();
    const collapsedChanged = vi.fn();
    act(() => host.render(createElement(SplitView, {
      ref, resizable: true, sizedPane: "secondary", defaultSize: 360, minSize: 260, maxSize: 720, minOther: 420,
      onSizeChanged: sizeChanged, onCollapsedChanged: collapsedChanged,
    })));
    const element = ref.current!;
    expect(element.getAttribute("sized-pane")).toBe("secondary");
    expect(element.size).toBe(360);
    expect([element.minSize, element.maxSize, element.minOther]).toEqual([260, 720, 420]);

    const separator = element.shadowRoot!.querySelector('[part="separator"]') as HTMLElement;
    act(() => { separator.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true })); });
    expect(sizeChanged.mock.calls[0][0].detail).toEqual({ size: 720, source: "keyboard" });
    act(() => element.toggleCollapsed());
    expect(collapsedChanged.mock.calls[0][0].detail).toEqual({ collapsed: "secondary", source: "api" });

    // Supplied props are controlled.
    act(() => host.render(createElement(SplitView, { ref, sizedPane: "secondary", size: 300, collapsed: "" })));
    expect(element.size).toBe(300);
    expect(element.collapsed).toBe("");
  });

  it("SplitView restores persisted state before React's first layout effect", () => {
    localStorage.setItem("box-split-view:lab", JSON.stringify({ collapsed: "secondary", size: 500 }));
    const host = mount();
    const ref = createRef<SplitViewRef>();
    let seenOnMount: SplitViewCollapsed | undefined;
    function Probe() {
      return createElement(SplitView, {
        ref: (node: SplitViewRef | null) => {
          ref.current = node;
          if (node && seenOnMount === undefined) seenOnMount = node.collapsed;
        },
        resizable: true, sizedPane: "secondary", defaultSize: 360, persistKey: "lab",
      });
    }
    act(() => host.render(createElement(Probe)));
    expect(seenOnMount).toBe("secondary");
    expect(ref.current!.size).toBe(500);
  });

  it("SidebarToggleButton syncs props, forwards its ref and reports detail.expanded", () => {
    const host = mount();
    const ref = createRef<SidebarToggleButtonRef>();
    const toggled = vi.fn();
    act(() => host.render(createElement(SidebarToggleButton, {
      ref, expanded: true, controls: "details", direction: "right", label: "Toggle details", onToggle: toggled,
    })));
    const button = ref.current!.shadowRoot!.querySelector("button")!;
    expect(ref.current!.controls).toBe("details");
    // ID references don't cross the shadow boundary (#643); no broken aria-controls.
    expect(button.hasAttribute("aria-controls")).toBe(false);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(button.dataset.direction).toBe("right");
    expect(button.getAttribute("aria-label")).toBe("Toggle details");
    act(() => button.click());
    expect(toggled.mock.calls[0][0].detail).toEqual({ expanded: false });
    act(() => host.render(createElement(SidebarToggleButton, { ref, disabled: true })));
    expect(button.disabled).toBe(true);
  });

  it("EmptyState syncs its copy and reports the action", () => {
    const host = mount();
    const ref = createRef<EmptyStateRef>();
    const action = vi.fn();
    act(() => host.render(createElement(EmptyState, {
      ref, heading: "No requests yet", message: "Run the lab.", description: "Calls show here.", actionLabel: "Run", onAction: action,
    })));
    const element = ref.current!;
    expect(element.heading).toBe("No requests yet");
    expect(element.getAttribute("description")).toBe("Calls show here.");
    expect(element.shadowRoot!.querySelector('[part~="message"]')!.textContent).toBe("Run the lab.");
    act(() => (element.shadowRoot!.querySelector('[part="action"]') as HTMLButtonElement).click());
    expect(action.mock.calls[0][0].detail).toEqual({ action: "primary", label: "Run" });
  });

  it("composes an editor with a resizable details pane and a toggle button", () => {
    const host = mount();
    const splitRef = createRef<SplitViewRef>();
    const toggleRef = createRef<SidebarToggleButtonRef>();
    function Lab() {
      const [collapsed, setCollapsed] = useState<SplitViewCollapsed>("");
      return createElement("div", {},
        createElement(SidebarToggleButton, {
          ref: toggleRef, controls: "details", direction: "right", label: "Toggle details",
          expanded: collapsed !== "secondary",
          onToggle: event => setCollapsed(event.detail.expanded ? "" : "secondary"),
        }),
        createElement(SplitView, {
          ref: splitRef, label: "Editor", resizable: true, sizedPane: "secondary", defaultSize: 360,
          minSize: 260, maxSize: 720, minOther: 420, collapsed,
          onCollapsedChanged: event => setCollapsed(event.detail.collapsed),
        },
          createElement("div", { slot: "primary" }, "Editor"),
          createElement("section", { id: "details" }, createElement(EmptyState, { heading: "No requests yet" })),
        ),
      );
    }
    act(() => host.render(createElement(Lab)));
    const button = toggleRef.current!.shadowRoot!.querySelector("button")!;
    const split = splitRef.current!;

    button.focus();
    act(() => button.click());
    expect(split.collapsed).toBe("secondary");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(toggleRef.current!.shadowRoot!.activeElement).toBe(button);
    expect(split.shadowRoot!.querySelector('[part="secondary"]')!.hasAttribute("inert")).toBe(true);

    // Expanding from the split view's own rail keeps the toggle in step.
    act(() => (split.shadowRoot!.querySelector('[part="rail-button"]') as HTMLButtonElement).click());
    expect(split.collapsed).toBe("");
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });
});
