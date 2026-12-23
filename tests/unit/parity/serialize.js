// Turns the rendered DOM into reviewable text: one tag, attribute or text node per line (ADR 0015 point 3).
// Normalised: the instance uid in gradient ids and the scope id hashes. Not recorded, because no user can
// observe them: the order of an element's attributes, Vue's comment anchors and its empty text anchors.
import VueEllipseProgress from "@/components/VueEllipseProgress.vue";
import Circle from "@/components/Circle/Circle.vue";
import CircleContainer from "@/components/Circle/CircleContainer.vue";
import CircleDot from "@/components/Circle/CircleDot.vue";
import CircleLoader from "@/components/Circle/CircleLoader.vue";
import HalfCircle from "@/components/Circle/HalfCircle.vue";
import HalfCircleLoader from "@/components/Circle/HalfCircleLoader.vue";
import Counter from "@/components/Counter.vue";
import FadeInTransition from "@/components/FadeInTransition.vue";
import Gradient from "@/components/Gradient.vue";

const components = {
  "vue-ellipse-progress": VueEllipseProgress,
  circle: Circle,
  "circle-container": CircleContainer,
  "circle-dot": CircleDot,
  "circle-loader": CircleLoader,
  "half-circle": HalfCircle,
  "half-circle-loader": HalfCircleLoader,
  counter: Counter,
  "fade-in-transition": FadeInTransition,
  gradient: Gradient,
};

// Components without a scoped style have no scope id
const scopeNames = new Map(
  Object.entries(components)
    .filter(([, component]) => component.__scopeId)
    .map(([name, component]) => [component.__scopeId, `data-v-${name}`]),
);

/** Returns a function that replaces uids by `{uidN}`, numbered in the order in which this instance sees them. */
export const createUidNormaliser = () => {
  const uids = new Map();
  const placeholder = (uid) => {
    const key = String(uid);
    if (!uids.has(key)) uids.set(key, `{uid${uids.size}}`);
    return uids.get(key);
  };
  const text = (value) =>
    value.replace(
      /(ep-(?:progress|progress-fill|empty|empty-fill|loader)-gradient-)(\d+)/g,
      (_, prefix, uid) => prefix + placeholder(uid),
    );
  return { placeholder, text };
};

const attributeName = (name) => {
  if (!name.startsWith("data-v-")) return name;
  const known = scopeNames.get(name);
  if (!known) throw new Error(`unknown scope id attribute ${name}`);
  return known;
};

const serializeNode = (node, uids, indent, parentNamespace) => {
  // comments are Vue's anchors for `v-if` and empty slots, they move with the templates
  if (node.nodeType === 8) return [];
  // empty text nodes are Vue's fragment anchors, they are not part of the HTML
  if (node.nodeType === 3) return node.data === "" ? [] : [`${indent}${JSON.stringify(uids.text(node.data))}`];

  // an element created in the wrong namespace looks right as markup but is not drawn, so record every switch
  const namespace = node.namespaceURI === parentNamespace ? "" : ` (${node.namespaceURI.split("/").pop()})`;
  const lines = [`${indent}<${node.localName}>${namespace}`];
  // sorted by the recorded name: the order follows the template and the history of patches, and for two scope
  // ids on one element their hashes
  const attributes = [...node.attributes]
    .map(({ name, value }) => ({ name: attributeName(name), value }))
    .sort((a, b) => (a.name < b.name ? -1 : 1));
  for (const { name, value } of attributes) {
    // one style declaration per line, so a diff shows the declaration that changed
    const shown = name === "style" ? value.split("; ").join(`;\n${indent}      `) : value;
    lines.push(`${indent}  @${name}="${uids.text(shown)}"`);
  }
  for (const child of node.childNodes) {
    lines.push(...serializeNode(child, uids, `${indent}    `, node.namespaceURI));
  }
  return lines;
};

export const serializeDom = (container, uids) =>
  [...container.childNodes].flatMap((node) => serializeNode(node, uids, "", container.namespaceURI)).join("\n");

// JSON would drop functions and `undefined` and turn NaN into `null`
const visible = (value, key, uids) => {
  if (key === "uid") return uids.placeholder(value);
  if (value === undefined) return "[undefined]";
  if (typeof value === "function") {
    return key === "calculateProgressOffset" ? `[function, of 100: ${value(100)}]` : "[function]";
  }
  if (typeof value === "number" && !Number.isFinite(value)) return `[${value}]`;
  if (Array.isArray(value)) return value.map((item) => visible(item, "", uids));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((k) => [k, visible(value[k], k, uids)]),
    );
  }
  return value;
};

/** The scope of the `circle-progress` slot with all keys, sorted. */
export const serializeScope = (attrs, uids) => uids.text(JSON.stringify(visible(attrs, "", uids), null, 2));
