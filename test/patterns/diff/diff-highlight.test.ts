// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DiffViewer } from "../../../src/patterns/diff/diff-viewer.js";
import { SideHighlight, diffHighlightStyles, highlightDiff } from "../../../src/patterns/diff/highlight.js";

const classesIn = (html: string): string[] => [...html.matchAll(/class="(boe-hl-[a-z]+)"/g)].map(match => match[1]!);
const textOf = (html: string): string => {
  const div = document.createElement("div");
  div.innerHTML = html;
  return div.textContent ?? "";
};

describe("diff syntax highlighting (#639)", () => {
  it("colours keywords, strings and comments in JavaScript", () => {
    const side = new SideHighlight(`// greet\nconst name = "Box";`, "javascript");
    const comment = side.lineHtml({ number: 1, text: "// greet" });
    const code = side.lineHtml({ number: 2, text: `const name = "Box";` });
    expect(classesIn(comment)).toEqual(["boe-hl-comment"]);
    expect(classesIn(code)).toEqual(expect.arrayContaining(["boe-hl-keyword", "boe-hl-string"]));
    expect(textOf(code)).toBe(`const name = "Box";`);
    // Markup in source is escaped, never interpreted.
    expect(new SideHighlight(`const t = "<b>";`, "javascript").lineHtml({ number: 1, text: `const t = "<b>";` })).toContain("&lt;b&gt;");
  });

  it("keeps a multi-line comment coloured on every line it spans", () => {
    const side = new SideHighlight("/* one\ntwo */\nlet x = 1;", "typescript");
    expect(classesIn(side.lineHtml({ number: 1, text: "/* one" }))).toEqual(["boe-hl-comment"]);
    expect(classesIn(side.lineHtml({ number: 2, text: "two */" }))).toEqual(["boe-hl-comment"]);
    expect(classesIn(side.lineHtml({ number: 3, text: "let x = 1;" }))).toContain("boe-hl-number");
  });

  it("highlights Go and JSON", () => {
    const go = new SideHighlight(`func main() {\n\treturn "ok"\n}`, "go");
    expect(classesIn(go.lineHtml({ number: 1, text: "func main() {" }))).toContain("boe-hl-keyword");
    expect(classesIn(go.lineHtml({ number: 2, text: `\treturn "ok"` }))).toEqual(expect.arrayContaining(["boe-hl-control", "boe-hl-string"]));
    const json = new SideHighlight(`{\n  "name": "Box",\n  "count": 2\n}`, "json");
    expect(classesIn(json.lineHtml({ number: 2, text: `  "name": "Box",` }))).toContain("boe-hl-string");
    expect(classesIn(json.lineHtml({ number: 3, text: `  "count": 2` }))).toContain("boe-hl-number");
  });

  it("layers syntax colour inside the word-level marks without losing them", () => {
    const { before, after } = highlightDiff(`client.folders.get("0")`, `client.folders.create("0")`, "javascript");
    const removed = before.lineHtml({
      number: 1,
      text: `client.folders.get("0")`,
      segments: [{ kind: "equal", text: "client.folders." }, { kind: "removed", text: `get("0")` }],
    });
    const added = after.lineHtml({
      number: 1,
      text: `client.folders.create("0")`,
      segments: [{ kind: "equal", text: "client.folders." }, { kind: "added", text: `create("0")` }],
    });
    expect(removed).toMatch(/<del>.*boe-hl-string.*<\/del>/);
    expect(added).toMatch(/<ins>.*boe-hl-function.*<\/ins>/);
    expect(textOf(removed)).toBe(`client.folders.get("0")`);
    expect(textOf(added)).toBe(`client.folders.create("0")`);
  });

  it("treats CRLF input with the engine's line model and tolerates missing lines", () => {
    const side = new SideHighlight("let a = 1;\r\nlet b = 2;", "javascript");
    expect(textOf(side.lineHtml({ number: 2, text: "let b = 2;" }))).toBe("let b = 2;");
    expect(side.lineHtml({ number: 9, text: "x" })).toBe("x");
    expect(new SideHighlight("", "javascript").lineHtml({ number: 1, text: "" })).toBe("");
  });

  it("raises contrast on tinted marks and underlines added runs", () => {
    expect(diffHighlightStyles).toContain(':is(del, ins) [class^="boe-hl-"] { color: color-mix(in srgb, var(--boe-hl) 60%, var(--boe-token-text-text, #222)); }');
    expect(diffHighlightStyles).toContain("[data-highlight] ins { text-decoration: underline;");
    expect(diffHighlightStyles).toContain("var(--boe-code-keyword");
  });
});

