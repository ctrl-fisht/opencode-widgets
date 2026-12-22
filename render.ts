import type * as OpenTUI from "@opentui/core";
import type { BoxRenderable, CliRenderer, Renderable, StyledText } from "@opentui/core";

export type TuiLib = Pick<
  typeof OpenTUI,
  "BoxRenderable" | "TextRenderable" | "StyledText" | "RGBA" | "TextAttributes"
>;

export type Palette = {
  text: string;
  muted: string;
  faint: string;
  border: string;
  panel: string;
  bg: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  accent: string;
  accent2: string;
  accent3: string;
  accent4: string;
  strong: string;
  emphasis: string;
  code: string;
  link: string;
};

const DARK_FALLBACK: Palette = {
  text: "#e8e8f0",
  muted: "#9a9aa8",
  faint: "#6a6a78",
  border: "#3a3a4a",
  panel: "#15151d",
  bg: "#0b0b10",
  success: "#5fd38d",
  warning: "#f0b35a",
  error: "#f07178",
  info: "#5aa7f0",
  accent: "#6ea8fe",
  accent2: "#c08cff",
  accent3: "#4fd6d2",
  accent4: "#ff8fa3",
  strong: "#c4a7ff",
  emphasis: "#e0b07a",
  code: "#6fd3c7",
  link: "#7aa2f7",
};

const LIGHT_FALLBACK: Palette = {
  text: "#1f1f24",
  muted: "#5f5f6a",
  faint: "#8f8f9c",
  border: "#c8c8d4",
  panel: "#f4f4f8",
  bg: "#ffffff",
  success: "#1d8f4e",
  warning: "#b26a00",
  error: "#c0392b",
  info: "#2f6fd0",
  accent: "#2f6fd0",
  accent2: "#7a4fc4",
  accent3: "#0e8a9a",
  accent4: "#c2316a",
  strong: "#7a4fc4",
  emphasis: "#a15c1f",
  code: "#0e7f8f",
  link: "#2f6fd0",
};

function rgbToHex(r: number, g: number, b: number) {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return "#" + [clamp(r), clamp(g), clamp(b)].map((n) => n.toString(16).padStart(2, "0")).join("");
}

