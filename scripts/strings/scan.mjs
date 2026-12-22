/** Reads every .svelte and .ts file under ui/src and returns the text in it (ADR 0164). */
import fs from 'node:fs';
import path from 'node:path';
import { parse as parseTs } from '@typescript-eslint/parser';
import { parse as parseSvelte } from 'svelte/compiler';
import {
  AUTOMATIC,
  DATA,
  LABEL_NAMES,
  SENT,
  SENT_CALLS,
  SHOWN_ATTRIBUTES,
  STAND_INS,
  TECHNICAL_CALLS,
  TECHNICAL_NAMES,
  UNCHANGED,
  WORDLESS,
  isAddress,
  hasWords,
  readsAsText,
} from './rules.mjs';

const SKIP_KEYS = new Set(
  'parent loc range name_loc leadingComments trailingComments comments tokens metadata typeAnnotation typeArguments typeParameters returnType'.split(
    ' ',
  ),
);
const COMPARE = new Set(['===', '!==', '==', '!=', 'in', 'instanceof', '<', '>']);

const start = (n) => n.start ?? n.range?.[0] ?? 0;
const end = (n) => n.end ?? n.range?.[1] ?? 0;
const nameOf = (n) => n?.name ?? n?.value ?? n?.property?.name ?? n?.property?.value ?? '';

/** Every fixed text an expression can turn into; `open` is true when it can also be anything else. */
function choices(node) {
  if (!node) return { texts: [], open: true };
  const join = (...all) => {
    const parts = all.map(choices);
    return {
      texts: parts.flatMap((p) => p.texts),
      open: parts.some((p) => p.open),
    };
  };
  if (node.type === 'Literal' && typeof node.value === 'string')
    return { texts: [node], open: false };
  if (node.type === 'TemplateLiteral' && !node.expressions.length)
    return { texts: [node], open: false };
  if (node.type === 'ConditionalExpression') return join(node.consequent, node.alternate);
  if (node.type === 'LogicalExpression') return join(node.left, node.right);
  if (node.type === 'BinaryExpression' && node.operator === '+') {
    const [l, r] = [choices(node.left), choices(node.right)];
    if (!l.open && !r.open && l.texts.length === 1 && r.texts.length === 1)
      return {
        texts: [{ ...node, value: textOf(l.texts[0]) + textOf(r.texts[0]) }],
        open: false,
      };
  }
  if (node.type?.startsWith('TS') && node.expression) return choices(node.expression);
  return { texts: [], open: true };
}

const textOf = (n) => (n.type === 'TemplateLiteral' ? n.quasis[0].value.cooked : n.value);

/** The name a value is stored or passed under: a prop, a property, a variable or a parameter. */
function holder(trail) {
  for (let i = trail.length - 1; i >= 0; i--) {
    const { node, key } = trail[i];
    if (node.type === 'Property' && key === 'value') return nameOf(node.key);
    if (node.type === 'PropertyDefinition') return nameOf(node.key);
    if (node.type === 'Attribute') return node.name;
    if (node.type === 'VariableDeclarator') return nameOf(node.id);
    if (node.type === 'AssignmentPattern' || node.type === 'AssignmentExpression')
      return nameOf(node.left);
    if (/Function|Call|New|Block|Program/.test(node.type)) return '';
  }
  return '';
}