describe("box-diff-viewer language attribute (#639)", () => {
  beforeEach(() => {
    DiffViewer.register();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  const create = (attrs: Record<string, string>): DiffViewer => {
    const viewer = document.createElement("box-diff-viewer") as DiffViewer;
    for (const [name, value] of Object.entries(attrs)) viewer.setAttribute(name, value);
    document.body.append(viewer);
    return viewer;
  };

  const scroller = (viewer: DiffViewer): HTMLElement => viewer.shadowRoot!.querySelector('[part="table"]')!.parentElement as HTMLElement;

  it("renders plain output unchanged without a language", async () => {
    const plain = create({ "before-text": `const a = "x";`, "after-text": `const a = "y";` });
    const html = plain.shadowRoot!.querySelector("tbody")!.innerHTML;
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(plain.language).toBe("plain");
    expect(plain.shadowRoot!.querySelector("tbody")!.innerHTML).toBe(html);
    expect(html).not.toContain("boe-hl-");
    expect(plain.shadowRoot!.querySelector("style[data-highlight]")).toBeNull();
    expect(scroller(plain).dataset.highlight).toBeUndefined();
  });

  it("colours both sides in split and inline modes once the highlighter loads", async () => {
    const viewer = create({ language: "js", "before-text": `const a = "x";\n// keep`, "after-text": `const a = "y";\n// keep` });
    expect(viewer.language).toBe("javascript");
    await vi.waitFor(() => expect(scroller(viewer).dataset.highlight).toBe("javascript"));
    const cells = [...viewer.shadowRoot!.querySelectorAll('[part="cell"]')];
    expect(cells.some(cell => cell.getAttribute("data-side") === "before" && cell.innerHTML.includes("boe-hl-keyword"))).toBe(true);
    expect(cells.some(cell => cell.getAttribute("data-side") !== "before" && cell.innerHTML.includes("boe-hl-comment"))).toBe(true);
    expect(viewer.shadowRoot!.querySelectorAll("del, ins").length).toBeGreaterThan(0);
    expect(viewer.shadowRoot!.querySelectorAll("style[data-highlight]")).toHaveLength(1);

    viewer.mode = "inline";
    expect(viewer.shadowRoot!.querySelector("tbody")!.innerHTML).toContain("boe-hl-keyword");

    viewer.language = "plain";
    expect(viewer.hasAttribute("language")).toBe(false);
    expect(viewer.shadowRoot!.querySelector("tbody")!.innerHTML).not.toContain("boe-hl-");
    expect(scroller(viewer).dataset.highlight).toBeUndefined();
  });

  it("ignores a highlighter result for inputs that have since changed", async () => {
    const viewer = create({ language: "typescript", "before-text": "let a = 1;", "after-text": "let a = 2;" });
    viewer.afterText = "let a = 3;";
    await vi.waitFor(() => expect(scroller(viewer).dataset.highlight).toBe("typescript"));
    expect(viewer.shadowRoot!.querySelector("tbody")!.textContent).toContain("let a = 3;");
  });

  it("normalises unknown and prototype-shaped languages to plain", () => {
    const viewer = create({ language: "constructor" });
    expect(viewer.language).toBe("plain");
    viewer.setAttribute("language", "rust");
    expect(viewer.language).toBe("plain");
    viewer.language = "go";
    expect(viewer.getAttribute("language")).toBe("go");
  });
});
