// LOCKED (engine zone). Decides which images open in the viewer (engine/components/zoom-image.tsx).
// - Images inside a link keep the link: they are marked data-no-zoom.
// - <img> typed as JSX is normally left alone by MDX. Dropping its "explicit" flag sends it through the
//   component map, so it behaves like a Markdown image.
interface Node {
  type: string;
  tagName?: string;
  name?: string | null;
  properties?: Record<string, unknown>;
  attributes?: unknown[];
  data?: Record<string, unknown>;
  children?: Node[];
}

export default function rehypeZoomableImages({ zoom = true }: { zoom?: boolean } = {}) {
  return (tree: Node) => {
    const walk = (node: Node, blocked: boolean) => {
      const name = node.type === "element" ? node.tagName : node.type.startsWith("mdxJsx") ? node.name : undefined;
      if (name === "img" && blocked && node.properties) node.properties["data-no-zoom"] = "";
      if (name === "img" && !blocked && node.data) delete node.data._mdxExplicitJsx;
      node.children?.forEach((child) => walk(child, blocked || name === "a" || name === "button"));
    };
    walk(tree, !zoom);
  };
}
