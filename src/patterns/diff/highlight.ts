/**
 * Syntax colouring for `box-diff-viewer`, loaded only when `language` is set.
 *
 * Uses the same Lezer parsers and the same tag → `--boe-code-*` mapping as
 * `box-code-editor`, so a diff and an editor colour code identically. Each
 * side is parsed as a whole document (comments and template strings can span
 * lines), then the tokens are cut at line boundaries and at the word-level
 * `<del>`/`<ins>` segments, so changed tokens stay marked on top of the syntax
 * colours.
 */
import { javascriptLanguage, typescriptLanguage } from "@codemirror/lang-javascript";
import { goLanguage } from "@codemirror/lang-go";
import { highlightTree, tagHighlighter, tags } from "@lezer/highlight";

import type { DiffLine } from "./types.js";

export type DiffHighlightLanguage = "javascript" | "typescript" | "go" | "json";

const highlighter = tagHighlighter([
  { tag: tags.controlKeyword, class: "boe-hl-control" },
  { tag: [tags.keyword, tags.moduleKeyword, tags.definitionKeyword, tags.operatorKeyword], class: "boe-hl-keyword" },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], class: "boe-hl-function" },
  { tag: [tags.typeName, tags.className, tags.namespace], class: "boe-hl-type" },
  { tag: tags.propertyName, class: "boe-hl-property" },
  { tag: [tags.variableName, tags.definition(tags.variableName)], class: "boe-hl-variable" },
  { tag: [tags.string, tags.special(tags.string)], class: "boe-hl-string" },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], class: "boe-hl-number" },
  { tag: tags.comment, class: "boe-hl-comment" },
  { tag: [tags.punctuation, tags.bracket, tags.operator, tags.separator], class: "boe-hl-punctuation" },
]);

/** Colours mirror `box-code-editor`'s defaults; override with the same `--boe-code-*` properties. */
export const diffHighlightStyles = `
  .boe-hl-control { --boe-hl: var(--boe-code-control, var(--boe-code-keyword, var(--boe-token-surface-surface-brand, #0061d5))); }
  .boe-hl-keyword { --boe-hl: var(--boe-code-keyword, var(--boe-token-surface-surface-brand, #0061d5)); }
  .boe-hl-function { --boe-hl: var(--boe-code-function, var(--boe-token-surface-surface-brand, #0061d5)); }
  .boe-hl-type { --boe-hl: var(--boe-code-type, var(--boe-token-surface-surface-brand, #0061d5)); }
  .boe-hl-property { --boe-hl: var(--boe-code-property, var(--boe-token-text-text, #222)); }
  .boe-hl-variable { --boe-hl: var(--boe-code-variable, var(--boe-token-text-text, #222)); }
  .boe-hl-string { --boe-hl: var(--boe-code-string, var(--boe-token-text-status-text-success, #138a58)); }
  .boe-hl-number { --boe-hl: var(--boe-code-number, var(--boe-token-text-status-text-warning, #9a6500)); }
  .boe-hl-comment { --boe-hl: var(--boe-code-comment, var(--boe-token-text-text-secondary, #666)); font-style: var(--boe-code-comment-style, normal); }
  .boe-hl-punctuation { --boe-hl: var(--boe-code-punctuation, var(--boe-token-text-text, #222)); }
  [class^="boe-hl-"] { color: var(--boe-hl); }

  /* On the tinted word-level marks, pull each syntax colour toward the text
     colour: that raises contrast against the tint in light and dark alike. */
  :is(del, ins) [class^="boe-hl-"] { color: color-mix(in srgb, var(--boe-hl) 60%, var(--boe-token-text-text, #222)); }

  /* Added runs are marked by more than a hue once syntax colours join in. */
  [data-highlight] ins { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 2px; }
`;

interface Span {
  from: number;
  to: number;
  className: string;
}

const parserFor = (language: DiffHighlightLanguage): typeof javascriptLanguage.parser =>
  language === "typescript" ? typescriptLanguage.parser
    : language === "go" ? goLanguage.parser
    : javascriptLanguage.parser;

const escapeHtml = (value: string): string =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

/** Per-line syntax spans for one side of the comparison, with offsets relative to each line. */
export class SideHighlight {
  private readonly lines: Span[][];

  constructor(text: string, language: DiffHighlightLanguage) {
    // Match the engine's line model so line numbers address the same text.
    const normalized = text.replaceAll("\r\n", "\n").replaceAll("\r", "\n");
    const lineTexts = normalized.length ? normalized.split("\n") : [];
    const starts: number[] = [];
    let offset = 0;
    for (const line of lineTexts) {
      starts.push(offset);
      offset += line.length + 1;
    }
    this.lines = lineTexts.map(() => []);

    // JSON's top-level object would parse as a JS block; as an expression it
    // tokenises as data. The wrapper shifts offsets by one.
    const shift = language === "json" ? 1 : 0;
    const source = language === "json" ? `(${normalized}\n)` : normalized;
    const tree = parserFor(language).parse(source);
    let line = 0;
    highlightTree(tree, highlighter, (rawFrom, rawTo, className) => {
      let from = rawFrom - shift;
      const to = Math.min(rawTo - shift, normalized.length);
      if (from < 0) from = 0;
      // Advance to the line holding `from`, then cut the span at line ends.
      while (line + 1 < starts.length && starts[line + 1]! <= from) line += 1;
      let index = line;
      while (from < to && index < lineTexts.length) {
        const lineStart = starts[index]!;
        const lineEnd = lineStart + lineTexts[index]!.length;
        const end = Math.min(to, lineEnd);
        if (end > from) this.lines[index]!.push({ from: from - lineStart, to: end - lineStart, className });
        from = lineEnd + 1;
        index += 1;
      }
    });
  }

  /** Coloured markup for a diff line, keeping its word-level `<del>`/`<ins>` marks. */
  lineHtml(line: DiffLine): string {
    const spans = this.lines[line.number - 1] ?? [];
    const segments = line.segments ?? [{ kind: "equal" as const, text: line.text }];
    let offset = 0;
    let html = "";
    for (const segment of segments) {
      const inner = this.colour(segment.text, offset, spans);
      offset += segment.text.length;
      html += segment.kind === "removed" ? `<del>${inner}</del>` : segment.kind === "added" ? `<ins>${inner}</ins>` : inner;
    }
    return html;
  }

  /** Wrap `text` (which starts at `start` in its line) in the syntax spans that overlap it. */
  private colour(text: string, start: number, spans: Span[]): string {
    const end = start + text.length;
    let cursor = start;
    let html = "";
    for (const span of spans) {
      if (span.to <= cursor || span.from >= end) continue;
      const from = Math.max(span.from, cursor);
      const to = Math.min(span.to, end);
      if (from > cursor) html += escapeHtml(text.slice(cursor - start, from - start));
      html += `<span class="${span.className}">${escapeHtml(text.slice(from - start, to - start))}</span>`;
      cursor = to;
    }
    if (cursor < end) html += escapeHtml(text.slice(cursor - start));
    return html;
  }
}

/** Highlighters for both sides of a comparison. */
export const highlightDiff = (
  before: string,
  after: string,
  language: DiffHighlightLanguage,
): { before: SideHighlight; after: SideHighlight } => ({
  before: new SideHighlight(before, language),
  after: new SideHighlight(after, language),
});
