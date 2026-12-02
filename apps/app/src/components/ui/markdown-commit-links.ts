import type rehypeSanitize from "rehype-sanitize";
import { SKIP, visit } from "unist-util-visit";

const PROSE_SHA = /(?<![\p{L}\p{N}_/#])([0-9a-f]{7,40})(?![\p{L}\p{N}_/])/giu;
export const COMMIT_LINK_SHA = /^[0-9a-f]{7,40}$/iu;

type HtmlTree = Parameters<ReturnType<typeof rehypeSanitize>>[0];
type HtmlNode = HtmlTree["children"][number];
type HtmlElement = Extract<HtmlNode, { type: "element" }>;

function commitLink(sha: string): HtmlElement {
  return {
    type: "element",
    tagName: "bb-commit-link",
    properties: {},
    children: [{ type: "text", value: sha }],
  };
}

export function rehypeCommitLinks() {
  return (tree: HtmlTree) => {
    visit(tree, (node, index, parent) => {
      if (node.type === "element") {
        if (
          node.tagName === "a" ||
          node.tagName === "button" ||
          node.tagName === "pre"
        ) {
          return SKIP;
        }
        if (node.tagName === "code") {
          const [text] = node.children;
          if (
            node.children.length === 1 &&
            text?.type === "text" &&
            COMMIT_LINK_SHA.test(text.value)
          ) {
            node.children = [commitLink(text.value)];
          }
          return SKIP;
        }
      }
      if (node.type !== "text" || index === undefined || parent === undefined)
        return;
      const segments = node.value.split(PROSE_SHA);
      if (segments.length === 1) return;
      const replacements = segments.map((value, segment): HtmlNode =>
        segment % 2 === 1 && (/[a-f]/iu.test(value) || value.length === 40)
          ? commitLink(value)
          : { type: "text", value },
      );
      parent.children.splice(index, 1, ...replacements);
      return index + replacements.length;
    });
  };
}
