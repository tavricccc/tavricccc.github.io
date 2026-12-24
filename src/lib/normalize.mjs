// Source-level fixes that must happen before the Markdown parser sees the text.

const CODE = /(^[ \t]*(?:>[ \t]*)*(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^[ \t]*(?:>[ \t]*)*\2[`~]*[ \t]*$|$(?![\s\S])))|((?<!`)(`+)(?!`)[^\n]*?(?<!`)\4(?!`))/gm;

/** Applies `fn` to the text between code blocks and code spans. */
export function mapOutsideCode(source, fn) {
  let out = '';
  let last = 0;
  for (const match of source.matchAll(CODE)) {
    out += fn(source.slice(last, match.index)) + match[0];
    last = match.index + match[0].length;
  }
  return out + fn(source.slice(last));
}

/**
 * Plinth reads `\(…\)` and, on lines of its own, `\[…\]` as math, and leaves a lone `$` (a price) as text.
 * remark-math does neither, so both are rewritten here.
 */
export function normalize(source) {
  return mapOutsideCode(source, (text) =>
    text
      .replace(/^[ \t]*\\\[([\s\S]+?)\\\][ \t]*$/gm, (_, tex) => `\n$$$$\n${tex.trim()}\n$$$$\n`)
      .replace(/\\\((.+?)\\\)/g, (_, tex) => `$${tex.trim()}$`)
      .replace(/\$\$[\s\S]*?\$\$|\\\$|\$(?![\s$])((?:\\.|[^$\\\n])*?)(?<!\s)\$(?!\d)|\$/g, (m) => (m === '$' ? '\\$' : m)),
  );
}
