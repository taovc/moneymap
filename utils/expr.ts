/**
 * Safe arithmetic expression evaluator for money inputs.
 *
 * Supports: digits, decimal point, plus, minus, star, slash, parentheses,
 * and whitespace. Anything else (identifiers, function calls) returns null.
 *
 * The whitelist regex is the security boundary: a `Function` body that
 * only contains digits, dots, operators and parens cannot reference any
 * global or invoke any method.
 */

/**
 * Evaluate an arithmetic expression string. Returns null when the input
 * is not a well-formed numeric expression.
 *
 * Accepts French-style decimal commas as well: "1,5+2" is treated as "1.5+2".
 * Spaces are stripped.
 */
export function evalExpression(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Normalise: strip whitespace, treat commas as decimal points (FR locale).
  const cleaned = trimmed.replace(/\s+/g, "").replace(/,/g, ".");

  // Only digits, dot, operators, and parens. No letters, no `_`, no `**`.
  if (!/^[0-9+\-*/.()]+$/.test(cleaned)) return null;
  // No `**` (exponent — could overflow), no `--` `++` typos.
  if (/\*\*/.test(cleaned)) return null;

  // Plausibility: equal parens count.
  let depth = 0;
  for (const ch of cleaned) {
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    if (depth < 0) return null;
  }
  if (depth !== 0) return null;

  try {
    // eslint-disable-next-line no-new-func
    const result = new Function(`"use strict"; return (${cleaned})`)();
    if (typeof result !== "number") return null;
    if (!Number.isFinite(result)) return null;
    return result;
  } catch {
    return null;
  }
}

/**
 * True when the input contains arithmetic operators (i.e. not a plain number).
 * Used to decide whether to show the "= result" preview.
 */
export function isExpression(raw: string): boolean {
  const cleaned = raw.replace(/\s+/g, "");
  if (!cleaned) return false;
  // Detect operator that is not a leading minus sign.
  return /(?:[0-9.)]\s*[+\-*/]|\(|\))/.test(cleaned);
}
