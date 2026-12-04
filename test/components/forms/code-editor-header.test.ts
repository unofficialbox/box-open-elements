import { afterEach, describe, expect, it } from "vitest";
import { CodeEditor } from "../../../src/components/forms/code-editor.js";
import { CodeFileHeader } from "../../../src/components/output/code-file-header.js";

Object.defineProperty(document, "execCommand", { configurable: true, value: () => false });
Object.defineProperty(Range.prototype, "getClientRects", { configurable: true, value: () => [] });
Object.defineProperty(Range.prototype, "getBoundingClientRect", { configurable: true, value: () => new DOMRect() });

afterEach(() => {
  document.body.replaceChildren();
});

describe("box-code-editor header slot (#641)", () => {
  it("places a box-code-file-header above the editor as one surface", async () => {
    CodeEditor.register();
    CodeFileHeader.register();
    const editor = document.createElement("box-code-editor") as CodeEditor;
    document.body.append(editor);
    const editorPart = editor.shadowRoot!.querySelector("[part=editor]")!;
    expect(editorPart.hasAttribute("data-has-header")).toBe(false);

    const header = document.createElement("box-code-file-header") as CodeFileHeader;
    header.slot = "header";
    header.fileName = "lab.ts";
    editor.append(header);
    await new Promise(resolve => setTimeout(resolve, 0)); // slotchange is async

    const slot = editor.shadowRoot!.querySelector("slot[name=header]") as HTMLSlotElement;
    expect(slot.assignedElements()).toEqual([header]);
    expect(slot.nextElementSibling).toBe(editorPart);
    expect(editorPart.hasAttribute("data-has-header")).toBe(true);

    header.remove();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(editorPart.hasAttribute("data-has-header")).toBe(false);
  });
});
