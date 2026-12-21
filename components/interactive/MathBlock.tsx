// EXTENSION ZONE widget: a display formula block rendered with KaTeX (server-rendered, no JS shipped).
//
// Usage in MDX:
//   <MathBlock tex="y = \sigma(Wx + b)" label="Neuron output" />
// JSX attribute strings keep backslashes literally, so write TeX exactly as in LaTeX.
import katex from "katex";

export interface MathBlockProps {
  /** TeX source, display mode. */
  tex: string;
  /** Optional caption shown above the formula. */
  label?: string;
}

export function MathBlock({ tex, label }: MathBlockProps) {
  const html = katex.renderToString(tex, { displayMode: true, throwOnError: false, strict: "ignore", output: "htmlAndMathml" });
  return (
    <figure className="mx-0 my-4 break-inside-avoid rounded-[10px] border bg-subtle px-5 py-3 text-center font-serif">
      {label ? <figcaption className="font-sans text-xs font-semibold text-muted-foreground">{label}</figcaption> : null}
      <div className="overflow-x-auto text-[1.1rem] [&_.katex-display]:my-2" dangerouslySetInnerHTML={{ __html: html }} />
    </figure>
  );
}
