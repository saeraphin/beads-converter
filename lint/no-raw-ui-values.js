/**
 * Oxlint plugin: rejects raw colors and sizes in interface code.
 * Use Mantine tokens, or name the value in src/theme/tokens.ts.
 */
const RAW_COLOR =
  /#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b|\b(?:rgb|hsl|hwb|lab|lch|oklab|oklch)a?\(/i;
const RAW_SIZE = /(?:^|[\s(,:])-?(?:\d*\.)?\d*[1-9]\d*(?:\.\d+)?(?:px|rem|em|vh|vw|pt)\b/;

export function rawValueIn(text) {
  if (RAW_COLOR.test(text)) return "color";
  if (RAW_SIZE.test(text)) return "size";
  return null;
}

/** Value of a number such as `8` or `-8`, otherwise null. */
function numericValue(expression) {
  const literal = expression.type === "UnaryExpression" ? expression.argument : expression;
  return literal.type === "Literal" && typeof literal.value === "number" ? literal.value : null;
}

const rule = {
  meta: {
    type: "problem",
    messages: {
      raw: "Raw {{kind}}. Use a Mantine token or a named value from src/theme/tokens.ts.",
      jsxNumber: "Unnamed number in a prop. Use a Mantine token or a named constant.",
    },
  },
  create(context) {
    const checkText = (node, text) => {
      const kind = rawValueIn(text);
      if (kind) context.report({ node, messageId: "raw", data: { kind } });
    };
    /** Checks `prop={8}`, and nested objects such as `prop={{ height: { base: 8 } }}`. */
    const checkProp = (expression) => {
      if (expression.type === "ObjectExpression") {
        for (const property of expression.properties) {
          if (property.type === "Property") checkProp(property.value);
        }
      } else if (numericValue(expression)) {
        context.report({ node: expression, messageId: "jsxNumber" });
      }
    };
    return {
      Literal(node) {
        if (typeof node.value === "string") checkText(node, node.value);
      },
      TemplateElement(node) {
        checkText(node, node.value.raw);
      },
      // The built-in no-magic-numbers rule skips props and object properties
      JSXAttribute(node) {
        // Heading levels are structure, not style
        if (node.name.name === "order") return;
        if (node.value?.type === "JSXExpressionContainer") checkProp(node.value.expression);
      },
    };
  },
};

export default { meta: { name: "beads" }, rules: { "no-raw-ui-values": rule } };