function hexToRgb(hex: string): [number, number, number] {
  const h = /^#([0-9a-fA-F]{6})/.exec(hex.trim())?.[1];
  if (!h) return [128, 128, 128];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function mix(a: string, b: string, amount: number) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const t = Math.max(0, Math.min(1, amount));
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastFg(bg: string) {
  return luminance(bg) > 0.5 ? "#0b0b10" : "#ffffff";
}

function colorToHex(value: unknown, fallback: string): string {
  if (typeof value === "string") {
    const s = value.trim();
    if (/^#[0-9a-fA-F]{6}/.test(s)) return s.slice(0, 7).toLowerCase();
    if (/^#[0-9a-fA-F]{3}$/.test(s)) {
      return ("#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toLowerCase();
    }
    return fallback;
  }
  if (value && typeof value === "object") {
    const v = value as any;
    if (typeof v.toInts === "function") {
      try {
        const ints = v.toInts();
        if (Array.isArray(ints) && ints.length >= 3) return rgbToHex(ints[0], ints[1], ints[2]);
      } catch {}
    }
    if (typeof v.r === "number" && typeof v.g === "number" && typeof v.b === "number") {
      if (typeof v.a === "number" && v.a === 0) return fallback;
      const scale = v.r <= 1 && v.g <= 1 && v.b <= 1 ? 255 : 1;
      return rgbToHex(v.r * scale, v.g * scale, v.b * scale);
    }
  }
  return fallback;
}

function ensureVibrant(hex: string, fallback: string) {
  const [r, g, b] = hexToRgb(hex);
  const spread = Math.max(r, g, b) - Math.min(r, g, b);
  return spread >= 20 ? hex : fallback;
}

export function paletteFromTheme(theme: any, mode: "dark" | "light" | undefined): Palette {
  const base = mode === "light" ? LIGHT_FALLBACK : DARK_FALLBACK;
  const pick = (path: string[], fb: string) => {
    let cur: any = theme;
    for (const key of path) {
      cur = cur?.[key];
      if (cur === undefined) break;
    }
    return colorToHex(cur, fb);
  };
  const cat = (index: number, step: number, fb: string) => {
    const value = colorToHex(theme?.categorical?.[index]?.[step], fb);
    return ensureVibrant(value, fb);
  };
  try {
    return {
      text: pick(["text", "base"], base.text),
      muted: pick(["text", "muted"], base.muted),
      faint: pick(["text", "faint"], base.faint),
      border: pick(["border", "base"], base.border),
      panel: pick(["background", "raised", "base"], base.panel),
      bg: pick(["background", "base"], base.bg),
      success: ensureVibrant(pick(["text", "feedback", "success", "base"], base.success), base.success),
      warning: ensureVibrant(pick(["text", "feedback", "warning", "base"], base.warning), base.warning),
      error: ensureVibrant(pick(["text", "feedback", "error", "base"], base.error), base.error),
      info: ensureVibrant(pick(["text", "feedback", "info", "base"], base.info), base.info),
      accent: cat(0, 300, base.accent),
      accent2: cat(1, 300, base.accent2),
      accent3: cat(2, 300, base.accent3),
      accent4: cat(3, 300, base.accent4),
      strong: pick(["markdown", "strong"], base.strong),
      emphasis: pick(["markdown", "emphasis"], base.emphasis),
      code: pick(["markdown", "code"], base.code),
      link: pick(["markdown", "link"], base.link),
    };
  } catch {
    return base;
  }
}

function swatches(p: Palette) {
  return [p.accent, p.accent2, p.accent3, p.accent4, p.info, p.warning];
}

function swatch(p: Palette, index: number) {
  const list = swatches(p);
  return list[((index % list.length) + list.length) % list.length];
}

/* ------------------------------------------------------------------ */
/* Text helpers                                                        */
/* ------------------------------------------------------------------ */

type Span = {
  text: string;
  fg?: string;
  bg?: string;
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  link?: string;
  tint?: boolean;
};
type Line = Span[];

type Built = {
  lines: Line[];
  borderColor: string;
  title?: string;
  titleColor?: string;
};

function str(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function isWide(cp: number) {
  return (
    (cp >= 0x1100 && cp <= 0x115f) ||
    (cp >= 0x2e80 && cp <= 0xa4cf) ||
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe30 && cp <= 0xfe6f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6) ||
    (cp >= 0x1f300 && cp <= 0x1faff)
  );
}

function charWidth(ch: string) {
  const cp = ch.codePointAt(0) ?? 0;
  if (cp === 0) return 0;
  if (cp < 32 || (cp >= 0x7f && cp < 0xa0)) return 0;
  if (cp === 0xfe0f || (cp >= 0x200b && cp <= 0x200d) || (cp >= 0x0300 && cp <= 0x036f)) return 0;
  return isWide(cp) ? 2 : 1;
}

function strWidth(text: string) {
  let width = 0;
  for (const ch of String(text)) width += charWidth(ch);
  return width;
}

function truncate(text: string, max: number) {
  if (max <= 0) return "";
  if (strWidth(text) <= max) return text;
  let out = "";
  let width = 0;
  for (const ch of text) {
    const w = charWidth(ch);
    if (width + w > Math.max(0, max - 1)) break;
    out += ch;
    width += w;
  }
  return out + "…";
}

function padEndW(text: string, width: number) {
  const w = strWidth(text);
  return w >= width ? text : text + " ".repeat(width - w);
}

function padStartW(text: string, width: number) {
  const w = strWidth(text);
  return w >= width ? text : " ".repeat(width - w) + text;
}

function wrapText(text: string, width: number): string[] {
  const max = Math.max(6, Math.floor(width));
  const result: string[] = [];
  for (const paragraph of String(text).split(/\r?\n/)) {
    if (!paragraph.trim()) {
      result.push("");
      continue;
    }
    const words = paragraph.split(/\s+/).filter(Boolean);
    let line = "";
    const flush = () => {
      if (line) {
        result.push(line);
        line = "";
      }
    };
    for (const word of words) {
      if (strWidth(word) > max) {
        flush();
        let rest = word;
        while (strWidth(rest) > max) {
          let chunk = "";
          let w = 0;
          for (const ch of rest) {
            const cw = charWidth(ch);
            if (w + cw > max) break;
            chunk += ch;
            w += cw;
          }
          if (!chunk) break;
          result.push(chunk);
          rest = rest.slice(chunk.length);
        }
        line = rest;
        continue;
      }
      const candidate = line ? line + " " + word : word;
      if (strWidth(candidate) <= max) {
        line = candidate;
      } else {
        flush();
        line = word;
      }
    }
    flush();
  }
  if (result.length === 0) result.push("");
  return result;
}

function pushWrapped(lines: Line[], text: string, width: number, span: Omit<Span, "text">, prefix?: Span) {
  if (!text) return;
  const wrapped = wrapText(text, width);
  wrapped.forEach((lineText, index) => {
    const row: Line = [];
    if (prefix) row.push(index === 0 ? prefix : { ...prefix, text: " ".repeat(strWidth(prefix.text)) });
    row.push({ ...span, text: lineText });
    lines.push(row);
  });
}

/* ------------------------------------------------------------------ */
/* Inline rich text (markdown-lite + links)                            */
/* ------------------------------------------------------------------ */

type RichStyle = Omit<Span, "text">;

const LINK_SCHEMES = new Set(["http:", "https:", "mailto:"]);

function isWordChar(ch: string) {
  return !!ch && /[\p{L}\p{N}_]/u.test(ch);
}

function sameSpanStyle(a: RichStyle, b: RichStyle) {
  return (
    a.fg === b.fg &&
    a.bg === b.bg &&
    !!a.bold === !!b.bold &&
    !!a.dim === !!b.dim &&
    !!a.italic === !!b.italic &&
    !!a.underline === !!b.underline &&
    !!a.strikethrough === !!b.strikethrough &&
    a.link === b.link
  );
}

function isNeutralFg(fg: string | undefined, p: Palette) {
  return !fg || fg === p.text || fg === p.muted || fg === p.faint;
}

function allowRichTint(style: RichStyle, p: Palette) {
  if (style.tint === false) return false;
  if (style.tint === true) return true;
  return isNeutralFg(style.fg, p);
}

function styleStrong(base: RichStyle, p: Palette): RichStyle {
  const next = { ...base, bold: true };
  if (allowRichTint(base, p) && isNeutralFg(base.fg, p)) next.fg = p.strong;
  return next;
}

function styleEmphasis(base: RichStyle, p: Palette): RichStyle {
  const next = { ...base, italic: true };
  if (allowRichTint(base, p) && isNeutralFg(base.fg, p)) next.fg = p.emphasis;
  return next;
}

function styleCode(base: RichStyle, p: Palette): RichStyle {
  const next = { ...base };
  if (allowRichTint(base, p)) next.fg = p.code;
  return next;
}

function styleStrike(base: RichStyle, p: Palette): RichStyle {
  const next = { ...base, strikethrough: true };
  if (allowRichTint(base, p) && isNeutralFg(base.fg, p)) next.fg = p.muted;
  return next;
}

function styleLink(base: RichStyle, p: Palette, url: string): RichStyle {
  const next = { ...base, underline: true, link: url };
  if (allowRichTint(base, p)) next.fg = p.link;
  return next;
}

function appendSpan(out: Span[], text: string, style: RichStyle) {
  if (!text) return;
  const prev = out[out.length - 1];
  if (prev && sameSpanStyle(prev, style)) {
    prev.text += text;
  } else {
    out.push({ ...style, text });
  }
}

function spanStyle(span: Span): RichStyle {
  return {
    fg: span.fg,
    bg: span.bg,
    bold: span.bold,
    dim: span.dim,
    italic: span.italic,
    underline: span.underline,
    strikethrough: span.strikethrough,
    link: span.link,
    tint: span.tint,
  };
}

function sanitizeUrl(raw: string): string | undefined {
  let url = raw.trim();
  if (!url) return undefined;
  url = url.replace(/[\u0000-\u001f\u007f]/g, "");
  if (/[\s<>"]/.test(url)) return undefined;
  try {
    const parsed = new URL(url);
    if (!LINK_SCHEMES.has(parsed.protocol.toLowerCase())) return undefined;
    return url;
  } catch {
    return undefined;
  }
}

function parseLinkTarget(raw: string): string | undefined {
  let target = raw.trim();
  if (!target) return undefined;
  if (target.startsWith("<")) {
    const end = target.indexOf(">");
    if (end > 0) target = target.slice(1, end);
  } else {
    const m = /^(\S+)/.exec(target);
    if (m) target = m[1];
  }
  return sanitizeUrl(target);
}

function findClosingBracket(text: string, openIndex: number, open: string, close: string) {
  let depth = 0;
  for (let i = openIndex; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\\") {
      i++;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function findClosingTag(text: string, from: number, tag: string) {
  const lower = text.toLowerCase();
  const open = "<" + tag + ">";
  const close = "</" + tag + ">";
  let depth = 1;
  let i = from;
  while (i < lower.length) {
    const lt = lower.indexOf("<", i);
    if (lt === -1) return -1;
    if (lower.startsWith(close, lt)) {
      depth--;
      if (depth === 0) return lt;
      i = lt + close.length;
      continue;
    }
    if (lower.startsWith(open, lt)) depth++;
    i = lt + 1;
  }
  return -1;
}

function canOpenDelimiter(text: string, i: number, delim: string, wordBoundary: boolean) {
  const after = text[i + delim.length] ?? "";
  if (!after || /\s/.test(after)) return false;
  if (wordBoundary) {
    const before = i > 0 ? text[i - 1] : "";
    if (before && isWordChar(before)) return false;
  }
  return true;
}

function findClosingDelimiter(
  text: string,
  from: number,
  delim: string,
  opts: { single?: boolean; wordBoundary?: boolean } = {},
) {
  let i = from;
  while (i <= text.length - delim.length) {
    const ch = text[i];
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (text.startsWith(delim, i)) {
      const before = i > 0 ? text[i - 1] : "";
      const after = text[i + delim.length] ?? "";
      if (!before || /\s/.test(before)) {
        i++;
        continue;
      }
      if (opts.single && (text[i + 1] === delim || text[i - 1] === delim)) {
        i++;
        continue;
      }
      if (opts.wordBoundary && after && isWordChar(after)) {
        i++;
        continue;
      }
      return i;
    }
    i++;
  }
  return -1;
}

const SIMPLE_INLINE_TAGS: Record<string, (s: RichStyle, p: Palette) => RichStyle> = {
  u: (s) => ({ ...s, underline: true }),
  b: (s, p) => styleStrong(s, p),
  strong: (s, p) => styleStrong(s, p),
  i: (s, p) => styleEmphasis(s, p),
  em: (s, p) => styleEmphasis(s, p),
  s: (s, p) => styleStrike(s, p),
  strike: (s, p) => styleStrike(s, p),
  del: (s, p) => styleStrike(s, p),
  code: (s, p) => styleCode(s, p),
};

function parseInline(text: string, base: RichStyle, p: Palette): Span[] {
  const out: Span[] = [];
  let buf = "";
  const flush = () => {
    if (buf) {
      appendSpan(out, buf, base);
      buf = "";
    }
  };
  let i = 0;
  while (i < text.length) {
    const ch = text[i];

    // Backslash escapes for markdown punctuation.
    if (ch === "\\" && i + 1 < text.length && /[*_~`\[\]()<>\\|#!+\-.]/.test(text[i + 1])) {
      buf += text[i + 1];
      i += 2;
      continue;
    }

    // Inline code — content is literal.
    if (ch === "`") {
      let ticks = 0;
      while (text[i + ticks] === "`") ticks++;
      const fence = "`".repeat(ticks);
      const close = text.indexOf(fence, i + ticks);
      if (close !== -1 && close > i + ticks) {
        flush();
        let code = text.slice(i + ticks, close);
        if (code.length > 2 && code.startsWith(" ") && code.endsWith(" ") && code.trim()) {
          code = code.slice(1, -1);
        }
        appendSpan(out, code, styleCode(base, p));
        i = close + ticks;
        continue;
      }
    }

    // Markdown link: [label](url)
    if (ch === "[") {
      const closeLabel = findClosingBracket(text, i, "[", "]");
      if (closeLabel > i + 1 && text[closeLabel + 1] === "(") {
        const closeTarget = findClosingBracket(text, closeLabel + 1, "(", ")");
        if (closeTarget > closeLabel + 2) {
          const url = parseLinkTarget(text.slice(closeLabel + 2, closeTarget));
          if (url) {
            flush();
            const label = text.slice(i + 1, closeLabel);
            const linkStyle = styleLink(base, p, url);
            for (const span of parseInline(label, linkStyle, p)) appendSpan(out, span.text, span);
            i = closeTarget + 1;
            continue;
          }
        }
      }
    }

    // Angle-bracket autolink: <https://example.com>
    if (ch === "<") {
      const auto = /^<((?:https?|mailto):[^\s<>]+)>/i.exec(text.slice(i));
      if (auto) {
        const url = sanitizeUrl(auto[1]);
        if (url) {
          flush();
          appendSpan(out, auto[1], styleLink(base, p, url));
          i += auto[0].length;
          continue;
        }
      }
      const tagMatch = /^<(u|b|strong|i|em|s|strike|del|code)>/i.exec(text.slice(i));
      if (tagMatch) {
        const tag = tagMatch[1].toLowerCase();
        const innerStart = i + tagMatch[0].length;
        const close = findClosingTag(text, innerStart, tag);
        if (close > innerStart) {
          flush();
          const innerStyle = SIMPLE_INLINE_TAGS[tag](base, p);
          const inner = text.slice(innerStart, close);
          for (const span of parseInline(inner, innerStyle, p)) appendSpan(out, span.text, span);
          i = close + tag.length + 3;
          continue;
        }
      }
    }

    // ~~strike~~
    if (ch === "~" && text[i + 1] === "~" && canOpenDelimiter(text, i, "~~", false)) {
      const close = findClosingDelimiter(text, i + 2, "~~");
      if (close > i + 2) {
        const inner = text.slice(i + 2, close);
        if (inner.trim()) {
          flush();
          for (const span of parseInline(inner, styleStrike(base, p), p)) appendSpan(out, span.text, span);
          i = close + 2;
          continue;
        }
      }
    }

    // Bold / italic with * and _ (triple = bold+italic).
    if (ch === "*" || ch === "_") {
      const wordBoundary = ch === "_";
      let run = 0;
      while (text[i + run] === ch) run++;
      const variants: Array<{ n: number; apply: (s: RichStyle, p: Palette) => RichStyle }> = [];
      if (run >= 3) {
        variants.push({ n: 3, apply: (s, p) => styleEmphasis(styleStrong(s, p), p) });
      }
      if (run >= 2) {
        variants.push({ n: 2, apply: (s, p) => styleStrong(s, p) });
      }
      variants.push({ n: 1, apply: (s, p) => styleEmphasis(s, p) });
      let matched = false;
      for (const variant of variants) {
        if (run < variant.n) continue;
        const delim = ch.repeat(variant.n);
        if (!canOpenDelimiter(text, i, delim, wordBoundary)) continue;
        const close = findClosingDelimiter(text, i + variant.n, delim, {
          single: variant.n === 1,
          wordBoundary,
        });
        if (close <= i + variant.n) continue;
        const inner = text.slice(i + variant.n, close);
        if (!inner.trim()) continue;
        flush();
        const innerStyle = variant.apply(base, p);
        for (const span of parseInline(inner, innerStyle, p)) appendSpan(out, span.text, span);
        i = close + variant.n;
        matched = true;
        break;
      }
      if (matched) continue;
    }

    // Bare URL auto-link.
    if ((ch === "h" || ch === "H") && (i === 0 || !/[A-Za-z0-9_@]/.test(text[i - 1]))) {
      const m = /^https?:\/\/[^\s<>"'`]+/i.exec(text.slice(i));
      if (m) {
        let raw = m[0];
        while (/[.,;:!?]$/.test(raw)) raw = raw.slice(0, -1);
        const opens = (raw.match(/\(/g) ?? []).length;
        const closes = (raw.match(/\)/g) ?? []).length;
        if (closes > opens && raw.endsWith(")")) raw = raw.slice(0, -1);
        if (raw.length > 8 && /^https?:\/\/[^/]+/i.test(raw)) {
          const url = sanitizeUrl(raw);
          if (url) {
            flush();
            appendSpan(out, raw, styleLink(base, p, url));
            i += m[0].length;
            continue;
          }
        }
      }
    }

    buf += ch;
    i++;
  }
  flush();
  return out;
}

/** Strips inline markup to plain display text (used for widths, truncation, border titles). */
function plainText(text: string): string {
  if (!text) return "";
  if (!/[\\*_`~\[<]|https?:\/\//i.test(text)) return text;
  return parseInline(text, {}, DARK_FALLBACK)
    .map((span) => span.text)
    .join("");
}

function spansWidth(spans: Span[]) {
  let w = 0;
  for (const span of spans) w += strWidth(span.text);
  return w;
}

function cloneSpans(spans: Span[]): Span[] {
  return spans.map((span) => ({ ...span }));
}

function truncateSpans(spans: Span[], maxWidth: number): Span[] {
  if (maxWidth <= 0) return [];
  if (spansWidth(spans) <= maxWidth) return cloneSpans(spans);
  const limit = Math.max(0, maxWidth - 1);
  const out: Span[] = [];
  let width = 0;
  for (const span of spans) {
    let text = "";
    for (const ch of span.text) {
      const cw = charWidth(ch);
      if (width + cw > limit) break;
      text += ch;
      width += cw;
    }
    if (text) appendSpan(out, text, span);
    if (width >= limit) break;
  }
  const lastStyle: RichStyle = out.length ? out[out.length - 1] : spans[0] ?? {};
  appendSpan(out, "…", lastStyle);
  return out;
}

function singleLineText(text: string) {
  return text.replace(/\s*\r?\n\s*/g, " ").trim();
}

function richSpans(text: string, base: RichStyle, p: Palette): Span[] {
  return parseInline(text, base, p);
}

function richTruncate(text: string, maxWidth: number, base: RichStyle, p: Palette): Span[] {
  return truncateSpans(richSpans(singleLineText(text), base, p), maxWidth);
}

function fitRich(text: string, width: number, base: RichStyle, p: Palette, align: "left" | "right" = "left"): Span[] {
  const spans = richTruncate(text, width, base, p);
  const w = spansWidth(spans);
  const pad = Math.max(0, width - w);
  if (!pad) return spans;
  const fill: Span = { text: " ".repeat(pad), bg: base.bg };
  return align === "right" ? [fill, ...spans] : [...spans, fill];
}

const WORD_CHAR_WIDTH_CACHE = new Map<string, number>();
function safeCharWidth(ch: string) {
  let w = WORD_CHAR_WIDTH_CACHE.get(ch);
  if (w === undefined) {
    w = charWidth(ch);
    WORD_CHAR_WIDTH_CACHE.set(ch, w);
  }
  return w;
}

function wrapRichSpans(spans: Span[], width: number): Line[] {
  const max = Math.max(4, Math.floor(width));
  type WordToken = { kind: "word"; runs: Span[]; width: number };
  type SpaceToken = { kind: "space"; style: RichStyle };
  type Token = WordToken | SpaceToken;
  const tokens: Token[] = [];

  let curRuns: Span[] = [];
  let curWidth = 0;
  const flushWord = () => {
    if (curRuns.length && curWidth > 0) tokens.push({ kind: "word", runs: curRuns, width: curWidth });
    curRuns = [];
    curWidth = 0;
  };
  for (const span of spans) {
    const style: RichStyle = spanStyle(span);
    let buf = "";
    const flushBuf = () => {
      if (!buf) return;
      appendSpan(curRuns, buf, style);
      curWidth += strWidth(buf);
      buf = "";
    };
    for (const ch of span.text) {
      if (/\s/.test(ch)) {
        flushBuf();
        flushWord();
        if (tokens.length && tokens[tokens.length - 1].kind !== "space") {
          tokens.push({ kind: "space", style });
        }
      } else {
        buf += ch;
      }
    }
    flushBuf();
  }
  flushWord();
  while (tokens.length && (tokens[0] as Token).kind === "space") tokens.shift();
  while (tokens.length && (tokens[tokens.length - 1] as Token).kind === "space") tokens.pop();
  if (!tokens.length) return [[]];

  const lines: Line[] = [];
  let line: Span[] = [];
  let lineW = 0;
  let pendingSpace: RichStyle | null = null;
  const addToLine = (runs: Span[]) => {
    for (const run of runs) {
      appendSpan(line, run.text, spanStyle(run));
      lineW += strWidth(run.text);
    }
  };
  const flushLine = () => {
    while (line.length && !line[line.length - 1].text) line.pop();
    lines.push(line);
    line = [];
    lineW = 0;
    pendingSpace = null;
  };

  for (const token of tokens) {
    if (token.kind === "space") {
      if (lineW > 0) pendingSpace = token.style;
      continue;
    }
    const needSpace = pendingSpace && lineW > 0 ? 1 : 0;
    if (lineW > 0 && lineW + needSpace + token.width > max) {
      flushLine();
    }
    if (pendingSpace && lineW > 0) {
      appendSpan(line, " ", pendingSpace);
      lineW += 1;
      pendingSpace = null;
    }
    if (token.width <= max || lineW > 0) {
      addToLine(token.runs);
      continue;
    }
    // Split a single word that is wider than the available line.
    for (const run of token.runs) {
      const st: RichStyle = spanStyle(run);
      let chunk = "";
      for (const ch of run.text) {
        const cw = safeCharWidth(ch);
        if (lineW + cw > max && lineW > 0) {
          if (chunk) {
            appendSpan(line, chunk, st);
            chunk = "";
          }
          flushLine();
        }
        chunk += ch;
        lineW += cw;
      }
      if (chunk) appendSpan(line, chunk, st);
    }
    // lineW was incremented directly while splitting; rebuild it to stay exact.
    lineW = spansWidth(line);
  }
  if (line.length || !lines.length) lines.push(line);
  return lines;
}

function wrapRich(text: string, width: number, base: RichStyle, p: Palette): Line[] {
  const result: Line[] = [];
  for (const paragraph of String(text).split(/\r?\n/)) {
    const spans = parseInline(paragraph, base, p);
    result.push(...wrapRichSpans(spans, width));
  }
  if (!result.length) result.push([]);
  return result;
}

function pushRich(lines: Line[], text: string, width: number, base: RichStyle, p: Palette, prefix?: Span) {
  if (!text) return;
  const wrapped = wrapRich(text, width, base, p);
  wrapped.forEach((wrappedLine, index) => {
    const row: Line = [];
    if (prefix) {
      row.push(index === 0 ? { ...prefix } : { ...prefix, text: " ".repeat(strWidth(prefix.text)) });
    }
    row.push(...wrappedLine);
    lines.push(row);
  });
}

function lineWidth(line: Line) {
  let width = 0;
  for (const span of line) width += strWidth(span.text);
  return width;
}

function fillBg(line: Line, width: number, bg: string): Line {
  const out = line.map((span) => ({ ...span, bg: span.bg ?? bg }));
  const w = lineWidth(out);
  if (w < width) out.push({ text: " ".repeat(width - w), bg });
  return out;
}

function emptyLine(): Line {
  return [];
}

function strList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => str(v));
  if (typeof value === "string") return value.split(/\r?\n/);
  return [];
}

function parseNumeric(value: unknown, fallback = 0) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const cleaned = value.replace(/\s/g, "").replace(/,/g, ".").replace(/[^\d.+-]/g, "");
    const num = Number(cleaned);
    if (Number.isFinite(num)) return num;
  }
  return fallback;
}

function formatNumber(value: number) {
  if (Number.isInteger(value)) return String(value);
  return String(Math.round(value * 100) / 100);
}

/* ------------------------------------------------------------------ */
/* StyledText bridge                                                   */
/* ------------------------------------------------------------------ */

const rgbaCache = new WeakMap<TuiLib, Map<string, any>>();
function rgbaOf(tui: TuiLib, hex: string | undefined) {
  if (!hex) return undefined;
  let cache = rgbaCache.get(tui);
  if (!cache) rgbaCache.set(tui, (cache = new Map()));
  let color = cache.get(hex);
  if (!color) {
    try {
      color = tui.RGBA.fromHex(hex);
    } catch {
      color = undefined;
    }
    cache.set(hex, color);
  }
  return color;
}

function toStyledText(tui: TuiLib, lines: Line[]): StyledText {
  const chunks: any[] = [];
  lines.forEach((line, index) => {
    if (index > 0) chunks.push({ __isChunk: true, text: "\n" });
    if (!line.length) {
      chunks.push({ __isChunk: true, text: " " });
      return;
    }
    let wrote = false;
    for (const span of line) {
      if (!span.text) continue;
      wrote = true;
      const attributes =
        (span.bold ? tui.TextAttributes.BOLD : 0) |
        (span.dim ? tui.TextAttributes.DIM : 0) |
        (span.italic ? tui.TextAttributes.ITALIC : 0) |
        (span.underline ? tui.TextAttributes.UNDERLINE : 0) |
        (span.strikethrough ? (tui.TextAttributes as any).STRIKETHROUGH || 0 : 0);
      chunks.push({
        __isChunk: true,
        text: span.text,
        fg: rgbaOf(tui, span.fg ?? (span.bg ? contrastFg(span.bg) : undefined)),
        bg: rgbaOf(tui, span.bg),
        attributes: attributes || undefined,
        ...(span.link ? { link: { url: span.link } } : {}),
      });
    }
    if (!wrote) chunks.push({ __isChunk: true, text: " " });
  });
  return new tui.StyledText(chunks as any);
}

/* ------------------------------------------------------------------ */
/* Spec parsing                                                        */
/* ------------------------------------------------------------------ */

function parseJsonLoose(text: string): any {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch (firstError) {
    const cleaned = trimmed
      .replace(/^\uFEFF/, "")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "")
      .replace(/,\s*([}\]])/g, "$1");
    try {
      return JSON.parse(cleaned);
    } catch {
      throw firstError;
    }
  }
}

function isClosed(token: { text?: string; raw?: string }) {
  const raw = (token.raw ?? "").trimEnd();
  if (!raw) return true;
  const lines = raw.split("\n");
  const open = /^\s*(`{3,}|~{3,})/.exec(lines[0])?.[1];
  if (!open) return true;
  return lines.length >= 2 && new RegExp(`^\\s*${open[0]}{${open.length},}\\s*$`).test(lines[lines.length - 1]);
}

const TYPE_ALIASES: Record<string, string> = {
  kpi: "stats",
  kpis: "stats",
  metrics: "stats",
  metric: "stats",
  tiles: "dashboard",
  tile: "dashboard",
  board: "dashboard",
  bar: "bars",
  progress: "bars",
  note: "callout",
  alert: "callout",
  banner: "callout",
  info: "callout",
  warning: "callout",
  list: "steps",
  timeline: "steps",
  checklist: "steps",
  options: "choices",
  choice: "choices",
  question: "choices",
  kv: "card",
  summary: "card",
  text: "card",
  chart: "line",
  graph: "line",
  area: "line",
  sparkline: "spark",
  heat: "heatmap",
  matrix: "heatmap",
  tags: "badges",
  pills: "badges",
  patch: "diff",
  changes: "diff",
  mindmap: "tree",
  mind: "tree",
  hierarchy: "tree",
  outline: "tree",
  taxonomy: "tree",
  flowchart: "flow",
  pipeline: "flow",
  process: "flow",
  seq: "sequence",
  sequencediagram: "sequence",
  uml: "sequence",
};

function normalizeSpec(parsed: any): any {
  if (Array.isArray(parsed)) {
    const first = parsed[0];
    if (typeof first === "number") return { type: "line", data: parsed };
    if (first && typeof first === "object" && ("label" in first || "value" in first)) {
      return { type: "stats", items: parsed };
    }
    return { type: "steps", items: parsed };
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error("expected a JSON object");
  }
  const spec: any = { ...parsed };
  let type = typeof spec.type === "string" ? spec.type.trim().toLowerCase() : "";
  type = TYPE_ALIASES[type] ?? type;
  if (!type) {
    if (Array.isArray(spec.columns) && Array.isArray(spec.rows)) type = "table";
    else if (Array.isArray(spec.options)) type = "choices";
    else if (spec.root || spec.tree) type = "tree";
    else if (Array.isArray(spec.participants) || Array.isArray(spec.messages)) type = "sequence";
    else if (Array.isArray(spec.steps)) type = "flow";
    else if (Array.isArray(spec.series) || Array.isArray(spec.data)) type = "line";
    else if (Array.isArray(spec.rows) && Array.isArray(spec.rows[0])) type = "heatmap";
    else if (Array.isArray(spec.items) && spec.items.length > 0) {
      const first = spec.items[0];
      if (first && typeof first === "object") {
        if ("value" in first && !("status" in first) && !("text" in first)) type = "stats";
        else if ("status" in first || "text" in first) type = "steps";
        else type = "stats";
      } else {
        type = "steps";
      }
    } else if (spec.tone && (spec.text !== undefined || spec.message !== undefined)) type = "callout";
    else type = "card";
  }
  spec.type = type;
  return spec;
}

function toneColor(tone: unknown, p: Palette) {
  const t = String(tone ?? "").toLowerCase();
  if (t === "success" || t === "good" || t === "ok") return p.success;
  if (t === "warning" || t === "warn") return p.warning;
  if (t === "danger" || t === "error" || t === "risk") return p.error;
  if (t === "info" || t === "note") return p.info;
  if (t === "accent" || t === "brand") return p.accent;
  if (t === "accent2" || t === "purple") return p.accent2;
  if (t === "accent3" || t === "cyan" || t === "teal") return p.accent3;
  if (t === "accent4" || t === "pink") return p.accent4;
  return p.info;
}

function deltaColor(delta: string, p: Palette) {
  const value = delta.trim();
  if (/^[+▲↑]/.test(value)) return p.success;
  if (/^[-−▼↓]/.test(value)) return p.error;
  return p.muted;
}

function titleOf(spec: any, glyph = "✦") {
  const title = plainText(str(spec.title ?? spec.header).trim());
  return title ? ` ${glyph} ${title} ` : undefined;
}

function isLargeSize(value: any) {
  const size = String(value?.size ?? "").toLowerCase();
  return size === "lg" || size === "large" || size === "xl" || value?.large === true;
}

function largeBandLines(text: string, width: number, color: string, p: Palette, prefix: Line = []): Line[] {
  const bg = mix(p.panel, color, 0.14);
  const prefixW = lineWidth(prefix);
  const wrapped = wrapRich(text, Math.max(4, width - prefixW), { fg: p.text, bold: true }, p);
  const out: Line[] = [];
  wrapped.forEach((part, index) => {
    const row: Line = [];
    if (index === 0 && prefix.length) {
      row.push(...prefix.map((span) => ({ ...span })));
    } else if (prefixW > 0) {
      row.push({ text: " ".repeat(prefixW) });
    }
    row.push(...part);
    out.push(fillBg(row.map((span) => ({ ...span, bg: span.bg ?? bg })), width, bg));
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* Widget builders                                                     */
/* ------------------------------------------------------------------ */

function buildCard(spec: any, inner: number, p: Palette): Built {
  const lines: Line[] = [];
  const color = toneColor(spec.tone ?? "accent", p);
  const large = isLargeSize(spec);
  const headingText = str(spec.title ?? spec.header).trim();
  const subtitle = str(spec.subtitle).trim();
  const body = str(spec.body ?? spec.text ?? spec.message).trim();
  const items = Array.isArray(spec.items) ? spec.items : [];
  const footer = str(spec.footer ?? spec.caption).trim();
  if (large && headingText) {
    lines.push(...largeBandLines(headingText, inner, color, p, [{ text: " ✦ ", fg: color, bold: true }]));
    if (subtitle) lines.push(emptyLine());
  }
  if (subtitle) pushRich(lines, subtitle, inner, { fg: p.muted, italic: true }, p);
  if (body) {
    if (lines.length) lines.push(emptyLine());
    pushRich(lines, body, inner, { fg: p.text }, p);
  }
  if (items.length) {
    if (lines.length) lines.push(emptyLine());
    for (const item of items) {
      if (typeof item === "string") {
        pushRich(lines, item, inner - 2, { fg: p.text }, p, { text: "▸ ", fg: color, bold: true });
        continue;
      }
      if (!item || typeof item !== "object") continue;
      const label = str(item.label ?? item.key ?? item.title ?? item.name).trim();
      const value = item.value ?? item.text ?? "";
      if (!label) {
        pushRich(lines, str(value), inner, { fg: p.text }, p);
        continue;
      }
      const labelOne = singleLineText(label);
      const labelPlainW = strWidth(plainText(labelOne));
      const labelCap = Math.max(8, Math.min(24, inner - 14));
      const valText = str(value);
      const hasValue = valText.trim().length > 0;
      if (labelPlainW > labelCap) {
        pushRich(lines, label, inner - 2, { fg: p.muted }, p, { text: "▸ ", fg: color, bold: true });
        if (hasValue) {
          pushRich(lines, valText, Math.max(8, inner - 4), { fg: p.text, bold: item.emphasize === true }, p, { text: "    " });
        }
      } else {
        const labelCol = Math.max(8, labelPlainW);
        const valWidth = Math.max(8, inner - labelCol - 4);
        const wrappedVal = hasValue ? wrapRich(valText, valWidth, { fg: p.text, bold: item.emphasize === true }, p) : [];
        if (!wrappedVal.length) {
          lines.push([
            { text: "▸ ", fg: color, bold: true },
            ...fitRich(label, labelCol, { fg: p.muted }, p),
          ]);
        } else {
          wrappedVal.forEach((vl, vi) => {
            if (vi === 0) {
              const row: Line = [
                { text: "▸ ", fg: color, bold: true },
                ...fitRich(label, labelCol, { fg: p.muted }, p),
                { text: "  ", fg: p.muted },
              ];
              row.push(...vl);
              lines.push(row);
            } else {
              lines.push([{ text: " ".repeat(labelCol + 4) }, ...vl]);
            }
          });
        }
      }
    }
  }
  if (footer) {
    if (lines.length) lines.push(emptyLine());
    pushRich(lines, footer, inner, { fg: p.muted, italic: true }, p);
  }
  if (!lines.length) lines.push([{ text: "(пусто)", fg: p.faint, italic: true }]);
  const borderTitle = large && headingText ? undefined : titleOf(spec);
  return { lines, borderColor: color, title: borderTitle, titleColor: color };
}

function buildCallout(spec: any, inner: number, p: Palette): Built {
  const tone = String(spec.tone ?? "info").toLowerCase();
  const color = toneColor(tone, p);
  const bg = mix(p.panel, color, 0.14);
  const icon = /success|good|ok/.test(tone) ? "✓" : /warning|warn/.test(tone) ? "▲" : /danger|error|risk/.test(tone) ? "✗" : "i";
  const title = str(spec.title).trim();
  const titlePlain = plainText(title);
  const text = str(spec.text ?? spec.body ?? spec.message ?? spec.description).trim();
  const content: Line[] = [];
  if (text) {
    pushRich(content, text, inner - 4, { fg: p.text }, p, { text: "  " });
  } else if (!title) {
    content.push([{ text: "  ", fg: p.text }]);
  } else {
    pushRich(content, title, inner - 4, { fg: color, bold: true, tint: false }, p, { text: icon + " ", fg: color, bold: true });
  }
  const lines = content.map((line) => {
    const row: Line = [
      { text: "  ", bg: color },
      { text: " ", bg },
      ...line.map((span) => ({ ...span, bg: span.bg ?? bg })),
    ];
    return fillBg(row, inner, bg);
  });
  return {
    lines,
    borderColor: color,
    title: titlePlain ? ` ${icon} ${titlePlain} ` : ` ${icon} ${tone === "info" ? "info" : tone} `,
    titleColor: color,
  };
}

type TileItem = {
  label: string;
  value: string;
  delta: string;
  hint: string;
  spark: number[];
};

function normalizeTileItems(spec: any): TileItem[] {
  const items: any[] = Array.isArray(spec.items) ? spec.items : [];
  return items.map((raw) => {
    const item = raw && typeof raw === "object" ? raw : { value: raw };
    const sparkSource = item.spark ?? item.trend ?? item.values ?? item.history;
    const spark = Array.isArray(sparkSource) ? sparkSource.map((v: unknown) => parseNumeric(v, NaN)).filter((v: number) => Number.isFinite(v)) : [];
    return {
      label: str(item.label ?? item.title ?? item.name).trim() || "—",
      value: str(item.value ?? item.amount ?? item.count ?? item.metric).trim() || "—",
      delta: str(item.delta ?? item.change).trim(),
      hint: str(item.hint ?? item.note ?? item.description).trim(),
      spark,
    };
  });
}

const SPARK_CHARS = "▁▂▃▄▅▆▇█";

function sparkText(values: number[], maxWidth: number): string {
  if (!values.length) return "";
  let data = values;
  if (data.length > maxWidth) {
    const sampled: number[] = [];
    for (let i = 0; i < maxWidth; i++) sampled.push(data[Math.round((i * (data.length - 1)) / Math.max(1, maxWidth - 1))]);
    data = sampled;
  }
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  return data
    .map((v) => SPARK_CHARS[Math.max(0, Math.min(SPARK_CHARS.length - 1, Math.round(((v - min) / span) * (SPARK_CHARS.length - 1))))])
    .join("");
}

function buildTiles(spec: any, inner: number, p: Palette): Built {
  const items = normalizeTileItems(spec);
  if (!items.length) {
    return { lines: [[{ text: "(нет метрик)", fg: p.faint, italic: true }]], borderColor: p.accent2, title: titleOf(spec, "▦"), titleColor: p.accent2 };
  }
  const requestedCols = parseNumeric(spec.columns, 0);
  const autoCols = Math.max(1, Math.min(3, Math.floor((inner + 1) / 26)));
  const cols = requestedCols > 0 ? Math.max(1, Math.min(4, Math.floor(requestedCols))) : Math.min(items.length, autoCols);
  const gap = 1;
  const tileW = Math.max(10, Math.floor((inner - gap * (cols - 1)) / cols));
  const colorFor = (index: number) => swatch(p, index);

  const tileLines = items.map((item, index) => {
    const color = colorFor(index);
    const bg = mix(p.panel, color, 0.16);
    const textW = Math.max(4, tileW - 2);
    const content: Line[] = [];
    const labelLines = wrapRich(item.label, textW, { fg: color, bold: true, tint: false }, p);
    labelLines.forEach((line) => content.push([{ text: " " }, ...line]));
    const valueLines = wrapRich(item.value, textW, { fg: p.text, bold: true, tint: false }, p);
    valueLines.forEach((line) => content.push([{ text: " " }, ...line]));
    if (item.delta) {
      const deltaLines = wrapRich(item.delta, textW, { fg: deltaColor(item.delta, p), bold: true, tint: false }, p);
      deltaLines.forEach((line) => content.push([{ text: " " }, ...line]));
    }
    if (item.spark.length) {
      content.push([{ text: " " + sparkText(item.spark, Math.max(3, tileW - 2)), fg: color, bold: true }]);
    }
    if (item.hint) {
      const hintLines = wrapRich(item.hint, textW, { fg: p.muted, dim: true, tint: false }, p);
      hintLines.forEach((h) => content.push([{ text: " " }, ...h]));
    }
    return content.map((line) => fillBg([...line].map((s) => ({ ...s, bg })), tileW, bg));
  });

  const rowHeight = Math.max(...tileLines.map((t) => t.length));
  const lines: Line[] = [];
  for (let start = 0; start < items.length; start += cols) {
    const rowTiles = tileLines.slice(start, start + cols);
    for (let lineIndex = 0; lineIndex < rowHeight; lineIndex++) {
      const out: Line = [];
      rowTiles.forEach((tile, tileIndex) => {
        if (tileIndex > 0) out.push({ text: " ".repeat(gap) });
        const tileLine = tile[lineIndex];
        if (tileLine) out.push(...tileLine);
        else {
          const bg = mix(p.panel, colorFor(start + tileIndex), 0.16);
          out.push({ text: " ".repeat(tileW), bg });
        }
      });
      lines.push(out);
    }
    if (start + cols < items.length) lines.push(emptyLine());
  }

  const footer = str(spec.footer ?? spec.caption).trim();
  if (footer) {
    lines.push(emptyLine());
    pushRich(lines, footer, inner, { fg: p.muted, italic: true }, p);
  }
  return {
    lines,
    borderColor: p.accent2,
    title: titleOf(spec, spec.type === "dashboard" ? "▦" : "◉"),
    titleColor: p.accent2,
  };
}

function buildStats(spec: any, inner: number, p: Palette): Built {
  return buildTiles(spec, inner, p);
}

function growWidths(widths: number[], extra: number): number[] {
  const out = [...widths];
  if (extra <= 0 || out.length === 0) return out;
  const total = out.reduce((a, b) => a + b, 0) || out.length;
  let used = 0;
  out.forEach((w, i) => {
    const share = Math.floor((extra * Math.max(1, w)) / total);
    out[i] += share;
    used += share;
  });
  let rem = extra - used;
  let idx = 0;
  while (rem > 0) {
    out[idx % out.length]++;
    rem--;
    idx++;
  }
  return out;
}

function fitWrapWidths(natural: number[], available: number, minCol: number): number[] | null {
  const n = natural.length;
  if (n === 0) return [];
  const mins = natural.map((w) => Math.max(1, Math.min(w, minCol)));
  const minSum = mins.reduce((a, b) => a + b, 0);
  if (minSum > available) return null;
  const out = natural.map((w) => Math.max(1, w));
  let over = out.reduce((a, b) => a + b, 0) - available;
  while (over > 0) {
    let idx = -1;
    let widest = 0;
    for (let i = 0; i < n; i++) {
      if (out[i] > mins[i] && out[i] > widest) {
        widest = out[i];
        idx = i;
      }
    }
    if (idx === -1) return null;
    out[idx]--;
    over--;
  }
  return out;
}

function fitLineToWidth(line: Line, width: number, align: "left" | "right", bg?: string): Line {
  const spans = line.map((span) => ({ ...span, bg: span.bg ?? bg }));
  const w = lineWidth(spans);
  const pad = Math.max(0, width - w);
  if (!pad) return spans;
  const filler: Span = bg ? { text: " ".repeat(pad), bg } : { text: " ".repeat(pad) };
  return align === "right" ? [filler, ...spans] : [...spans, filler];
}

function buildTable(spec: any, inner: number, p: Palette): Built {
  let columns: string[] = Array.isArray(spec.columns) ? spec.columns.map((c: any) => str(c)) : [];
  const rawRows: any[] = Array.isArray(spec.rows) ? spec.rows : [];
  if (!columns.length && rawRows.length > 0 && rawRows[0] && typeof rawRows[0] === "object" && !Array.isArray(rawRows[0])) {
    columns = Object.keys(rawRows[0]);
  }
  let rows: string[][] = rawRows.map((row: any) => {
    if (Array.isArray(row)) return columns.map((_, i) => str(row[i] ?? ""));
    if (row && typeof row === "object") return columns.map((c) => str(row[c] ?? ""));
    return [str(row)];
  });
  if (!columns.length) {
    const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 0);
    columns = Array.from({ length: maxCols }, (_, i) => `col ${i + 1}`);
    rows = rows.map((r) => columns.map((_, i) => r[i] ?? ""));
  }
  if (!columns.length) {
    return { lines: [[{ text: "(пустая таблица)", fg: p.faint, italic: true }]], borderColor: p.accent3, title: titleOf(spec, "▦"), titleColor: p.accent3 };
  }

  const n = columns.length;
  const sep = " │ ";
  const sepW = 3;
  const plainCols = columns.map((c) => plainText(c));
  const plainRows = rows.map((r) => r.map((c) => plainText(c)));
  const naturalWidths = plainCols.map((col, i) => {
    let w = strWidth(col);
    for (const row of plainRows) w = Math.max(w, strWidth(row[i] ?? ""));
    return Math.max(1, w);
  });
  const naturalSum = naturalWidths.reduce((a, b) => a + b, 0) + sepW * (n - 1);
  const captionText = str(spec.caption ?? spec.footer).trim();
  const numeric = plainCols.map((_, i) => {
    const cells = plainRows.map((r) => r[i] ?? "").filter((c) => c.trim().length > 0);
    return cells.length > 0 && cells.every(isNumericCell);
  });

  const lines: Line[] = [];

  const buildGrid = (widths: number[]) => {
    const headerBg = mix(p.panel, p.accent3, 0.16);
    const headerFg = p.accent3;
    const headerBase: RichStyle = { fg: headerFg, bg: headerBg, bold: true, tint: false };
    const headerCells = columns.map((col, i) => wrapRich(col, widths[i], headerBase, p));
    const headerHeight = Math.max(1, ...headerCells.map((cell) => cell.length));
    for (let lineIndex = 0; lineIndex < headerHeight; lineIndex++) {
      const row: Line = [];
      columns.forEach((_, i) => {
        if (i > 0) row.push({ text: sep, fg: headerFg, bg: headerBg, bold: true });
        row.push(...fitLineToWidth(headerCells[i][lineIndex] ?? [], widths[i], "left", headerBg));
      });
      lines.push(fillBg(row, inner, headerBg));
    }
    lines.push([{ text: "─".repeat(Math.max(1, inner)), fg: p.accent3, dim: true }]);

    rows.forEach((row, rowIndex) => {
      const rowBg = rowIndex % 2 === 1 ? mix(p.panel, p.accent3, 0.06) : p.panel;
      const base: RichStyle = { fg: p.text, bg: rowBg, tint: true };
      const cellLines = columns.map((_, i) => wrapRich(row[i] ?? "", widths[i], base, p));
      const rowHeight = Math.max(1, ...cellLines.map((cell) => cell.length));
      for (let lineIndex = 0; lineIndex < rowHeight; lineIndex++) {
        const out: Line = [];
        columns.forEach((_, i) => {
          if (i > 0) out.push({ text: sep, fg: p.faint, bg: rowBg, dim: true });
          const cellLine = cellLines[i][lineIndex] ?? [];
          out.push(...fitLineToWidth(cellLine, widths[i], numeric[i] ? "right" : "left", rowBg));
        });
        lines.push(fillBg(out, inner, rowBg));
      }
      if (rowIndex < rows.length - 1) {
        lines.push([{ text: "─".repeat(Math.max(1, inner)), fg: p.faint, dim: true }]);
      }
    });
  };

  const buildStacked = () => {
    if (n === 1) {
      for (const row of rows) {
        pushRich(lines, row[0] ?? "", inner - 2, { fg: p.text }, p, { text: "• ", fg: p.accent3 });
      }
      return;
    }
    const labels = columns.slice(1).map((c) => plainText(c));
    const maxLabelCol = Math.max(8, Math.floor(inner * 0.34));
    const allLabelsFit = labels.every((label) => strWidth(label) <= Math.min(24, maxLabelCol));
    const stackLabelW = allLabelsFit
      ? Math.min(24, maxLabelCol, Math.max(8, ...labels.map((label) => strWidth(label))))
      : 0;
    rows.forEach((row, rowIndex) => {
      const head = (row[0] ?? "").trim() || "—";
      pushRich(lines, head, inner - 2, { fg: p.text, bold: true }, p, { text: "▸ ", fg: p.accent3 });
      for (let i = 1; i < n; i++) {
        const label = columns[i];
        const value = (row[i] ?? "").trim() || "—";
        if (stackLabelW > 0) {
          const valueWidth = Math.max(6, inner - stackLabelW - 4);
          const wrapped = wrapRich(value, valueWidth, { fg: p.text }, p);
          wrapped.forEach((vl, vi) => {
            if (vi === 0) {
              lines.push([
                { text: "  " },
                ...fitRich(label, stackLabelW, { fg: p.accent3, bold: true }, p),
                { text: "  ", fg: p.muted },
                ...vl,
              ]);
            } else {
              lines.push([{ text: " ".repeat(stackLabelW + 4) }, ...vl]);
            }
          });
        } else {
          pushRich(lines, label, Math.max(6, inner - 4), { fg: p.accent3, bold: true }, p, { text: "    " });
          pushRich(lines, value, Math.max(6, inner - 8), { fg: p.text }, p, { text: "      " });
        }
      }
      if (rowIndex < rows.length - 1) lines.push(emptyLine());
    });
  };

  if (n === 1) {
    buildStacked();
  } else {
    let gridWidths: number[] | null = null;
    if (naturalSum <= inner) {
      gridWidths = growWidths(naturalWidths, inner - naturalSum);
    } else if (n <= 3) {
      const available = Math.max(0, inner - sepW * (n - 1));
      gridWidths = fitWrapWidths(naturalWidths, available, n === 2 ? 16 : 12);
    }
    if (gridWidths) buildGrid(gridWidths);
    else buildStacked();
  }

  if (captionText) {
    lines.push(emptyLine());
    pushRich(lines, captionText, inner, { fg: p.muted, italic: true }, p);
  }
  if (!lines.length) lines.push([{ text: "(пустая таблица)", fg: p.faint, italic: true }]);
  return { lines, borderColor: p.accent3, title: titleOf(spec, "▦"), titleColor: p.accent3 };
}

function isNumericCell(text: string) {
  const t = text.trim();
  if (!t) return false;
  return /^[-+−]?[\d\s\u00a0.,]+%?$/.test(t) || /^[-+−]?[€$₽¥]?\s?[\d\s\u00a0.,]+%?$/.test(t);
}

function buildChoices(spec: any, inner: number, p: Palette): Built {
  const lines: Line[] = [];
  const accent = p.accent2;
  const description = str(spec.description ?? spec.prompt ?? spec.subtitle).trim();
  if (description) {
    pushRich(lines, description, inner, { fg: p.muted }, p);
    lines.push(emptyLine());
  }
  const options: any[] = Array.isArray(spec.options) ? spec.options : Array.isArray(spec.items) ? spec.items : [];
  options.forEach((raw, index) => {
    const option = raw && typeof raw === "object" ? raw : { label: str(raw) };
    const label = str(option.label ?? option.title ?? option.value ?? `Вариант ${index + 1}`).trim();
    const descText = str(option.description ?? option.text ?? option.hint).trim();
    const endorsed = option.recommended === true || option.best === true;
    const badgeText = plainText(endorsed ? "★ рекомендую" : str(option.badge).trim());
    const badgeBg = endorsed ? accent : p.accent3;
    const numberText = ` ${index + 1} `;
    const prefixW = strWidth(numberText) + 1;
    const labelAvail = Math.max(4, inner - prefixW);
    const wrappedLabel = wrapRich(label, labelAvail, { fg: p.text, bold: true }, p);
    const badgeWidth = badgeText ? strWidth(badgeText) + 2 : 0;
    const firstLabelW = spansWidth(wrappedLabel[0] ?? []);
    const badgeInline = !!badgeText && wrappedLabel.length === 1 && firstLabelW + 2 + badgeWidth <= labelAvail;
    const badgeSpans = (): Line => [
      { text: " " + badgeText + " ", bg: badgeBg, fg: contrastFg(badgeBg), bold: true },
    ];
    wrappedLabel.forEach((line, li) => {
      const row: Line = [];
      if (li === 0) {
        row.push({ text: numberText, bg: accent, fg: contrastFg(accent), bold: true }, { text: " " });
      } else {
        row.push({ text: " ".repeat(prefixW) });
      }
      row.push(...line);
      if (badgeInline && li === 0) row.push({ text: "  " }, ...badgeSpans());
      lines.push(row);
    });
    if (badgeText && !badgeInline) {
      lines.push([{ text: " ".repeat(prefixW) }, ...badgeSpans()]);
    }
    if (descText) {
      pushRich(lines, descText, inner - 4, { fg: p.muted }, p, { text: "    " });
    }
    if (index < options.length - 1) lines.push(emptyLine());
  });
  if (!lines.length) lines.push([{ text: "(нет вариантов)", fg: p.faint, italic: true }]);
  return { lines, borderColor: accent, title: titleOf(spec, "◈"), titleColor: accent };
}

function buildSteps(spec: any, inner: number, p: Palette): Built {
  const lines: Line[] = [];
  const items: any[] = Array.isArray(spec.items) ? spec.items : Array.isArray(spec.steps) ? spec.steps : [];
  items.forEach((raw, index) => {
    const item = raw && typeof raw === "object" ? raw : { title: str(raw) };
    const title = str(item.title ?? item.label ?? item.name ?? item.text ?? "").trim();
    const text = str(item.text ?? item.description ?? item.detail ?? item.hint ?? "").trim();
    const status = String(item.status ?? item.state ?? "").toLowerCase();
    const isDone = /done|complete|success|ok|finished/.test(status);
    const isActive = /active|current|progress|doing|in_progress|running/.test(status);
    const isError = /error|fail|blocked|cancel/.test(status);
    const symbol = isDone ? "✓" : isActive ? "●" : isError ? "✗" : "○";
    const color = isDone ? p.success : isActive ? p.accent : isError ? p.error : p.muted;
    const titleColor = p.text;
    const large = isLargeSize(spec) || isLargeSize(item);
    if (large && lines.length) lines.push(emptyLine());
    if (title) {
      if (large) {
        const prefix: Line = [
          { text: " ", fg: p.text, bold: true },
          { text: " " + symbol + " ", bg: color, fg: contrastFg(color), bold: true },
          { text: " ", fg: p.text, bold: true },
        ];
        lines.push(...largeBandLines(title, inner, color, p, prefix));
        if (text) pushRich(lines, text, inner - 6, { fg: p.muted }, p, { text: "    " });
      } else {
        const wrappedTitle = wrapRich(title, Math.max(4, inner - 4), { fg: titleColor, bold: true }, p);
        wrappedTitle.forEach((l, i) => {
          if (i === 0) {
            lines.push([
              { text: " " + symbol + " ", bg: color, fg: contrastFg(color), bold: true },
              { text: " " },
              ...l,
            ]);
          } else {
            lines.push([{ text: "   " }, ...l]);
          }
        });
        if (text) pushRich(lines, text, inner - 6, { fg: p.muted }, p, { text: "    " });
      }
    } else if (text) {
      if (large) pushRich(lines, text, inner - 6, { fg: p.text }, p, { text: "    " });
      else pushRich(lines, text, inner - 4, { fg: p.text }, p, { text: " " + symbol + " ", bg: color, fg: contrastFg(color), bold: true });
    }
    if (!large && text && index < items.length - 1) lines.push(emptyLine());
  });
  if (!lines.length) lines.push([{ text: "(пусто)", fg: p.faint, italic: true }]);
  return { lines, borderColor: p.accent, title: titleOf(spec, "▸"), titleColor: p.accent };
}

function buildBars(spec: any, inner: number, p: Palette): Built {
  const unit = str(spec.unit ?? spec.suffix).trim();
  const rawItems: any[] = Array.isArray(spec.items)
    ? spec.items
    : Array.isArray(spec.data)
      ? spec.data
      : spec.data && typeof spec.data === "object"
        ? Object.entries(spec.data).map(([label, value]) => ({ label, value }))
        : [];
  const items = rawItems
    .map((raw) => {
      if (raw && typeof raw === "object") {
        return {
          label: str(raw.label ?? raw.title ?? raw.name ?? raw.key).trim() || "—",
          value: parseNumeric(raw.value ?? raw.amount ?? raw.count, 0),
          max: raw.max !== undefined ? parseNumeric(raw.max, 0) : undefined,
          display: str(raw.display ?? raw.labelValue).trim(),
          hint: str(raw.hint ?? raw.note ?? raw.description).trim(),
        };
      }
      return { label: str(raw), value: 0, max: undefined, display: "", hint: "" };
    })
    .filter(Boolean);

  if (!items.length) {
    return { lines: [[{ text: "(нет данных)", fg: p.faint, italic: true }]], borderColor: p.accent, title: titleOf(spec, "▥"), titleColor: p.accent };
  }

  const specMax = parseNumeric(spec.max, 0);
  const overallMax =
    specMax > 0
      ? specMax
      : unit === "%"
        ? Math.max(100, ...items.map((it) => (it.max && it.max > 0 ? it.max : it.value)))
        : Math.max(...items.map((it) => (it.max && it.max > 0 ? it.max : it.value)), 1);
  let labelW = Math.min(Math.max(4, ...items.map((it) => strWidth(plainText(it.label)))), Math.max(8, Math.floor(inner * 0.38)));
  const valueTexts = items.map((it) => (it.display ? it.display : `${formatNumber(it.value)}${unit}`));
  let valueW = Math.min(Math.max(3, ...valueTexts.map((v) => strWidth(plainText(v)))), Math.max(8, Math.floor(inner * 0.28)));
  let barW = inner - labelW - 2 - valueW - 2;
  if (barW < 4) {
    const deficit = 4 - barW;
    const cutValue = Math.min(deficit, Math.max(0, valueW - 3));
    valueW -= cutValue;
    const cutLabel = Math.min(deficit - cutValue, Math.max(0, labelW - 4));
    labelW -= cutLabel;
    barW = Math.max(1, inner - labelW - 2 - valueW - 2);
  }

  const lines: Line[] = [];
  items.forEach((it, index) => {
    const color = swatch(p, index);
    const max = it.max && it.max > 0 ? it.max : overallMax;
    const ratio = max > 0 ? Math.max(0, Math.min(1, it.value / max)) : 0;
    const filled = Math.round(ratio * barW);
    const labelLines = wrapRich(it.label, labelW, { fg: p.text }, p);
    const valueLines = wrapRich(valueTexts[index], valueW, { fg: color, bold: true }, p);
    const height = Math.max(1, labelLines.length, valueLines.length);
    for (let li = 0; li < height; li++) {
      const row: Line = [];
      row.push(...fitLineToWidth(labelLines[li] ?? [], labelW, "left"));
      row.push({ text: "  " });
      if (li === 0) {
        row.push({ text: "█".repeat(filled), fg: color, bold: true });
        row.push({ text: "░".repeat(Math.max(0, barW - filled)), fg: mix(p.bg, color, 0.28), dim: true });
        row.push({ text: "  " });
        row.push(...fitLineToWidth(valueLines[0] ?? [], valueW, "right"));
      } else {
        row.push({ text: " ".repeat(barW) });
        row.push({ text: "  " });
        row.push(...fitLineToWidth(valueLines[li] ?? [], valueW, "right"));
      }
      lines.push(row);
    }
    if (it.hint) pushRich(lines, it.hint, Math.max(8, inner - labelW - 2), { fg: p.faint }, p, { text: " ".repeat(labelW + 2) });
  });

  const footer = str(spec.footer ?? spec.caption).trim();
  if (footer) {
    lines.push(emptyLine());
    pushRich(lines, footer, inner, { fg: p.muted, italic: true }, p);
  }
  return { lines, borderColor: p.accent, title: titleOf(spec, "▥"), titleColor: p.accent };
}

function buildBadges(spec: any, inner: number, p: Palette): Built {
  const rawItems: any[] = Array.isArray(spec.items) ? spec.items : Array.isArray(spec.badges) ? spec.badges : [];
  const pills: Array<{ text: string; color: string }> = rawItems.map((raw, index) => {
    const item = raw && typeof raw === "object" ? raw : { label: str(raw) };
    const label = str(item.label ?? item.name ?? item.title ?? item.value ?? "").trim() || "—";
    const value = str(item.value).trim();
    return { text: value && value !== label ? `${label}: ${value}` : label, color: swatch(p, index) };
  });
  const lines: Line[] = [];
  let current: Line = [];
  let used = 0;
  const maxPillTextW = Math.max(4, inner - 2);
  for (const pill of pills) {
    const bg = pill.color;
    const fg = contrastFg(bg);
    const base: RichStyle = { bg, fg, bold: true, tint: false };
    const wide = strWidth(plainText(singleLineText(pill.text))) > maxPillTextW;
    if (wide) {
      if (current.length) {
        lines.push(current);
        current = [];
        used = 0;
      }
      const wrapped = wrapRich(pill.text, maxPillTextW, base, p);
      for (const part of wrapped) {
        lines.push([{ text: " ", bg, fg, bold: true }, ...part, { text: " ", bg, fg, bold: true }]);
      }
      continue;
    }
    const textSpans = richSpans(singleLineText(pill.text), base, p);
    const w = spansWidth(textSpans) + 2;
    if (used > 0 && used + 2 + w > inner) {
      lines.push(current);
      current = [];
      used = 0;
    }
    if (used > 0) {
      current.push({ text: "  " });
      used += 2;
    }
    current.push({ text: " ", bg, fg, bold: true }, ...textSpans, { text: " ", bg, fg, bold: true });
    used += w;
  }
  if (current.length) lines.push(current);
  if (!lines.length) lines.push([{ text: "(нет тегов)", fg: p.faint, italic: true }]);
  const footer = str(spec.footer ?? spec.caption).trim();
  if (footer) {
    lines.push(emptyLine());
    pushRich(lines, footer, inner, { fg: p.muted, italic: true }, p);
  }
  return { lines, borderColor: p.accent2, title: titleOf(spec, "❖"), titleColor: p.accent2 };
}

function buildSpark(spec: any, inner: number, p: Palette): Built {
  const values: number[] = (Array.isArray(spec.data) ? spec.data : Array.isArray(spec.values) ? spec.values : [])
    .map((v: unknown) => parseNumeric(v, NaN))
    .filter((v: number) => Number.isFinite(v));
  const color = toneColor(spec.tone ?? "accent", p);
  if (!values.length) {
    return { lines: [[{ text: "(нет данных)", fg: p.faint, italic: true }]], borderColor: color, title: titleOf(spec, "∿"), titleColor: color };
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const last = values[values.length - 1];
  const first = values[0];
  const change = first !== 0 ? ((last - first) / Math.abs(first)) * 100 : 0;
  const lines: Line[] = [];
  lines.push([
    { text: " " + sparkText(values, Math.max(4, inner - 2)), fg: color, bold: true },
  ]);
  const sub: Line = [
    { text: ` мин ${formatNumber(min)}  ·  макс ${formatNumber(max)}  ·  сейчас ${formatNumber(last)}`, fg: p.text, bold: true },
  ];
  if (Number.isFinite(change) && first !== 0) {
    const sign = change >= 0 ? "+" : "";
    sub.push({ text: `  ${sign}${change.toFixed(1)}%`, fg: change >= 0 ? p.success : p.error, bold: true });
  }
  lines.push(sub);
  return { lines, borderColor: color, title: titleOf(spec, "∿"), titleColor: color };
}

function buildLineChart(spec: any, inner: number, p: Palette): Built {
  const rawSeries = Array.isArray(spec.series)
    ? spec.series
    : spec.data !== undefined || spec.values !== undefined
      ? [{ name: str(spec.name ?? spec.label ?? "value"), data: spec.data ?? spec.values }]
      : [];
  let labels: string[] = Array.isArray(spec.labels) ? spec.labels.map((l: unknown) => str(l)) : [];
  const series = rawSeries
    .map((s: any) => {
      const obj = Array.isArray(s) ? { data: s } : s && typeof s === "object" ? s : { data: [s] };
      const rawData: any[] = Array.isArray(obj.data) ? obj.data : Array.isArray(obj.values) ? obj.values : [];
      const points: Array<{ x: number; y: number }> = [];
      rawData.forEach((item, index) => {
        if (Array.isArray(item) && item.length >= 2) {
          const y = parseNumeric(item[1], NaN);
          if (Number.isFinite(y)) {
            points.push({ x: index, y });
            if (!labels[index] && (typeof item[0] === "string" || typeof item[0] === "number")) labels[index] = str(item[0]);
          }
        } else if (item && typeof item === "object") {
          const y = parseNumeric(item.y ?? item.value, NaN);
          if (Number.isFinite(y)) points.push({ x: index, y });
        } else {
          const y = parseNumeric(item, NaN);
          if (Number.isFinite(y)) points.push({ x: index, y });
        }
      });
      return { name: str(obj.name ?? obj.label ?? "value"), points, color: str(obj.color) };
    })
    .filter((s: any) => s.points.length > 0);

  const accent = p.accent2;
  if (!series.length) {
    return { lines: [[{ text: "(нет данных для графика)", fg: p.faint, italic: true }]], borderColor: accent, title: titleOf(spec, "∿"), titleColor: accent };
  }

  const chartH = Math.max(4, Math.min(14, Math.floor(parseNumeric(spec.height, 7))));
  const axisW = 6;
  const chartW = Math.max(10, inner - axisW - 2);
  const dotsW = chartW * 2;
  const dotsH = chartH * 4;
  const padDots = 1;

  const allY = series.flatMap((s: any) => s.points.map((pt: any) => pt.y));
  const allX = series.flatMap((s: any) => s.points.map((pt: any) => pt.x));
  let yMin = spec.yMin !== undefined ? parseNumeric(spec.yMin, Math.min(...allY)) : Math.min(...allY);
  let yMax = spec.yMax !== undefined ? parseNumeric(spec.yMax, Math.max(...allY)) : Math.max(...allY);
  if (yMax === yMin) {
    yMax += Math.abs(yMax || 1);
    yMin -= Math.abs(yMin || 1);
  } else {
    const pad = (yMax - yMin) * 0.06;
    yMin -= pad;
    yMax += pad;
  }
  const xMin = Math.min(...allX);
  const xMax = Math.max(...allX);

  const cells = Array.from({ length: chartH }, () => new Int32Array(chartW));
  const owners = Array.from({ length: chartH }, () => new Int8Array(chartW).fill(-1));
  const xMap = (x: number) => {
    if (xMax === xMin) return Math.round((dotsW - 1) / 2);
    return Math.round(((x - xMin) / (xMax - xMin)) * (dotsW - 1 - padDots * 2) + padDots);
  };
  const yMap = (y: number) => {
    const ratio = (y - yMin) / (yMax - yMin);
    return Math.round((1 - ratio) * (dotsH - 1 - padDots * 2) + padDots);
  };
  const setDot = (dx: number, dy: number, owner: number) => {
    dx = Math.max(0, Math.min(dotsW - 1, dx));
    dy = Math.max(0, Math.min(dotsH - 1, dy));
    const cx = Math.floor(dx / 2);
    const cy = Math.floor(dy / 4);
    const subX = dx % 2;
    const subY = dy % 4;
    const bits = subX === 0 ? [0x01, 0x02, 0x04, 0x40] : [0x08, 0x10, 0x20, 0x80];
    cells[cy][cx] |= bits[subY];
    owners[cy][cx] = owner;
  };
  const seriesColors = swatches(p);
  series.forEach((s: any, seriesIndex: number) => {
    const color = /^#[0-9a-fA-F]{6}$/.test(s.color) ? s.color : seriesColors[seriesIndex % seriesColors.length];
    s.resolvedColor = color;
    let prev: { x: number; y: number } | undefined;
    for (const point of s.points) {
      const dot = { x: xMap(point.x), y: yMap(point.y) };
      if (!prev) {
        setDot(dot.x, dot.y, seriesIndex);
      } else {
        const steps = Math.max(1, Math.max(Math.abs(dot.x - prev.x), Math.abs(dot.y - prev.y)));
        for (let step = 0; step <= steps; step++) {
          const t = step / steps;
          setDot(Math.round(prev.x + (dot.x - prev.x) * t), Math.round(prev.y + (dot.y - prev.y) * t), seriesIndex);
        }
      }
      prev = dot;
    }
  });

  const unit = plainText(str(spec.unit ?? "").trim());
  const yLabel = (value: number) => {
    const abs = Math.abs(value);
    const text = abs >= 1000 ? formatNumber(Math.round(value)) : formatNumber(Math.round(value * 10) / 10);
    return truncate(text + unit, axisW - 1);
  };
  const lines: Line[] = [];
  const midValue = (yMin + yMax) / 2;
  for (let row = 0; row < chartH; row++) {
    let left = "";
    if (row === 0) left = yLabel(yMax);
    else if (row === Math.floor(chartH / 2)) left = yLabel(midValue);
    else if (row === chartH - 1) left = yLabel(yMin);
    const line: Line = [
      { text: padStartW(left, axisW), fg: p.faint },
      { text: " │ ", fg: p.border, dim: true },
    ];
    let runText = "";
    let runColor: string | undefined;
    const flush = () => {
      if (!runText) return;
      line.push({ text: runText, fg: runColor, bold: true });
      runText = "";
      runColor = undefined;
    };
    for (let col = 0; col < chartW; col++) {
      const code = cells[row][col];
      const owner = owners[row][col];
      const ch = code ? String.fromCharCode(0x2800 + code) : " ";
      const color = code && owner >= 0 ? (series[owner] as any).resolvedColor ?? p.text : undefined;
      if (color !== runColor) {
        flush();
        runColor = color;
      }
      runText += ch;
    }
    flush();
    lines.push(line);
  }
  lines.push([{ text: " ".repeat(axisW) + " └" + "─".repeat(chartW), fg: p.border, dim: true }]);

  const xLabelTexts = labels.map((l) => plainText(l)).filter((l) => l.trim().length > 0);
  let xAxisLine = "";
  if (xLabelTexts.length >= 2) {
    const left = truncate(xLabelTexts[0], Math.floor(chartW / 3));
    const right = truncate(xLabelTexts[xLabelTexts.length - 1], Math.floor(chartW / 3));
    const space = Math.max(1, chartW - strWidth(left) - strWidth(right));
    xAxisLine = left + " ".repeat(space) + right;
  } else if (xLabelTexts.length === 1) {
    xAxisLine = truncate(xLabelTexts[0], chartW);
  }
  if (xAxisLine) lines.push([{ text: " ".repeat(axisW + 1) + xAxisLine, fg: p.faint }]);

  const legend: Line = [];
  series.forEach((s: any, index: number) => {
    const color = s.resolvedColor ?? swatches(p)[index % swatches(p).length];
    const lastPoint = s.points[s.points.length - 1];
    const label = `${plainText(s.name || "series")} ${formatNumber(Math.round(lastPoint.y * 10) / 10)}${unit}`;
    if (index > 0) legend.push({ text: "   " });
    legend.push({ text: "● ", fg: color, bold: true }, { text: truncate(label, Math.max(6, Math.floor(inner / Math.max(2, series.length)) - 4)), fg: p.text });
    if (index > 0 && index < series.length - 1) legend.push({ text: "  " });
  });
  if (legend.length) {
    lines.push(emptyLine());
    lines.push(legend);
  }
  return { lines, borderColor: accent, title: titleOf(spec, "∿"), titleColor: accent };
}

function buildHeatmap(spec: any, inner: number, p: Palette): Built {
  const rawRows: any[] = Array.isArray(spec.rows)
    ? spec.rows
    : Array.isArray(spec.data)
      ? spec.data
      : [];
  const rows: Array<Array<number | null>> = rawRows.map((row) =>
    Array.isArray(row)
      ? row.map((v) => {
          const num = parseNumeric(v, NaN);
          return Number.isFinite(num) ? num : null;
        })
      : [],
  );
  const rowLabels: string[] = (Array.isArray(spec.rowLabels) ? spec.rowLabels : Array.isArray(spec.rows) && spec.rowLabels === undefined ? rawRows.map((_, i) => "") : []).map((x: unknown) => plainText(str(x)));
  const colLabels: string[] = Array.isArray(spec.colLabels) ? spec.colLabels.map((x: unknown) => plainText(str(x))) : [];
  const accent = p.accent3;
  if (!rows.length || rows.every((r) => r.length === 0)) {
    return { lines: [[{ text: "(нет данных тепловой карты)", fg: p.faint, italic: true }]], borderColor: accent, title: titleOf(spec, "▦"), titleColor: accent };
  }
  const numericValues = rows.flat().filter((v): v is number => v !== null);
  if (!numericValues.length) {
    return { lines: [[{ text: "(нет данных тепловой карты)", fg: p.faint, italic: true }]], borderColor: accent, title: titleOf(spec, "▦"), titleColor: accent };
  }
  const min = spec.min !== undefined ? parseNumeric(spec.min, Math.min(...numericValues)) : Math.min(...numericValues);
  const max = spec.max !== undefined ? parseNumeric(spec.max, Math.max(...numericValues)) : Math.max(...numericValues);
  const span = max - min || 1;
  const cols = Math.max(...rows.map((r) => r.length));
  const longestLabel = Math.min(14, Math.max(0, ...rowLabels.map((l) => strWidth(l))));
  const valueWidth = Math.max(...numericValues.map((v) => strWidth(formatNumber(v))));
  const cellW = Math.max(3, Math.min(6, valueWidth + 2));
  const maxColsByWidth = Math.max(1, Math.floor((inner - longestLabel - (longestLabel ? 1 : 0)) / (cellW + 1)));
  const shownCols = Math.min(cols, maxColsByWidth);
  const lines: Line[] = [];
  if (colLabels.length) {
    const header: Line = [{ text: " ".repeat(longestLabel + (longestLabel ? 1 : 0)), fg: p.muted }];
    for (let c = 0; c < shownCols; c++) {
      const label = truncate(colLabels[c] ?? "", cellW);
      header.push({ text: padStartW(label, cellW) + " ", fg: p.muted, bold: true });
    }
    lines.push(header);
  }
  rows.forEach((row, r) => {
    const line: Line = [];
    if (longestLabel > 0) {
      line.push({ text: padEndW(truncate(rowLabels[r] ?? "", longestLabel), longestLabel) + " ", fg: p.muted });
    }
    for (let c = 0; c < shownCols; c++) {
      const value = row[c];
      if (value === null || value === undefined) {
        line.push({ text: padStartW("·", cellW) + " ", fg: p.faint });
        continue;
      }
      const norm = Math.max(0, Math.min(1, (value - min) / span));
      const bg = mix(p.panel, accent, 0.08 + norm * 0.66);
      const text = padStartW(truncate(formatNumber(value), cellW - 1), cellW - 1) + " ";
      line.push({ text, bg, fg: contrastFg(bg), bold: norm > 0.55 });
    }
    lines.push(fillBg(line, inner, p.panel));
  });
  const footer = str(spec.footer ?? spec.caption).trim();
  lines.push(emptyLine());
  if (footer) {
    pushRich(lines, footer, inner, { fg: p.muted, italic: true }, p);
  } else {
    const unit = plainText(str(spec.unit ?? ""));
    lines.push([
      { text: "min ", fg: p.faint },
      { text: formatNumber(min) + unit, fg: accent, bold: true },
      { text: "   ·   max ", fg: p.faint },
      { text: formatNumber(max) + unit, fg: accent, bold: true },
    ]);
  }
  return { lines, borderColor: accent, title: titleOf(spec, "▦"), titleColor: accent };
}

function buildDiff(spec: any, inner: number, p: Palette): Built {
  let rawLines: any[] = [];
  if (typeof spec.diff === "string") rawLines = spec.diff.split(/\r?\n/);
  else if (typeof spec.text === "string") rawLines = spec.text.split(/\r?\n/);
  else if (Array.isArray(spec.lines)) rawLines = spec.lines;
  else if (Array.isArray(spec.items)) rawLines = spec.items;
  else if (Array.isArray(spec.rows)) rawLines = spec.rows;

  type DiffKind = "add" | "del" | "hunk" | "ctx";
  const parsed: Array<{ kind: DiffKind; text: string }> = [];
  for (const item of rawLines) {
    if (item && typeof item === "object" && !Array.isArray(item)) {
      let kind: DiffKind = "ctx";
      const t = String(item.type ?? item.kind ?? "").toLowerCase();
      if (/add|new|plus|ins/.test(t)) kind = "add";
      else if (/del|remove|minus/.test(t)) kind = "del";
      else if (/hunk|section|meta/.test(t)) kind = "hunk";
      parsed.push({ kind, text: str(item.text ?? item.line ?? item.content ?? "") });
      continue;
    }
    const line = str(item);
    if (line.startsWith("@@")) parsed.push({ kind: "hunk", text: line });
    else if (line.startsWith("+")) parsed.push({ kind: "add", text: line.slice(1) });
    else if (line.startsWith("-")) parsed.push({ kind: "del", text: line.slice(1) });
    else parsed.push({ kind: "ctx", text: line.startsWith(" ") ? line.slice(1) : line });
  }
  const lines: Line[] = [];
  const accent = p.accent;
  const contentWidth = Math.max(8, inner - 4);
  parsed.forEach((entry) => {
    const color = entry.kind === "add" ? p.success : entry.kind === "del" ? p.error : entry.kind === "hunk" ? p.accent : p.muted;
    const bg = entry.kind === "add" ? mix(p.panel, p.success, 0.14) : entry.kind === "del" ? mix(p.panel, p.error, 0.14) : entry.kind === "hunk" ? mix(p.panel, p.accent, 0.12) : p.panel;
    const prefix = entry.kind === "add" ? " + " : entry.kind === "del" ? " - " : "   ";
    const wrapped = wrapText(entry.text || " ", contentWidth);
    wrapped.forEach((textLine, index) => {
      const row: Line = index === 0
        ? [{ text: prefix, fg: color, bg, bold: true }, { text: textLine, fg: entry.kind === "hunk" ? color : p.text, bg, bold: entry.kind === "hunk" }]
        : [{ text: "   ", bg }, { text: textLine, fg: p.text, bg }];
      lines.push(fillBg(row, inner, bg));
    });
  });
  if (!lines.length) lines.push([{ text: "(нет изменений)", fg: p.faint, italic: true }]);
  return { lines, borderColor: accent, title: titleOf(spec, "±"), titleColor: accent };
}

/* ------------------------------------------------------------------ */
/* Canvas (cell grid) helpers for diagrams                             */
/* ------------------------------------------------------------------ */

type Cell = {
  ch: string;
  fg?: string;
  bg?: string;
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
};

function blankRow(width: number): Cell[] {
  return Array.from({ length: width }, () => ({ ch: " " }));
}

function putCell(row: Cell[], col: number, ch: string, style: Omit<Cell, "ch"> = {}) {
  if (col < 0 || col >= row.length) return;
  row[col] = { ch, ...style };
}

function putText(row: Cell[], col: number, text: string, style: Omit<Cell, "ch"> = {}) {
  let x = col;
  for (const ch of String(text)) {
    const w = charWidth(ch);
    if (w === 0) continue;
    if (x >= row.length) break;
    if (x >= 0) row[x] = { ch, ...style };
    if (w === 2 && x + 1 < row.length) row[x + 1] = { ch: "", skip: true, ...style } as Cell & { skip?: boolean };
    x += w;
  }
}

function rowToLine(row: Cell[]): Line {
  const spans: Line = [];
  let lastEnd = row.length - 1;
  while (lastEnd >= 0) {
    const cell = row[lastEnd];
    if ((cell.ch === " " || cell.ch === "") && !cell.bg) lastEnd--;
    else break;
  }
  for (let i = 0; i <= lastEnd; i++) {
    const cell = row[i];
    if ((cell as any).skip || cell.ch === "") continue;
    const prev = spans[spans.length - 1];
    if (prev && prev.fg === cell.fg && prev.bg === cell.bg && !!prev.bold === !!cell.bold && !!prev.dim === !!cell.dim) {
      prev.text += cell.ch;
    } else {
      spans.push({ text: cell.ch, fg: cell.fg, bg: cell.bg, bold: cell.bold, dim: cell.dim, italic: cell.italic });
    }
  }
  return spans.length ? spans : [{ text: " " }];
}

/* ------------------------------------------------------------------ */
/* Diagram widgets: tree, flow, sequence                               */
/* ------------------------------------------------------------------ */

function buildTree(spec: any, inner: number, p: Palette): Built {
  const rawRoot = spec.root ?? spec.tree ?? spec.data;
  const rootNode = rawRoot && typeof rawRoot === "object"
    ? rawRoot
    : Array.isArray(spec.items)
      ? { label: str(spec.title ?? "root"), children: spec.items }
      : rawRoot !== undefined
        ? { label: str(rawRoot) }
        : null;
  if (!rootNode) {
    return { lines: [[{ text: "(нет данных дерева)", fg: p.faint, italic: true }]], borderColor: p.accent, title: titleOf(spec, "❖"), titleColor: p.accent };
  }
  const accent = p.accent;
  const lines: Line[] = [];
  const rootLabel = str(rootNode.label ?? rootNode.title ?? rootNode.name ?? spec.title ?? "root").trim() || "root";
  const rootDetail = str(rootNode.detail ?? rootNode.description ?? rootNode.value ?? "").trim();
  const rootColor = rootNode.tone ? toneColor(rootNode.tone, p) : accent;
  const rootFg = contrastFg(rootColor);
  const rootBase: RichStyle = { fg: rootFg, bg: rootColor, bold: true, tint: false };
  const rootLabelMaxW = Math.max(4, inner - 4);
  const rootLabelOne = singleLineText(rootLabel);
  if (strWidth(plainText(rootLabelOne)) <= rootLabelMaxW) {
    const pillSpans: Line = [
      { text: " ", bg: rootColor, fg: rootFg, bold: true },
      ...richSpans(rootLabelOne, rootBase, p),
      { text: " ", bg: rootColor, fg: rootFg, bold: true },
    ];
    const rootRow: Line = [...pillSpans];
    let detailInline = false;
    const room = inner - spansWidth(pillSpans) - 2;
    if (rootDetail) {
      const detailOne = singleLineText(rootDetail);
      if (room >= 8 && strWidth(plainText(detailOne)) <= room) {
        rootRow.push({ text: "  ", fg: p.muted }, ...richSpans(detailOne, { fg: p.muted }, p));
        detailInline = true;
      }
    }
    lines.push(rootRow);
    if (rootDetail && !detailInline) {
      pushRich(lines, rootDetail, inner - 2, { fg: p.muted }, p, { text: "  ", fg: p.muted });
    }
  } else {
    const wrappedRoot = wrapRich(rootLabel, rootLabelMaxW, rootBase, p);
    for (const part of wrappedRoot) {
      lines.push([
        { text: " ", bg: rootColor, fg: rootFg, bold: true },
        ...part.map((span) => ({ ...span, bg: rootColor })),
        { text: " ", bg: rootColor, fg: rootFg, bold: true },
      ]);
    }
    if (rootDetail) {
      pushRich(lines, rootDetail, inner - 2, { fg: p.muted }, p, { text: "  ", fg: p.muted });
    }
  }

  function renderChildren(node: any, prefix: string, childColor: string, depth: number) {
    const children: any[] = Array.isArray(node.children) ? node.children : Array.isArray(node.items) ? node.items : Array.isArray(node.nodes) ? node.nodes : [];
    children.forEach((rawChild, index) => {
      const child = rawChild && typeof rawChild === "object" ? rawChild : { label: str(rawChild) };
      const isLast = index === children.length - 1;
      const childOwnColor = child.tone ? toneColor(child.tone, p) : childColor;
      const branchColor = depth === 0 && !child.tone ? swatch(p, index + 1) : childOwnColor;
      const connector = prefix + (isLast ? "└─ " : "├─ ");
      const label = str(child.label ?? child.title ?? child.name ?? child.text ?? "").trim() || "—";
      const detail = str(child.detail ?? child.description ?? child.value ?? child.hint ?? "").trim();
      const labelWidth = Math.max(4, inner - strWidth(connector) - 2);
      const wrapped = wrapRich(label, labelWidth, { fg: p.text, bold: true }, p);
      let detailBelow = false;
      wrapped.forEach((part, partIndex) => {
        if (partIndex === 0) {
          const row: Line = [
            { text: prefix, fg: p.border },
            { text: isLast ? "└─ " : "├─ ", fg: p.border, bold: true },
            { text: "◆ ", fg: branchColor, bold: true },
            ...part,
          ];
          if (detail) {
            const room = inner - lineWidth(row) - 2;
            const detailOne = singleLineText(detail);
            if (room >= 8 && strWidth(plainText(detailOne)) <= room) {
              row.push({ text: "  ", fg: p.muted }, ...richSpans(detailOne, { fg: p.muted }, p));
            } else {
              detailBelow = true;
            }
          }
          lines.push(row);
        } else {
          const pad = prefix + (isLast ? "   " : "│  ");
          lines.push([
            { text: pad, fg: p.border },
            { text: "  ", fg: p.border },
            ...part,
          ]);
        }
      });
      const childPrefix = prefix + (isLast ? "   " : "│  ");
      if (detailBelow && detail) {
        pushRich(lines, detail, Math.max(6, inner - strWidth(childPrefix) - 4), { fg: p.muted }, p, { text: childPrefix + "  ", fg: p.muted });
      }
      renderChildren(child, childPrefix, branchColor, depth + 1);
    });
  }

  const rootChildren = Array.isArray(rootNode.children)
    ? rootNode.children
    : Array.isArray(rootNode.items)
      ? rootNode.items
      : Array.isArray(rootNode.nodes)
        ? rootNode.nodes
        : [];
  if (rootChildren.length) {
    // Links from the root pill to its first-level branches.
    const topChildren = rootChildren;
    topChildren.forEach((rawChild, index) => {
      const child = rawChild && typeof rawChild === "object" ? rawChild : { label: str(rawChild) };
      const isLast = index === topChildren.length - 1;
      const branchColor = child.tone ? toneColor(child.tone, p) : swatch(p, index + 1);
      const connector = isLast ? "└─ " : "├─ ";
      const label = str(child.label ?? child.title ?? child.name ?? child.text ?? "").trim() || "—";
      const detail = str(child.detail ?? child.description ?? child.value ?? child.hint ?? "").trim();
      const prefixIndent = "  ";
      const labelWidth = Math.max(4, inner - prefixIndent.length - strWidth(connector) - 2);
      const wrapped = wrapRich(label, labelWidth, { fg: p.text, bold: true }, p);
      let detailBelow = false;
      wrapped.forEach((part, partIndex) => {
        if (partIndex === 0) {
          const row: Line = [
            { text: prefixIndent, fg: p.border },
            { text: connector, fg: p.border, bold: true },
            { text: "◆ ", fg: branchColor, bold: true },
            ...part,
          ];
          if (detail) {
            const room = inner - lineWidth(row) - 2;
            const detailOne = singleLineText(detail);
            if (room >= 8 && strWidth(plainText(detailOne)) <= room) {
              row.push({ text: "  ", fg: p.muted }, ...richSpans(detailOne, { fg: p.muted }, p));
            } else {
              detailBelow = true;
            }
          }
          lines.push(row);
        } else {
          lines.push([
            { text: prefixIndent + (isLast ? "   " : "│  ") + "  ", fg: p.border },
            ...part,
          ]);
        }
      });
      if (detailBelow && detail) {
        pushRich(lines, detail, Math.max(6, inner - 8), { fg: p.muted }, p, { text: prefixIndent + (isLast ? "   " : "│  ") + "  ", fg: p.muted });
      }
      renderChildren(child, prefixIndent + (isLast ? "   " : "│  "), branchColor, 1);
    });
  }

  const footer = str(spec.footer ?? spec.caption).trim();
  if (footer) {
    lines.push(emptyLine());
    pushRich(lines, footer, inner, { fg: p.muted, italic: true }, p);
  }
  return { lines, borderColor: accent, title: titleOf(spec, "❖"), titleColor: accent };
}

function buildFlowBox(step: { label: string; detail: string; color: string }, width: number, p: Palette): Line[] {
  const innerW = width - 2;
  const textW = Math.max(4, innerW - 2);
  const bg = mix(p.panel, step.color, 0.16);
  const fg = p.text;
  const labelLines = wrapRich(step.label || "—", textW, { fg, bold: true, tint: false }, p);
  const detailLines = step.detail ? wrapRich(step.detail, textW, { fg: p.muted, dim: true, tint: false }, p) : [];
  const content: Line[] = [];
  labelLines.forEach((line) => content.push(line));
  detailLines.forEach((line) => content.push(line));
  if (!content.length) content.push([{ text: " ", fg }]);

  const borderTop = "╭" + "─".repeat(width - 2) + "╮";
  const borderBottom = "╰" + "─".repeat(width - 2) + "╯";
  const lines: Line[] = [[{ text: borderTop, fg: step.color, bg: p.panel, bold: true }]];
  for (const line of content) {
    const textWidth = lineWidth(line);
    const row: Line = [
      { text: "│", fg: step.color, bg: p.panel, bold: true },
      { text: " ", bg },
      ...line.map((span) => ({ ...span, bg: span.bg ?? bg })),
      { text: " ".repeat(Math.max(0, textW - textWidth)), bg },
      { text: " ", bg },
      { text: "│", fg: step.color, bg: p.panel, bold: true },
    ];
    lines.push(row);
  }
  lines.push([{ text: borderBottom, fg: step.color, bg: p.panel, bold: true }]);
  return lines;
}

function buildFlow(spec: any, inner: number, p: Palette): Built {
  const rawSteps: any[] = Array.isArray(spec.steps)
    ? spec.steps
    : Array.isArray(spec.nodes)
      ? spec.nodes
      : Array.isArray(spec.items)
        ? spec.items
        : [];
  const steps = rawSteps.map((raw, index) => {
    const item = raw && typeof raw === "object" ? raw : { label: str(raw) };
    return {
      label: str(item.label ?? item.title ?? item.name ?? item.text ?? "").trim() || `Шаг ${index + 1}`,
      detail: str(item.detail ?? item.description ?? item.hint ?? item.value ?? "").trim(),
      color: item.tone ? toneColor(item.tone, p) : swatch(p, index),
    };
  });
  const accent = p.accent;
  if (!steps.length) {
    return { lines: [[{ text: "(нет шагов схемы)", fg: p.faint, italic: true }]], borderColor: accent, title: titleOf(spec, "⇢"), titleColor: accent };
  }

  const direction = String(spec.direction ?? "auto").toUpperCase();
  const n = steps.length;
  const desiredWidths = steps.map((s) => {
    const widest = Math.max(strWidth(plainText(s.label)), s.detail ? Math.min(strWidth(plainText(s.detail)), 20) : 0);
    return Math.max(12, Math.min(22, widest + 4));
  });
  const gapW = 5;
  const lrTotal = desiredWidths.reduce((a, b) => a + b, 0) + gapW * (n - 1);
  const useHorizontal = (direction === "LR" || direction === "AUTO" || direction === "AUTO") && direction !== "TB" && lrTotal <= inner && n <= 5;

  const lines: Line[] = [];
  if (useHorizontal) {
    const boxes = steps.map((step, index) => buildFlowBox(step, desiredWidths[index], p));
    const maxH = Math.max(...boxes.map((b) => b.length));
    const arrowRow = 1 + Math.max(0, Math.floor((maxH - 2) / 2));
    for (let rowIndex = 0; rowIndex < maxH; rowIndex++) {
      const row: Line = [];
      boxes.forEach((box, boxIndex) => {
        const boxLine = box[rowIndex];
        if (boxLine) row.push(...boxLine);
        else if (rowIndex > 0 && rowIndex < maxH - 1) {
          row.push({ text: "│" + " ".repeat(desiredWidths[boxIndex] - 2) + "│", fg: steps[boxIndex].color, bg: p.panel });
        } else row.push({ text: " ".repeat(desiredWidths[boxIndex]) });
        if (boxIndex < boxes.length - 1) {
          const arrowColor = steps[boxIndex + 1].color;
          if (rowIndex === arrowRow) {
            row.push({ text: " ──▶ ", fg: arrowColor, bold: true });
          } else {
            row.push({ text: " ".repeat(gapW) });
          }
        }
      });
      lines.push(row);
    }
  } else {
    const boxW = Math.max(24, Math.min(inner, 46));
    const offset = Math.max(0, Math.floor((inner - boxW) / 2));
    steps.forEach((step, index) => {
      const box = buildFlowBox(step, boxW, p);
      box.forEach((line) => {
        lines.push(offset > 0 ? [{ text: " ".repeat(offset) }, ...line] : line);
      });
      if (index < steps.length - 1) {
        const nextColor = steps[index + 1].color;
        lines.push([
          { text: " ".repeat(offset + Math.floor(boxW / 2) - 1) },
          { text: "▼", fg: nextColor, bold: true },
        ]);
      }
    });
  }

  const footer = str(spec.footer ?? spec.caption).trim();
  if (footer) {
    lines.push(emptyLine());
    pushRich(lines, footer, inner, { fg: p.muted, italic: true }, p);
  }
  return { lines, borderColor: accent, title: titleOf(spec, "⇢"), titleColor: accent };
}

function buildSequence(spec: any, inner: number, p: Palette): Built {
  const accent = p.accent3;
  let participantsRaw: any[] = Array.isArray(spec.participants) ? spec.participants : [];
  const messagesRaw: any[] = Array.isArray(spec.messages)
    ? spec.messages
    : Array.isArray(spec.steps)
      ? spec.steps
      : [];

  if (!participantsRaw.length) {
    const seen = new Map<string, string>();
    for (const msg of messagesRaw) {
      if (!msg || typeof msg !== "object") continue;
      for (const key of ["from", "to"]) {
        const value = str(msg[key]).trim();
        if (value && !seen.has(value)) seen.set(value, value);
      }
    }
    participantsRaw = Array.from(seen.entries()).map(([id, label]) => ({ id, label }));
  }

  const participants = participantsRaw.map((raw, index) => {
    const item = raw && typeof raw === "object" ? raw : { label: str(raw) };
    const label = plainText(str(item.label ?? item.name ?? item.title ?? item.id ?? `P${index + 1}`).trim() || `P${index + 1}`);
    const id = str(item.id ?? label).trim() || label;
    return { id, label, color: item.tone ? toneColor(item.tone, p) : swatch(p, index) };
  });

  if (!participants.length) {
    return { lines: [[{ text: "(нет участников sequence-диаграммы)", fg: p.faint, italic: true }]], borderColor: accent, title: titleOf(spec, "⇄"), titleColor: accent };
  }

  const n = participants.length;
  const width = Math.max(24, inner);
  const xs = participants.map((_, i) => Math.floor(((i + 0.5) * width) / n));
  const rows: Array<{ cells: Cell[]; hasLife?: boolean }> = [];
  const pushRow = (withLifelines: boolean) => {
    const row = blankRow(width);
    if (withLifelines) {
      participants.forEach((pt, i) => {
        putCell(row, xs[i], "│", { fg: mix(pt.color, p.panel, 0.4), bold: false });
      });
    }
    rows.push({ cells: row, hasLife: withLifelines });
    return row;
  };

  const slot = Math.max(6, Math.floor(width / n));
  const headerTextW = Math.max(4, slot - 4);
  const headerLines = participants.map((pt) => wrapText(pt.label, headerTextW));
  const headerHeight = Math.max(1, ...headerLines.map((lines) => lines.length));
  for (let lineIndex = 0; lineIndex < headerHeight; lineIndex++) {
    const header = blankRow(width);
    participants.forEach((pt, i) => {
      const line = headerLines[i][lineIndex];
      if (line === undefined) return;
      const label = " " + (line || " ") + " ";
      const start = Math.max(0, Math.min(width - strWidth(label), xs[i] - Math.floor(strWidth(label) / 2)));
      putText(header, start, label, { bg: pt.color, fg: contrastFg(pt.color), bold: true });
    });
    rows.push({ cells: header, hasLife: false });
  }
  pushRow(true);

  const indexOf = (value: unknown) => {
    const text = str(value).trim();
    return participants.findIndex((pt) => pt.id === text || pt.label === text);
  };

  for (const rawMsg of messagesRaw) {
    if (!rawMsg || typeof rawMsg !== "object") continue;
    const from = indexOf(rawMsg.from ?? rawMsg.fromId ?? rawMsg.source);
    const to = indexOf(rawMsg.to ?? rawMsg.toId ?? rawMsg.target);
    if (from < 0 || to < 0) continue;
    const kind = String(rawMsg.kind ?? rawMsg.type ?? "").toLowerCase();
    const color = /return|response|reply|res/.test(kind)
      ? p.success
      : rawMsg.tone
        ? toneColor(rawMsg.tone, p)
        : participants[from].color;
    const label = plainText(str(rawMsg.label ?? rawMsg.text ?? rawMsg.message ?? "").trim());

    if (from === to) {
      const x = xs[from];
      const nextX = from < participants.length - 1 ? xs[from + 1] : undefined;
      const maxLabelW = nextX !== undefined ? Math.max(4, nextX - x - 2) : Math.max(4, width - x - 2);
      const labelLines = label ? wrapText(label, maxLabelW) : [];
      const labelRows = Math.max(1, labelLines.length);
      for (let li = 0; li < labelRows; li++) {
        const labelRow = pushRow(true);
        const lineText = labelLines[li];
        if (lineText) {
          putText(labelRow, Math.min(width - 1, x + 2), lineText, { fg: p.text, bold: true, bg: p.panel });
        }
      }
      const loopRow = pushRow(true);
      putCell(loopRow, x, "├", { fg: color, bold: true });
      for (let c = x + 1; c <= Math.min(width - 1, x + 3); c++) putCell(loopRow, c, c === x + 3 ? "╮" : "─", { fg: color, bold: true });
      const backRow = pushRow(true);
      if (x + 3 < width) putCell(backRow, x + 3, "╯", { fg: color, bold: true });
      if (x + 2 < width) putCell(backRow, x + 2, "◀", { fg: color, bold: true });
      if (x + 1 < width) putCell(backRow, x + 1, "─", { fg: color, bold: true });
      pushRow(true);
      continue;
    }

    const x1 = xs[from];
    const x2 = xs[to];
    const left = Math.min(x1, x2);
    const right = Math.max(x1, x2);
    if (label) {
      const maxLabelW = Math.max(4, right - left - 1);
      const labelLines = wrapText(label, maxLabelW);
      for (const line of labelLines) {
        const labelRow = pushRow(true);
        const text = line || " ";
        const tw = strWidth(text);
        const start = Math.max(0, Math.min(width - tw, left + Math.max(1, Math.floor((right - left - tw) / 2))));
        putText(labelRow, start, text, { fg: p.text, bold: true, bg: p.panel });
      }
    }
    const arrowRow = pushRow(true);
    for (let c = left + 1; c < right; c++) putCell(arrowRow, c, "─", { fg: color, bold: true });
    if (x2 > x1) putCell(arrowRow, x2, "▶", { fg: color, bold: true });
    else putCell(arrowRow, x2, "◀", { fg: color, bold: true });
    pushRow(true);
  }

  const lines: Line[] = rows.map((row) => rowToLine(row.cells));
  const footer = str(spec.footer ?? spec.caption).trim();
  if (footer) {
    lines.push(emptyLine());
    pushRich(lines, footer, inner, { fg: p.muted, italic: true }, p);
  }
  return { lines, borderColor: accent, title: titleOf(spec, "⇄"), titleColor: accent };
}

function buildError(message: string, p: Palette): Built {
  const bg = mix(p.panel, p.error, 0.14);
  const content = [
    ...wrapText(`Виджет не распознан: ${message}`, 60 - 4),
  ];
  const lines: Line[] = content.map((text) => fillBg([{ text: "  " + text, fg: p.text, bg }], 60, bg));
  lines.push(fillBg([{ text: '  Ожидается JSON вида {"type":"card","title":"...","items":[...]}', fg: p.muted, bg, italic: true }], 60, bg));
  return {
    lines,
    borderColor: p.error,
    title: " ui ",
    titleColor: p.error,
  };
}

export function buildWidget(spec: any, inner: number, p: Palette): Built {
  const width = Math.max(16, inner);
  switch (spec.type) {
    case "card":
      return buildCard(spec, width, p);
    case "callout":
      return buildCallout(spec, width, p);
    case "stats":
    case "dashboard":
      return buildTiles(spec, width, p);
    case "table":
      return buildTable(spec, width, p);
    case "choices":
      return buildChoices(spec, width, p);
    case "steps":
      return buildSteps(spec, width, p);
    case "bars":
      return buildBars(spec, width, p);
    case "badges":
      return buildBadges(spec, width, p);
    case "spark":
      return buildSpark(spec, width, p);
    case "line":
      return buildLineChart(spec, width, p);
    case "heatmap":
      return buildHeatmap(spec, width, p);
    case "diff":
      return buildDiff(spec, width, p);
    case "tree":
      return buildTree(spec, width, p);
    case "flow":
      return buildFlow(spec, width, p);
    case "sequence":
      return buildSequence(spec, width, p);
    default:
      if (Array.isArray(spec.columns) && Array.isArray(spec.rows)) return buildTable(spec, width, p);
      if (Array.isArray(spec.options)) return buildChoices(spec, width, p);
      if (Array.isArray(spec.series) || Array.isArray(spec.data)) return buildLineChart(spec, width, p);
      return buildCard(spec, width, p);
  }
}

/* ------------------------------------------------------------------ */
/* Code block renderer                                                 */
/* ------------------------------------------------------------------ */

export type RendererOptions = {
  theme?: () => Palette;
  maxWidth?: number;
};

const BORDER_AND_PADDING = 4;
const DEFAULT_MAX_WIDTH = 112;

export function createWidgetBlockRenderer(tui: TuiLib, renderer: CliRenderer, opts: RendererOptions = {}) {
  const { BoxRenderable, TextRenderable } = tui;
  const theme = () => opts.theme?.() ?? DARK_FALLBACK;
  const maxWidth = opts.maxWidth ?? DEFAULT_MAX_WIDTH;
  const guessCardWidth = () => {
    const w = (renderer as { width?: number } | undefined)?.width ?? 100;
    return Math.max(32, Math.min(maxWidth, Math.floor(w) - 10));
  };

  const errorCard = (message: string): Renderable => {
    const p = theme();
    const built = buildError(message, p);
    const card = new BoxRenderable(renderer, {
      flexDirection: "column",
      border: true,
      borderStyle: "rounded",
      borderColor: built.borderColor,
      title: built.title,
      titleColor: built.titleColor,
      titleAlignment: "left",
      paddingX: 1,
      backgroundColor: p.panel,
    });
    card.add(
      new TextRenderable(renderer, {
        content: toStyledText(tui, built.lines),
        height: Math.max(1, built.lines.length),
        width: "100%",
        wrapMode: "none",
      }),
    );
    return card;
  };

  return (token: { text?: string; lang?: string; raw?: string }): Renderable | undefined => {
    const lang = token?.lang ?? "ui";
    const text = token?.text ?? "";
    let spec: any;
    let first: Built;
    let cardWidth = guessCardWidth();
    let inner = cardWidth - BORDER_AND_PADDING;
    try {
      const parsed = parseJsonLoose(text);
      spec = normalizeSpec(parsed);
      first = buildWidget(spec, inner, theme());
    } catch (error) {
      if (!isClosed(token)) {
        return new TextRenderable(renderer, {
          content: `◇ ${lang} · собираю виджет…`,
          fg: theme().muted,
          marginBottom: 1,
        });
      }
      return errorCard(error instanceof Error ? error.message : String(error));
    }

    const p = theme();
    const body = new TextRenderable(renderer, {
      content: toStyledText(tui, first.lines),
      height: Math.max(1, first.lines.length),
      width: "100%",
      wrapMode: "none",
    });
    const card = new BoxRenderable(renderer, {
      flexDirection: "column",
      border: true,
      borderStyle: "rounded",
      borderColor: first.borderColor,
      title: first.title,
      titleColor: first.titleColor,
      titleAlignment: "left",
      paddingX: 1,
      backgroundColor: p.panel,
      width: cardWidth,
    });
    card.add(body);
    const frame = new BoxRenderable(renderer, {
      flexDirection: "column",
      width: "100%",
      marginBottom: 1,
    });
    frame.add(card);

    let pending = false;
    frame.onSizeChange = function (this: BoxRenderable) {
      const avail = Math.max(32, Math.min(maxWidth, Math.floor(this.width) - 1));
      if (avail === cardWidth || pending) return;
      pending = true;
      const rebuild = () => {
        pending = false;
        if (frame.isDestroyed) return;
        try {
          cardWidth = avail;
          inner = cardWidth - BORDER_AND_PADDING;
          const next = buildWidget(spec, inner, theme());
          body.content = toStyledText(tui, next.lines);
          body.height = Math.max(1, next.lines.length);
          card.width = cardWidth;
          card.borderColor = next.borderColor;
          card.title = next.title;
          card.titleColor = next.titleColor;
          frame.requestRender();
        } catch {
          // keep the previous paint
        }
      };
      if (typeof process !== "undefined" && typeof process.nextTick === "function") {
        process.nextTick(rebuild);
      } else {
        setTimeout(rebuild, 0);
      }
    };

    return frame;
  };
}