/** True where a string is never shown: imports, comparisons, keys, attributes such as class. */
function technical(trail) {
  let passed = false;
  for (let i = trail.length - 1; i >= 0; i--) {
    const { node, key } = trail[i];
    if (/^(Import|ExportAll|ExportNamed)/.test(node.type) && key === 'source') return true;
    if (node.type === 'ImportExpression' || node.type === 'StyleDirective') return true;
    if (node.type.startsWith('TS') && !/^TS(As|Satisfies|NonNull)/.test(node.type)) return true;
    if (node.type === 'BinaryExpression' && COMPARE.has(node.operator)) return true;
    if (node.type === 'SwitchCase' && key === 'test') return true;
    if (node.type === 'Property' && key === 'key') return true;
    if (node.type === 'MemberExpression' && key === 'property') return true;
    if (
      /^(ConditionalExpression|IfStatement|IfBlock)$/.test(node.type) &&
      key === 'test' &&
      !passed
    )
      return true;
    if (node.type === 'CallExpression' && key === 'arguments') {
      if (TECHNICAL_CALLS.has(nameOf(node.callee))) return true;
      passed = true;
    }
    if (node.type === 'Attribute') return hiddenAttribute(node, trail[i - 1]?.node);
    if (/Function/.test(node.type)) break;
  }
  return false;
}

/** A lower-case word that lands straight on the page (`{n === 1 ? 'follower' : 'followers'}`) or
 * stands in for a missing name (`names[id] ?? 'unknown'`). */
function printed(value, trail) {
  if (trail.at(-1)?.key === 'right' && STAND_INS.has(value)) return true;
  const steps = trail.map((s) => s.node.type);
  const tag = steps.lastIndexOf('ExpressionTag');
  if (tag < 0 || steps.includes('Attribute')) return false;
  return steps.slice(tag + 1).every((s) => /^(Conditional|Logical)/.test(s));
}

function hiddenAttribute(attribute, element) {
  if (element?.type === 'Component')
    return attribute.name !== 'value' && TECHNICAL_NAMES.has(attribute.name);
  return !SHOWN_ATTRIBUTES.has(attribute.name);
}

class FileScan {
  constructor(file, source) {
    this.file = file;
    this.source = source;
    /** @type {{text: string, plural?: string}[]} */
    this.keys = [];
    this.loose = [];
    this.dynamic = [];
    /** Words for another person's device. */
    this.sent = [];
    /** Lines under an `i18n-ignore` (not for people) or `i18n-sent` (for someone else) comment. */
    this.ignored = new Set();
    this.sentLines = new Set();
    source.split('\n').forEach((line, i) => {
      if (line.includes('i18n-ignore')) this.ignored.add(i + 1).add(i + 2);
      if (line.includes('i18n-sent')) [1, 2, 3].forEach((n) => this.sentLines.add(i + n));
    });
  }

  line(node) {
    return this.source.slice(0, start(node)).split('\n').length;
  }

  translated(node, trail) {
    const name = node.callee.name;
    const texts = node.arguments.slice(name === 'plural' ? 1 : 0, name === 'plural' ? 3 : 1);
    if (name === 'plural') {
      const [one, other] = texts.map((a) => choices(a).texts.map(textOf));
      other.forEach((text, i) => this.keys.push({ text, one: one[i] ?? one[0] ?? '' }));
      if (texts.some((a) => choices(a).open)) this.dynamic.push(this.at(node, 'plural'));
    } else {
      const { texts: fixed, open } = choices(texts[0]);
      const said = fixed.map(textOf).filter((text) => text.trim());
      said.forEach((text) => this.keys.push({ text, deferred: name === 'msg' }));
      if (open) this.dynamic.push(this.at(node, name));
    }
    node.arguments.forEach((a, i) => {
      const isText = name === 'plural' ? i === 1 || i === 2 : i === 0;
      if (isText && !choices(a).open) return;
      this.walk(a, [...trail, { node, key: isText ? 'text' : 'arguments' }]);
    });
  }

  at(node, kind) {
    const text = this.source.slice(start(node), end(node)).replace(/\s+/g, ' ');
    return {
      line: this.line(node),
      start: start(node),
      end: end(node),
      kind,
      text,
    };
  }

  /** A template literal as a translatable text: `${me} replied` → "{me} replied". */
  slotted(node) {
    return node.quasis
      .map((q, i) => {
        const e = node.expressions[i];
        return q.value.cooked + (e ? `{${nameOf(e) || 'value'}}` : '');
      })
      .join('');
  }

