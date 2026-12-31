const MAX_SVG_BYTES = 200_000;

const KILL_ELEMENTS =
  /<\s*(script|foreignObject|iframe|object|embed|link|style|set|animate|animateTransform|animateMotion)[\s\S]*?(?:<\s*\/\s*\1\s*>|\/\s*>)/gi;
const KILL_SELF_CLOSING =
  /<\s*(script|foreignObject|iframe|object|embed|link|style|set|animate|animateTransform|animateMotion)\b[^>]*\/\s*>/gi;

export function sanitizeSvg(markup: string): string | null {
  if (typeof markup !== "string") return null;
  if (markup.length > MAX_SVG_BYTES) return null;
  if (/<!DOCTYPE/i.test(markup) || /<!ENTITY/i.test(markup)) return null;
  if (/<\?xml-stylesheet/i.test(markup)) return null;

  let svg = markup;
  const rootMatch = svg.match(/<svg[\s>]/i);
  if (!rootMatch) return null;
  svg = svg.slice(svg.indexOf(rootMatch[0]));

  for (let pass = 0; pass < 3; pass++) {
    svg = svg.replace(KILL_ELEMENTS, "");
    svg = svg.replace(KILL_SELF_CLOSING, "");
  }

  svg = svg.replace(/<([a-zA-Z][a-zA-Z0-9:-]*)((?:\s+[^<>]*?)?)(\/?)>/g, (_m, tag: string, rawAttrs: string, selfClose: string) => {
    let attrs = rawAttrs ?? "";
    attrs = attrs.replace(/\s+on[a-zA-Z-]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
    attrs = attrs.replace(
      /\s+(href|xlink:href)\s*=\s*("([^"]*)"|'([^']*)')/gi,
      (full: string, _n: string, _q: string, dq: string | undefined, sq: string | undefined) => {
        const val = (dq ?? sq ?? "").trim();
        return val.startsWith("#") ? full : "";
      }
    );
    attrs = attrs.replace(/\s+style\s*=\s*("[^"]*"|'[^']*')/gi, (full: string, quoted: string) => {
      const val = quoted.slice(1, -1);
      if (/expression|javascript:|url\s*\(\s*['"]?\s*(?!#)/i.test(val)) return "";
      return full;
    });
    if (tag.toLowerCase() === "image") return "";
    return `<${tag}${attrs}${selfClose}>`;
  });

  if (/javascript:/i.test(svg)) return null;
  if (!/<\/svg\s*>/i.test(svg)) return null;
  svg = svg.slice(0, svg.search(/<\/svg\s*>/i) + "</svg>".length);
  return svg;
}

export function wrapDieCut(innerSvg: string, size = 512): string | null {
  const clean = sanitizeSvg(innerSvg);
  if (!clean) return null;
  const vb = clean.match(/viewBox\s*=\s*["']([\d.\-\s]+)["']/i);
  const viewBox = vb ? vb[1] : "0 0 24 24";
  const inner = clean
    .replace(/^<svg[^>]*>/i, "")
    .replace(/<\/svg>\s*$/i, "");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`,
    `<defs>`,
    `<filter id="diecut" x="-20%" y="-20%" width="140%" height="140%">`,
    `<feMorphology in="SourceAlpha" operator="dilate" radius="14" result="fat"/>`,
    `<feFlood flood-color="#fffdf8" result="cream"/>`,
    `<feComposite in="cream" in2="fat" operator="in" result="backing"/>`,
    `<feDropShadow in="backing" dx="0" dy="6" stdDeviation="6" flood-color="#000000" flood-opacity="0.25" result="shadow"/>`,
    `<feMerge><feMergeNode in="shadow"/><feMergeNode in="backing"/><feMergeNode in="SourceGraphic"/></feMerge>`,
    `</filter>`,
    `</defs>`,
    `<g filter="url(#diecut)">`,
    `<svg x="56" y="56" width="${size - 112}" height="${size - 112}" viewBox="${viewBox}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`,
    `</g>`,
    `</svg>`,
  ].join("");
}
