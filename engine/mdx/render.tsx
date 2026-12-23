// LOCKED (engine zone). Compiles an MDX string on the server with math + the widget registry.
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import { registry } from "@/components/interactive/registry";
import { cn } from "@/engine/lib/utils";
import { baseComponents } from "./base-components";
import rehypeZoomableImages from "./rehype-zoomable-images";
import remarkFenceToCodeProp from "./remark-fence-to-code-prop";

// Engine components are spread last so a widget can never shadow a core element.
const components = { ...registry, ...baseComponents };

export async function Mdx({
  source,
  file,
  tight = false,
  zoom = true,
  className,
}: {
  source: string | undefined;
  /** Shown in the error message if compilation fails. */
  file: string;
  /** Strip outer paragraph margins (hints, steps, answers). */
  tight?: boolean;
  /** Images open in the viewer. Turn off where the text sits inside a button (quiz choices). */
  zoom?: boolean;
  className?: string;
}) {
  if (!source || !source.trim()) return null;
  try {
    const { content } = await compileMDX({
      source,
      components,
      options: {
        blockJS: false, // content is authored locally and trusted; widgets need JSX expression props
        blockDangerousJS: true,
        mdxOptions: {
          remarkPlugins: [remarkGfm, remarkMath, remarkFenceToCodeProp],
          rehypePlugins: [rehypeSlug, [rehypeZoomableImages, { zoom }], [rehypeKatex, { throwOnError: false, strict: "ignore" }]],
        },
      },
    });
    return <div className={cn("doc", tight && "doc-tight", className)}>{content}</div>;
  } catch (err) {
    throw new Error(`\n\n[content] MDX error in ${file}:\n  ${(err as Error).message}\n`);
  }
}