  string(node, value, trail, inTemplate) {
    if (!hasWords(value) || UNCHANGED.has(value.trim()) || isAddress(value)) return;
    if (technical(trail) || DATA[this.file]?.includes(value)) return;
    if (trail.some((s) => s.key === 'text' && s.node.type === 'CallExpression')) {
      this.keys.push({ text: value });
      return;
    }
    const name = holder(trail);
    const prop = name === 'value' && trail.some((s) => s.node.type === 'Attribute');
    if (TECHNICAL_NAMES.has(name) && !prop && !/^\p{Lu}.* /u.test(value)) return;
    if (!readsAsText(value, inTemplate) && !LABEL_NAMES.has(name) && !printed(value, trail)) return;
    if (AUTOMATIC.some((a) => this.file.startsWith(a)) && !inTemplate) {
      this.keys.push({ text: value, deferred: true });
      return;
    }
    if (this.ignored.has(this.line(node))) return;
    if (
      this.sentLines.has(this.line(node)) ||
      SENT.includes(this.file) ||
      trail.some((s) => SENT_CALLS.has(nameOf(s.node.callee)))
    ) {
      this.sent.push(inTemplate ? this.slotted(node) : value);
      return;
    }
    this.loose.push({
      ...this.at(node, inTemplate ? 'template' : 'string'),
      value,
      where: trail
        .slice(-3)
        .map((s) => `${s.node.type}.${s.key}${s.node.callee ? `(${nameOf(s.node.callee)})` : ''}`)
        .join(' > '),
    });
  }

  walk(node, trail) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'StyleSheet' || node.type === 'Comment') return;
    if (node.type === 'CallExpression' && /^(t|plural|msg)$/.test(node.callee.name ?? '')) {
      this.translated(node, trail);
      return;
    }
    if (node.type === 'Text') return this.markup(node, trail);
    if (node.type === 'Literal') {
      if (typeof node.value === 'string') this.string(node, node.value, trail, false);
      return;
    }
    if (node.type === 'TemplateLiteral') {
      const whole = node.quasis.map((q) => q.value.cooked).join('…');
      this.string(node, whole, trail, node.expressions.length > 0);
    }
    for (const key of Object.keys(node)) {
      if (SKIP_KEYS.has(key) || key === 'quasis') continue;
      const child = node[key];
      const next = [...trail, { node, key }];
      if (Array.isArray(child)) child.forEach((c) => this.walk(c, next));
      else if (child && typeof child === 'object') this.walk(child, next);
    }
  }

  markup(node, trail) {
    const parent = trail.findLast((s) => s.node.type === 'Attribute');
    if (parent) return this.string(node, node.data, trail, false);
    if (!/\p{L}{2,}/u.test(node.data) || this.ignored.has(this.line(node))) return;
    if (trail.some((s) => s.node.name === 'style' || s.node.name === 'script')) return;
    this.loose.push({
      ...this.at(node, 'markup'),
      value: node.data.trim(),
      where: 'markup',
    });
  }
}

export function scanSource(file, source) {
  const scan = new FileScan(file, source);
  if (file.endsWith('.svelte')) {
    const ast = parseSvelte(source, { modern: true });
    [ast.module?.content, ast.instance?.content, ast.fragment].forEach((n) => scan.walk(n, []));
  } else {
    scan.walk(parseTs(source, { range: true, sourceType: 'module' }), []);
  }
  return scan;
}

/** Every scanned file, in order. The catalogues themselves are not screens. */
export function scanAll(root) {
  const base = path.join(root, 'ui', 'src');
  return fs
    .readdirSync(base, { recursive: true })
    .map((f) => f.split(path.sep).join('/'))
    .filter(
      (f) =>
        /\.(svelte|ts)$/.test(f) &&
        !WORDLESS.includes(f) &&
        !f.startsWith('lib/i18n/') &&
        !f.endsWith('.d.ts'),
    )
    .sort()
    .map((f) => scanSource(f, fs.readFileSync(path.join(base, f), 'utf8')));
}
