/**
 * Small UI and language glyphs, drawn on a 16px grid for 16–20px use.
 *
 * Separate from the 150×150 illustrative Box iconography in
 * `foundations/icons`: these are single-weight line glyphs (1.5px stroke,
 * round caps and joins — the Box line style) painted with `currentColor`, so
 * they follow the surrounding text colour in every theme. They are tiny and
 * static, so importing them never pulls in the lazy iconography registry.
 *
 * `box-default` and `box-dark` register every glyph by name, so
 * `resolveDesignIcon("chevron-down")` and `<box-icon-button icon="lang-go">`
 * work without further setup.
 *
 * The language glyphs are generic letter badges, not the languages' logos.
 */

const glyph = (body: string): string =>
  `<svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" role="img" aria-hidden="true" focusable="false">${body}</svg>`;

/** A rounded badge outline the language glyphs share. */
const badge = '<rect x="1.75" y="1.75" width="12.5" height="12.5" rx="2.5"/>';

const p = (d: string): string => `<path d="${d}"/>`;

export const boxUiGlyphs = {
  "chevron-up": glyph(p("M4 10l4-4 4 4")),
  "chevron-down": glyph(p("M4 6l4 4 4-4")),
  "chevron-left": glyph(p("M10 4 6 8l4 4")),
  "chevron-right": glyph(p("M6 4l4 4-4 4")),
  "collapse-panel-left": glyph(`${badge}${p("M5.75 1.75v12.5")}${p("M10.5 6 8.5 8l2 2")}`),
  "collapse-panel-right": glyph(`${badge}${p("M10.25 1.75v12.5")}${p("M5.5 6l2 2-2 2")}`),
  "external-link": glyph(
    `${p("M9.25 2.75h4v4")}${p("M13.25 2.75 7.5 8.5")}${p("M11.5 9.75v2.75a.75.75 0 0 1-.75.75h-7a.75.75 0 0 1-.75-.75v-7a.75.75 0 0 1 .75-.75h2.75")}`,
  ),
  copy: glyph(
    `<rect x="5.25" y="5.25" width="8.5" height="8.5" rx="1.5"/>${p("M10.75 5.25V3.75a1.5 1.5 0 0 0-1.5-1.5h-5.5a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5h1.5")}`,
  ),
  close: glyph(p("M4 4l8 8M12 4l-8 8")),
  // IEC 5010 power symbol: a circle broken at the top, crossed by the stem.
  power: glyph(`${p("M8 1.75v6")}${p("M4.29 5.04A5.25 5.25 0 1 0 11.71 5.04")}`),
  // A bare triangle for round icon buttons, where `play` (triangle in a
  // circle) reads as a circle inside a circle. Its centroid sits on the grid
  // centre, which reads as optically centred.
  "play-triangle": glyph(p("M5.5 3.25v9.5L13 8z")),
  "file-code": glyph(
    `${p("M4 1.75h5l3.25 3.25v9.25H4z")}${p("M9 1.75V5h3.25")}${p("M6.75 8 5.75 9.5l1 1.5")}${p("M9.5 8l1 1.5-1 1.5")}`,
  ),
  "lang-javascript": glyph(
    `${badge}${p("M7 5v4.5a1.75 1.75 0 0 1-3.5 0")}${p("M12.25 5.9c-.35-.55-.95-.9-1.7-.9-1 0-1.75.6-1.75 1.4 0 1.85 3.6 1.1 3.6 3.15 0 .85-.8 1.45-1.85 1.45-.8 0-1.5-.35-1.9-.9")}`,
  ),
  "lang-typescript": glyph(
    `${badge}${p("M3.25 5h4M5.25 5v6.25")}${p("M12.25 5.9c-.35-.55-.95-.9-1.7-.9-1 0-1.75.6-1.75 1.4 0 1.85 3.6 1.1 3.6 3.15 0 .85-.8 1.45-1.85 1.45-.8 0-1.5-.35-1.9-.9")}`,
  ),
  "lang-python": glyph(
    `${badge}${p("M4 11.25V5h1.75a1.6 1.6 0 0 1 0 3.2H4")}${p("M8.75 7.5l1.75 3.5")}${p("M12.25 7.5l-2.75 5")}`,
  ),
  "lang-go": glyph(
    `${badge}${p("M7.25 6.1A2.6 2.6 0 1 0 7.5 9.6V8.4H5.75")}<circle cx="10.9" cy="9.1" r="1.85"/>`,
  ),
  "lang-json": glyph(
    `${p("M6 3.25c-1.1 0-1.75.6-1.75 1.75v1.5c0 .85-.5 1.5-1.5 1.5.95 0 1.5.6 1.5 1.5V11c0 1.15.65 1.75 1.75 1.75")}${p("M10 3.25c1.1 0 1.75.6 1.75 1.75v1.5c0 .85.5 1.5 1.5 1.5-.95 0-1.5.6-1.5 1.5V11c0 1.15-.65 1.75-1.75 1.75")}`,
  ),
  "lang-shell": glyph(`${badge}${p("M4.5 6l2.25 2-2.25 2")}${p("M8.5 10.25h3")}`),
} as const;

