import katex from "katex";

interface MathTextProps {
  expression: string;
  block?: boolean;
  label?: string;
  className?: string;
}

export function MathText({
  expression,
  block = false,
  label,
  className = "",
}: MathTextProps) {
  let html: string;
  try {
    html = katex.renderToString(expression, {
      displayMode: block,
      throwOnError: false,
      strict: "warn",
      trust: false,
      output: "htmlAndMathml",
    });
  } catch {
    html = expression;
  }

  const Tag = block ? "div" : "span";
  return (
    <Tag
      role="math"
      className={`math-text ${block ? "math-text--block" : ""} ${className}`.trim()}
      aria-label={label ?? expression}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
