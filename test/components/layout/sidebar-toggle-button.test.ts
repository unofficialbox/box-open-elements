// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  SidebarToggleButton,
} from "../../../src/components/layout/sidebar-toggle-button.js";

describe("SidebarToggleButton", () => {
  beforeEach(() => {
    SidebarToggleButton.register();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders an expanded button with a default accessible label", () => {
    const element = document.createElement("box-sidebar-toggle-button") as SidebarToggleButton;
    document.body.append(element);

    const button = element.shadowRoot?.querySelector('[part="button"]');
    expect(button?.getAttribute("aria-label")).toBe("Toggle sidebar");
    expect(button?.getAttribute("aria-expanded")).toBe("true");
    expect(element.expanded).toBe(true);
  });

  describe("controls across the shadow boundary (#643)", () => {
    // jsdom has no ARIA element reflection; model the browser property so the
    // reflected relationship can be observed.
    const reflected = new WeakMap<Element, Element[] | null>();
    const install = (): void => {
      Object.defineProperty(HTMLButtonElement.prototype, "ariaControlsElements", {
        configurable: true,
        get(this: Element) { return reflected.get(this) ?? null; },
        set(this: Element, value: Element[] | null) { reflected.set(this, value); },
      });
    };
    const uninstall = (): void => {
      delete (HTMLButtonElement.prototype as { ariaControlsElements?: unknown }).ariaControlsElements;
    };
    afterEach(uninstall);

    const innerButton = (element: SidebarToggleButton) =>
      element.shadowRoot!.querySelector('[part="button"]') as HTMLButtonElement & { ariaControlsElements?: Element[] | null };

    it("never writes an aria-controls ID that cannot resolve inside the shadow root", () => {
      const panel = document.createElement("nav");
      panel.id = "primary-sidebar";
      const element = document.createElement("box-sidebar-toggle-button") as SidebarToggleButton;
      element.controls = "primary-sidebar";
      document.body.append(panel, element);
      const button = innerButton(element);
      expect(button.hasAttribute("aria-controls")).toBe(false);
      // The ID would be meaningless from inside the shadow root.
      expect(element.shadowRoot!.getElementById("primary-sidebar")).toBeNull();
      expect(element.controls).toBe("primary-sidebar");
    });

    it("relates a light-DOM toggle to a light-DOM panel through element reflection", () => {
      install();
      const panel = document.createElement("nav");
      panel.id = "primary-sidebar";
      const element = document.createElement("box-sidebar-toggle-button") as SidebarToggleButton;
      element.controls = "primary-sidebar";
      document.body.append(panel, element);
      const button = innerButton(element);
      expect(button.ariaControlsElements).toEqual([panel]);
      expect(button.hasAttribute("aria-controls")).toBe(false);

      element.controls = "missing";
      expect(button.ariaControlsElements).toBeNull();
      element.removeAttribute("controls");
      expect(button.ariaControlsElements).toBeNull();
    });

    it("resolves a panel rendered after the toggle in the same task", async () => {
      install();
      const element = document.createElement("box-sidebar-toggle-button") as SidebarToggleButton;
      element.controls = "late-panel";
      document.body.append(element);
      const panel = document.createElement("aside");
      panel.id = "late-panel";
      document.body.append(panel);
      await Promise.resolve();
      expect(innerButton(element).ariaControlsElements).toEqual([panel]);
    });

    it("resolves within the host's own shadow tree when nested in a component", () => {
      install();
      const outer = document.createElement("div");
      document.body.append(outer);
      const shadow = outer.attachShadow({ mode: "open" });
      const panel = document.createElement("section");
      panel.id = "details";
      const element = document.createElement("box-sidebar-toggle-button") as SidebarToggleButton;
      element.controls = "details";
      shadow.append(panel, element);
      expect(innerButton(element).ariaControlsElements).toEqual([panel]);
    });
  });

  it("toggles expanded state and emits a toggle event on click", () => {
    const element = document.createElement("box-sidebar-toggle-button") as SidebarToggleButton;
    document.body.append(element);

    const onToggle = vi.fn();
    element.addEventListener("toggle", onToggle);

    const button = element.shadowRoot?.querySelector('[part="button"]') as HTMLButtonElement;
    button.click();

    expect(element.expanded).toBe(false);
    expect(element.shadowRoot?.querySelector('[part="button"]')?.getAttribute("aria-expanded")).toBe("false");
    expect(onToggle).toHaveBeenCalledWith(expect.objectContaining({ detail: { expanded: false } }));

    // A second activation returns to expanded.
    (element.shadowRoot?.querySelector('[part="button"]') as HTMLButtonElement).click();
    expect(element.expanded).toBe(true);
    expect(onToggle).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { expanded: true } }));
  });

  it("does not toggle or emit while disabled", () => {
    const element = document.createElement("box-sidebar-toggle-button") as SidebarToggleButton;
    element.disabled = true;
    document.body.append(element);

    const onToggle = vi.fn();
    element.addEventListener("toggle", onToggle);

    const button = element.shadowRoot?.querySelector('[part="button"]') as HTMLButtonElement;
    expect(button.disabled).toBe(true);

    element.toggle();
    expect(element.expanded).toBe(true);
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("restores focus to the button after an attribute-driven re-render", () => {
    const element = document.createElement("box-sidebar-toggle-button") as SidebarToggleButton;
    document.body.append(element);

    const button = element.shadowRoot?.querySelector('[part="button"]') as HTMLButtonElement;
    button.focus();
    expect(element.shadowRoot?.activeElement?.getAttribute("part")).toBe("button");

    // Changing an unrelated observed attribute forces a full re-render.
    element.label = "Collapse navigation";
    expect(element.shadowRoot?.activeElement?.getAttribute("part")).toBe("button");
  });

  it("reflects direction and an action-aware tooltip title", () => {
    const element = document.createElement("box-sidebar-toggle-button") as SidebarToggleButton;
    document.body.append(element);
    const button = element.shadowRoot?.querySelector('[part="button"]') as HTMLButtonElement;

    // Expanded by default → tooltip offers to collapse.
    expect(button.dataset.direction).toBe("left");
    expect(button.title).toBe("Collapse sidebar");

    element.expanded = false;
    expect(button.title).toBe("Expand sidebar");

    element.direction = "right";
    expect(button.dataset.direction).toBe("right");
  });
});
