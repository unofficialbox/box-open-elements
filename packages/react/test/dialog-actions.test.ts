import { act, createElement, createRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { Dialog } from "../src/index.js";
import type { Dialog as DialogElement } from "@unofficialbox/box-open-elements/dialog";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = "";
});

describe("Dialog actions and cancelLabel (#644)", () => {
  it("syncs single-action mode and a custom cancel label", () => {
    const host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    const ref = createRef<DialogElement>();
    act(() => root!.render(createElement(Dialog, { ref, open: true, heading: "Solution", actions: "single" })));
    expect(ref.current!.actions).toBe("single");
    expect(ref.current!.confirmLabel).toBe("Close");

    act(() => root!.render(createElement(Dialog, { ref, open: true, heading: "Discard?", actions: "default", cancelLabel: "Keep editing" })));
    expect(ref.current!.actions).toBe("default");
    expect(ref.current!.cancelLabel).toBe("Keep editing");
    expect(ref.current!.shadowRoot!.querySelector('[part="cancel"]')!.textContent).toBe("Keep editing");
  });
});
