const CHARACTER_REPLACEMENTS: Readonly<Record<string, string>> = {
  "\u2212": "-", // mathematical minus
  "\u2013": "-", // en dash commonly pasted as minus
  "\u2014": "-", // em dash commonly pasted as minus
  "\u00d7": "*",
  "\u00f7": "/",
  "\u22c5": "*",
  "\u00b7": "*",
  "\u03c0": "pi",
  "\u00b2": "^2",
  "\u00b3": "^3",
  "\uff0b": "+",
  "\uff0d": "-",
  "\uff0f": "/",
  "\uff08": "(",
  "\uff09": ")",
};

/** Normalize visually equivalent numeric syntax without evaluating it. */
export function normalizeMathInput(input: string): string {
  let normalized = Array.from(
    input,
    (character) => CHARACTER_REPLACEMENTS[character] ?? character,
  )
    .join("")
    .normalize("NFKC");
  normalized = normalized
    .replace(/\u00a0/g, " ")
    .replace(/\u221a\s*\(/g, "sqrt(")
    .replace(/\u221a/g, "sqrt");
  return normalized.trim();
}
