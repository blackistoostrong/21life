import { Parser } from 'htmlparser2';

/** @param {string} text */
function bracketFromText(text) {
  for (const pattern of [
    /Est(?:imated)?\s+Bracket:\s*[^()]{0,80}\((\d{1,2})\)/i,
    /\b(?:Upgraded|Core|Exhibition|Optimized)\s*\((\d+)\)/i,
    /\bBracket:\s*[^()]{0,80}\((\d{1,2})\)/i,
  ]) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

/** Extract a numeric bracket only; this function never produces display HTML.
 * @param {string} html
 */
export function extractEstimatedBracketFromHtml(html) {
  /** @type {string[]} */
  const parts = [];
  let hidden = false;
  const parser = new Parser({
    onopentag(name) { if (name === 'script' || name === 'style') hidden = true; if (!hidden) parts.push(' '); },
    ontext(text) { if (!hidden) parts.push(text); },
    onclosetag(name) { if (name === 'script' || name === 'style') hidden = false; parts.push(' '); },
  }, { decodeEntities: true });
  parser.end(html);
  return bracketFromText(parts.join('').replace(/\s+/g, ' '));
}
