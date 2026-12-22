// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- a Node build helper, not app code
// @ts-nocheck: a Node build helper; the UI's tsconfig has no Node types.
// Arabic reads right to left (ADR 0166). Styles are written with left and right as usual; this
// step turns them into start and end, so one stylesheet fits both directions and ported styles
// need no edits. In a left-to-right language the result is the same as before.
//   - `left: 50%` stays: it is half of a centring pair with `translate(-50%)`.
//   - A sideways `translateX()` other than that -50% is multiplied by `--flip` (app.css: -1),
//     and so is an inset shadow used as a side stripe.
//   - To keep a rule physical, write `/* physical */` just before the declaration.
import postcss from 'postcss';

const NAMES = {
  left: 'inset-inline-start',
  right: 'inset-inline-end',
  'margin-left': 'margin-inline-start',
  'margin-right': 'margin-inline-end',
  'padding-left': 'padding-inline-start',
  'padding-right': 'padding-inline-end',
  'border-left': 'border-inline-start',
  'border-right': 'border-inline-end',
  'border-left-color': 'border-inline-start-color',
  'border-right-color': 'border-inline-end-color',
  'border-left-width': 'border-inline-start-width',
  'border-right-width': 'border-inline-end-width',
  'border-left-style': 'border-inline-start-style',
  'border-right-style': 'border-inline-end-style',
  'border-top-left-radius': 'border-start-start-radius',
  'border-top-right-radius': 'border-start-end-radius',
  'border-bottom-left-radius': 'border-end-start-radius',
  'border-bottom-right-radius': 'border-end-end-radius',
  'scroll-margin-left': 'scroll-margin-inline-start',
  'scroll-padding-left': 'scroll-padding-inline-start',
};
const SIDES = {
  padding: ['padding-top', 'padding-inline-end', 'padding-bottom', 'padding-inline-start'],
  margin: ['margin-top', 'margin-inline-end', 'margin-bottom', 'margin-inline-start'],
  inset: ['top', 'inset-inline-end', 'bottom', 'inset-inline-start'],
};
const CORNERS = [
  'border-start-start-radius',
  'border-start-end-radius',
  'border-end-end-radius',
  'border-end-start-radius',
];

/** "1px 2px 3px 4px" as four declarations, when its two sides differ. */
function fourSides(decl) {
  const parts = postcss.list.space(decl.value);
  const sides = SIDES[decl.prop];
  if (!sides || parts.length !== 4 || parts[1] === parts[3]) return;
  decl.replaceWith(sides.map((prop, i) => decl.clone({ prop, value: parts[i] })));
}

function fourCorners(decl) {
  if (decl.prop !== 'border-radius' || decl.value.includes('/')) return;
  const [a, b = a, c = a, d = b] = postcss.list.space(decl.value);
  if (a === b && c === d) return;
  decl.replaceWith(CORNERS.map((prop, i) => decl.clone({ prop, value: [a, b, c, d][i] })));
}

/** @type {import('postcss').Plugin} */
export const rightToLeft = {
  postcssPlugin: 'sp-right-to-left',
  Declaration(decl) {
    const file = decl.source?.input?.file ?? '';
    if (file.includes('node_modules')) return;
    const before = decl.prev();
    if (before?.type === 'comment' && before.text === 'physical') return;
    if (decl.prop === 'text-align' && /^(left|right)$/.test(decl.value)) {
      decl.value = decl.value === 'left' ? 'start' : 'end';
    } else if (decl.prop === 'transform' || decl.prop === '--slide') {
      const flipped = decl.value.replace(/translateX\((-?[\d.]+(?:%|px|rem))\)/g, (all, by) =>
        by === '-50%' ? all : `translateX(calc(${by} * var(--flip, 1)))`,
      );
      if (flipped !== decl.value) decl.value = flipped;
    } else if (decl.prop === 'box-shadow') {
      // A stripe or divider drawn along one side.
      decl.value = decl.value.replace(
        /inset (-?[1-9]\d*px) 0 0 /g,
        (_, by) => `inset calc(${by} * var(--flip, 1)) 0 0 `,
      );
    } else if (NAMES[decl.prop]) {
      const centred = /^(left|right)$/.test(decl.prop) && decl.value === '50%';
      if (!centred) decl.prop = NAMES[decl.prop];
    } else {
      fourSides(decl);
      fourCorners(decl);
    }
  },
};
