// LOCKED (engine zone). Renders learner-written card text: $math$, $$display math$$, `code` and **bold**.
// Cards from /content are compiled as MDX on the server; this is the light client-side version for typed cards.
import katex from "katex";

const TOKEN = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|`[^`\n]+`|\*\*[^*\n]+\*\*)/g;

function tex(src: string, display: boolean) {
  return katex.renderToString(src, { displayMode: display, throwOnError: false, strict: "ignore", output: "htmlAndMathml" });
}

function Line({ text }: { text: string }) {
  const parts = text.split(TOKEN);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("$$") && p.endsWith("$$") && p.length > 4) return <span key={i} className="block overflow-x-auto" dangerouslySetInnerHTML={{ __html: tex(p.slice(2, -2), true) }} />;
        if (p.startsWith("$") && p.endsWith("$") && p.length > 2) return <span key={i} dangerouslySetInnerHTML={{ __html: tex(p.slice(1, -1), false) }} />;
        if (p.startsWith("`") && p.endsWith("`") && p.length > 2) return <code key={i}>{p.slice(1, -1)}</code>;
        if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={i}>{p.slice(2, -2)}</strong>;
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

export function RichText({ text, className }: { text: string; className?: string }) {
  const paragraphs = text.trim().split(/\n{2,}/);
  return (
    <div className={`doc doc-tight ${className ?? ""}`}>
      {paragraphs.map((para, i) => (
        <p key={i}>
          {para.split("\n").map((line, j) => (
            <span key={j}>
              {j > 0 ? <br /> : null}
              <Line text={line} />
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}