export type BoxUiGlyphName = keyof typeof boxUiGlyphs;

/** Glyph names for small UI controls (chevrons, panels, links, clipboard, dismiss, power, run). */
export const boxUiControlGlyphNames = [
  "chevron-up", "chevron-down", "chevron-left", "chevron-right",
  "collapse-panel-left", "collapse-panel-right", "external-link", "copy", "close",
  "power", "play-triangle",
] as const satisfies readonly BoxUiGlyphName[];

/** Glyph names for languages and code files. */
export const boxLanguageGlyphNames = [
  "lang-javascript", "lang-typescript", "lang-python", "lang-go", "lang-json", "lang-shell", "file-code",
] as const satisfies readonly BoxUiGlyphName[];

export type BoxLanguageGlyphName = (typeof boxLanguageGlyphNames)[number];

interface LanguageEntry {
  glyph: BoxLanguageGlyphName;
  label: string;
}

const LANGUAGES: Record<string, LanguageEntry> = {
  javascript: { glyph: "lang-javascript", label: "JavaScript" },
  typescript: { glyph: "lang-typescript", label: "TypeScript" },
  python: { glyph: "lang-python", label: "Python" },
  go: { glyph: "lang-go", label: "Go" },
  json: { glyph: "lang-json", label: "JSON" },
  shell: { glyph: "lang-shell", label: "Shell" },
};

const ALIASES: Record<string, keyof typeof LANGUAGES> = {
  js: "javascript", jsx: "javascript", mjs: "javascript", cjs: "javascript", node: "javascript",
  ts: "typescript", tsx: "typescript", mts: "typescript", cts: "typescript",
  py: "python", python3: "python",
  golang: "go",
  jsonc: "json", json5: "json",
  sh: "shell", bash: "shell", zsh: "shell", console: "shell", terminal: "shell", ps1: "shell", powershell: "shell",
};

const lookup = (language: string | null | undefined): LanguageEntry | undefined => {
  const key = (language ?? "").trim().toLowerCase().replace(/^\./, "");
  if (Object.hasOwn(LANGUAGES, key)) return LANGUAGES[key];
  return Object.hasOwn(ALIASES, key) ? LANGUAGES[ALIASES[key]!] : undefined;
};

/**
 * Glyph name for a language id or file extension, as code blocks and editors
 * already take it (`"js"`, `"typescript"`, `".py"`, `"bash"`). Unknown or
 * empty languages get the generic `file-code` glyph.
 */
export const iconNameForLanguage = (language: string | null | undefined): BoxLanguageGlyphName =>
  lookup(language)?.glyph ?? "file-code";

/** Human-readable language name for accessible labels ("JavaScript"); `"Code"` when unknown. */
export const labelForLanguage = (language: string | null | undefined): string => lookup(language)?.label ?? "Code";

/** SVG markup for a language's glyph; see `iconNameForLanguage`. */
export const iconForLanguage = (language: string | null | undefined): string => boxUiGlyphs[iconNameForLanguage(language)];
