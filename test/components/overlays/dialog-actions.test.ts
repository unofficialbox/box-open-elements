// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Dialog } from "../../../src/components/overlays/dialog.js";

const visibleButtons = (element: Dialog): HTMLButtonElement[] =>
  [...element.shadowRoot!.querySelectorAll<HTMLButtonElement>('[part="footer"] button')].filter(button => !button.hidden);

describe("Dialog actions (#644)", () => {
  beforeEach(() => {
    Dialog.register();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("shows exactly one Close button in single-action mode and focuses it on open", async () => {
    const element = document.createElement("box-dialog") as Dialog;
    element.actions = "single";
    element.heading = "Compare with a working solution";
    document.body.append(element);
    element.show();
    await Promise.resolve();

    const buttons = visibleButtons(element);
    expect(buttons).toHaveLength(1);
    expect(buttons[0]!.getAttribute("part")).toBe("confirm");
    expect(buttons[0]!.textContent).toBe("Close");
    expect(element.shadowRoot!.activeElement).toBe(buttons[0]);
    const css = element.shadowRoot!.querySelector("style")!.textContent!;
    expect(css).toContain('[part="cancel"][hidden]');
  });

  it("labels the single button with confirm-label and accepts the acknowledge alias", async () => {
    const element = document.createElement("box-dialog") as Dialog;
    element.setAttribute("actions", "acknowledge");
    element.confirmLabel = "Got it";
    document.body.append(element);
    element.show();
    expect(element.actions).toBe("single");
    expect(visibleButtons(element).map(button => button.textContent)).toEqual(["Got it"]);
  });

  it("closes from the single button with confirm", () => {
    const element = document.createElement("box-dialog") as Dialog;
    element.actions = "single";
    const confirmed = vi.fn();
    element.addEventListener("confirm", confirmed);
    document.body.append(element);
    element.show();
    visibleButtons(element)[0]!.click();
    expect(confirmed).toHaveBeenCalledOnce();
    expect(element.open).toBe(false);
  });

  it("still fires cancel on Escape and on the backdrop in single-action mode", () => {
    const element = document.createElement("box-dialog") as Dialog;
    element.actions = "single";
    const cancelled = vi.fn();
    element.addEventListener("cancel", cancelled);
    document.body.append(element);

    element.show();
    element.shadowRoot!.querySelector('[part="dialog"]')!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(cancelled).toHaveBeenCalledTimes(1);
    expect(element.open).toBe(false);

    element.show();
    (element.shadowRoot!.querySelector('[part="backdrop"]') as HTMLElement).click();
    expect(cancelled).toHaveBeenCalledTimes(2);
    expect(element.open).toBe(false);
  });

  it("fires cancel on a backdrop dismissal in the default mode too", () => {
    const element = document.createElement("box-dialog") as Dialog;
    const cancelled = vi.fn();
    element.addEventListener("cancel", cancelled);
    document.body.append(element);
    element.show();
    (element.shadowRoot!.querySelector('[part="backdrop"]') as HTMLElement).click();
    expect(cancelled).toHaveBeenCalledOnce();
    expect(element.open).toBe(false);
  });

  it("keeps both buttons by default with a configurable cancel label", () => {
    const element = document.createElement("box-dialog") as Dialog;
    document.body.append(element);
    element.show();
    expect(element.actions).toBe("default");
    expect(element.cancelLabel).toBe("Cancel");
    expect(visibleButtons(element).map(button => button.textContent)).toEqual(["Cancel", "Confirm"]);
    element.cancelLabel = "Keep editing";
    element.confirmLabel = "Discard";
    expect(visibleButtons(element).map(button => button.textContent)).toEqual(["Keep editing", "Discard"]);
  });

  it("restores the cancel button when leaving single-action mode", () => {
    const element = document.createElement("box-dialog") as Dialog;
    element.actions = "single";
    document.body.append(element);
    element.show();
    expect(visibleButtons(element)).toHaveLength(1);
    element.actions = "default";
    expect(element.hasAttribute("actions")).toBe(false);
    expect(visibleButtons(element).map(button => button.textContent)).toEqual(["Cancel", "Confirm"]);
  });
});
