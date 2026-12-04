// @vitest-environment jsdom

import { describe, expect, it } from "vitest";

import {
  boxLanguageGlyphNames,
  boxUiControlGlyphNames,
  boxUiGlyphs,
  iconForLanguage,
  iconNameForLanguage,
  labelForLanguage,
} from "../../src/foundations/icons/ui/index.js";
import { resolveDesignIcon } from "../../src/foundations/tokens/index.js";
import { registerBoxDefaultDesignSystem } from "../../src/foundations/tokens/box-defaults.js";
import { registerBoxDarkDesignSystem } from "../../src/foundations/tokens/box-dark.js";
import { IconButton } from "../../src/components/actions/icon-button.js";

describe("UI and language glyphs (#637)", () => {
  registerBoxDarkDesignSystem();
  registerBoxDefaultDesignSystem({ setActive: true });

  it("ships every requested name", () => {
    expect([...boxUiControlGlyphNames, ...boxLanguageGlyphNames].sort()).toEqual(Object.keys(boxUiGlyphs).sort());
    expect(boxUiControlGlyphNames).toEqual([
      "chevron-up", "chevron-down", "chevron-left", "chevron-right",
      "collapse-panel-left", "collapse-panel-right", "external-link", "copy", "close",
      "power", "play-triangle",
    ]);
    expect(boxLanguageGlyphNames).toEqual([
      "lang-javascript", "lang-typescript", "lang-python", "lang-go", "lang-json", "lang-shell", "file-code",
    ]);
  });

  it("draws every glyph on a 16px grid in the line style with currentColor", () => {
    for (const [name, svg] of Object.entries(boxUiGlyphs)) {
      const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
      const root = doc.documentElement;
      expect(root.tagName, name).toBe("svg");
      expect(root.getAttribute("viewBox"), name).toBe("0 0 16 16");
      expect(root.getAttribute("stroke"), name).toBe("currentColor");
      expect(root.getAttribute("fill"), name).toBe("none");
      expect(root.getAttribute("stroke-width"), name).toBe("1.5");
      expect(root.getAttribute("aria-hidden"), name).toBe("true");
      expect(root.getAttribute("focusable"), name).toBe("false");
      // No hard-coded paint: every shape inherits currentColor.
      expect(svg, name).not.toMatch(/#[0-9a-f]{3,6}/i);
      expect(root.children.length, name).toBeGreaterThan(0);
    }
  });

  it("resolves through resolveDesignIcon in box-default and box-dark", () => {
    for (const system of ["box-default", "box-dark"]) {
      expect(resolveDesignIcon("lang-javascript", system)).toBe(boxUiGlyphs["lang-javascript"]);
      expect(resolveDesignIcon("chevron-down", system)).toBe(boxUiGlyphs["chevron-down"]);
      expect(resolveDesignIcon("close", system)).toMatch(/^<svg /);
    }
  });

  it("works with box-icon-button icon names", () => {
    IconButton.register();
    const button = document.createElement("box-icon-button") as IconButton;
    button.setAttribute("label", "Collapse details");
    button.setAttribute("icon", "collapse-panel-right");
    document.body.append(button);
    const icon = button.shadowRoot!.querySelector("[data-icon-source]");
    expect(icon?.getAttribute("data-icon-source")).toBe("design-system");
    expect(icon?.innerHTML).toContain('viewBox="0 0 16 16"');
    button.remove();
  });

  it("offers power and a bare play triangle for round icon buttons (#648)", () => {
    IconButton.register();
    for (const name of ["power", "play-triangle"]) {
      expect(resolveDesignIcon(name, "box-default")).toBe(boxUiGlyphs[name as keyof typeof boxUiGlyphs]);
      expect(resolveDesignIcon(name, "box-dark")).toBe(boxUiGlyphs[name as keyof typeof boxUiGlyphs]);
      const button = document.createElement("box-icon-button") as IconButton;
      button.setAttribute("label", name === "power" ? "Connect" : "Run code");
      button.setAttribute("icon", name);
      document.body.append(button);
      const icon = button.shadowRoot!.querySelector("[data-icon-source]");
      expect(icon?.getAttribute("data-icon-source"), name).toBe("design-system");
      button.remove();
    }
    // The plain triangle has no enclosing circle, unlike the iconography's play.
    expect(boxUiGlyphs["play-triangle"]).not.toContain("<circle");
    expect(boxUiGlyphs["play-triangle"].match(/<path /g)).toHaveLength(1);
    // Power: a stem plus a broken ring, not a closed circle.
    expect(boxUiGlyphs.power.match(/<path /g)).toHaveLength(2);
    expect(boxUiGlyphs.power).not.toContain("<circle");
  });

  it("maps languages and extensions to glyphs and labels", () => {
    expect(iconNameForLanguage("javascript")).toBe("lang-javascript");
    expect(iconNameForLanguage("JS")).toBe("lang-javascript");
    expect(iconNameForLanguage(".tsx")).toBe("lang-typescript");
    expect(iconNameForLanguage("py")).toBe("lang-python");
    expect(iconNameForLanguage("golang")).toBe("lang-go");
    expect(iconNameForLanguage("jsonc")).toBe("lang-json");
    expect(iconNameForLanguage("bash")).toBe("lang-shell");
    expect(iconNameForLanguage("rust")).toBe("file-code");
    expect(iconNameForLanguage(undefined)).toBe("file-code");
    expect(iconNameForLanguage("constructor")).toBe("file-code");
    expect(labelForLanguage("ts")).toBe("TypeScript");
    expect(labelForLanguage("sh")).toBe("Shell");
    expect(labelForLanguage("")).toBe("Code");
    expect(iconForLanguage("go")).toBe(boxUiGlyphs["lang-go"]);
  });
});
