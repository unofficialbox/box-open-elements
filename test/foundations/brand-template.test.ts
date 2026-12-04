import { describe, expect, it } from "vitest";

import { boxDefaultDesignSystem } from "../../src/foundations/tokens/box-defaults.js";
import { boxDarkDesignSystem } from "../../src/foundations/tokens/box-dark.js";
import { normalizeDesignTokens } from "../../src/foundations/tokens/registry.js";

describe("Box Corporate Template (Q3 FY27) alignment (#640)", () => {
  it("puts Inter Display first in both built-in font stacks", () => {
    for (const system of [boxDefaultDesignSystem, boxDarkDesignSystem]) {
      const stack = String(system.tokens.FontFamilyBase);
      expect(stack.startsWith("'Inter Display', InterVariable, Inter,")).toBe(true);
      expect(stack.endsWith("sans-serif")).toBe(true);
    }
  });

  it("adds a container outline token separate from field strokes", () => {
    expect(boxDefaultDesignSystem.tokens.StrokeStrokeContainer).toBe("#d0d0d0");
    expect(boxDefaultDesignSystem.tokens.StrokeStroke).toBe("#e8e8e8");
    expect(boxDarkDesignSystem.tokens.StrokeStrokeContainer).toBe("#454545");
    expect(normalizeDesignTokens({ borderContainer: "#cccccc" })).toEqual({ StrokeStrokeContainer: "#cccccc" });
  });

  it("keeps the web-app values the brand table documents as deliberate differences", () => {
    // docs/foundations/brand.md explains each: they match the live Box web app,
    // which the strict webapp audit pins, and differ from the template by Δ1–2.
    expect(boxDefaultDesignSystem.tokens.SurfaceSurfaceBrand).toBe("#0061d5");
    expect(boxDefaultDesignSystem.tokens.SurfaceStatusSurfaceSuccess).toBe("#26c281");
    expect(boxDefaultDesignSystem.tokens.SurfaceStatusSurfaceInprogress).toBe("#f5b31b");
    expect(boxDefaultDesignSystem.tokens.SurfaceStatusSurfaceError).toBe("#ed3757");
  });
});
