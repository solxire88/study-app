// LOCKED (engine zone). Lets authors write
//
//   <CodePlayground title="...">
//   ```js
//   ...code...
//   ```
//   </CodePlayground>
//
// MDX strips leading whitespace inside `code={`...`}` template literals, which breaks indentation.
// This plugin moves a fenced block that is the *only* child of a JSX element into a `code` string prop
// (unless the element already has one). Works for any widget that takes `code: string`.

interface Node {
  type: string;
  value?: string;
  name?: string | null;
  attributes?: { type: string; name?: string }[];
  children?: Node[];
}

function walk(node: Node) {
  if (node.type === "mdxJsxFlowElement" && node.children?.length === 1 && node.children[0].type === "code") {
    const hasCode = node.attributes?.some((a) => a.type === "mdxJsxAttribute" && a.name === "code");
    if (!hasCode) {
      (node.attributes ??= []).push({ type: "mdxJsxAttribute", name: "code", value: node.children[0].value ?? "" } as never);
      node.children = [];
    }
  }
  node.children?.forEach(walk);
}

export default function remarkFenceToCodeProp() {
  return (tree: Node) => walk(tree);
}
