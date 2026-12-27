import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import postcss from 'postcss';

/**
 * Makes the Android build's stylesheet look the same on older phone WebViews as on new ones.
 * Without this, an older WebView silently drops what it does not know:
 *  - translucent theme colors (color-mix, Chrome 111+) fall back to the solid color,
 *    so soft gold tints turn into solid yellow surfaces;
 *  - dvh/svh lengths (Chrome 108+) are ignored, so heights differ;
 *  - translate/scale/rotate properties (Chrome 104+) are ignored, so elements shift.
 *  - cascade layers (@layer, Chrome 99+) are dropped whole, and Tailwind keeps every utility in
 *    one, so the app shows as unstyled text.
 * New WebViews render exactly as before.
 */
const MIX = /color-mix\(in oklab,\s*hsl\(var\((--[\w-]+)\)\)\s*([\d.]+)%,\s*transparent\)/g;
const MIX_SUPPORT = /color-mix\(in lab, red, red\)/;
const DVH_SUPPORT = '(height:1dvh)';
// Unprefixed text-emphasis shipped in the same Chrome release as @layer (99), which has no test of its own.
const NO_LAYERS = 'not (text-emphasis:dot)';
const VIEWPORT_UNIT = /(\d)(?:dvh|svh)\b/g;
const TRANSFORM_PROPS = new Set(['translate', 'scale', 'rotate']);
const FALLBACK_TRANSFORM = 'translate(var(--tw-translate-x,0),var(--tw-translate-y,0)) rotate(var(--compat-rotate,0deg)) scale(var(--compat-scale-x,1),var(--compat-scale-y,1))';
const REGISTER = ['--compat-rotate', '--compat-scale-x', '--compat-scale-y']
  .map(name => `@property ${name}{syntax:"*";inherits:false}`).join('');

export function androidCssCompat(css) {
  const root = postcss.parse(css);

  // 1. Translucent theme colors: hsl(h s l / a) is the same color and works everywhere.
  root.walkDecls(decl => { if (decl.value.includes('color-mix(')) decl.value = decl.value.replace(MIX, 'hsl(var($1) / $2%)'); });
  root.walkAtRules('supports', rule => {
    if (!MIX_SUPPORT.test(rule.params)) return;
    let stillNeeded = false;
    rule.walkDecls(decl => { if (decl.value.includes('color-mix(')) stillNeeded = true; });
    if (!stillNeeded) rule.replaceWith(rule.nodes);
  });

  // 2. dvh/svh: plain vh first, the exact unit after it for WebViews that know it.
  root.walkDecls(decl => {
    if (!/\d(?:dvh|svh)\b/.test(decl.value)) return;
    const rule = decl.parent;
    if (rule?.parent?.type === 'atrule' && rule.parent.params === DVH_SUPPORT) return;
    const previous = decl.prev();
    if (previous?.type === 'decl' && previous.prop === decl.prop) return;
    const legacy = decl.value.replace(VIEWPORT_UNIT, '$1vh');
    // A value with var() is never dropped at parse time: an old WebView accepts it, fails on the
    // unit later and resets the whole property (side padding became 0, buttons grew to full width).
    // Such values keep vh in the rule and get the exact unit only where it is understood.
    if (decl.value.includes('var(') && rule?.type === 'rule' && !/keyframes$/.test(rule.parent?.name ?? '')) {
      const guard = postcss.atRule({ name: 'supports', params: DVH_SUPPORT });
      const modern = postcss.rule({ selector: rule.selector });
      modern.append({ prop: decl.prop, value: decl.value, important: decl.important });
      guard.append(modern);
      rule.after(guard);
      decl.value = legacy;
      return;
    }
    decl.cloneBefore({ value: legacy });
  });

  // 3. translate/scale/rotate: the same result written as one transform, only where they are unknown.
  let usesTransforms = false;
  root.walkRules(rule => {
    if (rule.parent?.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
    const own = rule.nodes.filter(node => node.type === 'decl');
    if (!own.some(decl => TRANSFORM_PROPS.has(decl.prop))) return;
    const fallback = postcss.rule({ selector: rule.selector });
    for (const decl of own) {
      const scale = /^--tw-scale-([xy])$/.exec(decl.prop);
      const percent = /^(-?[\d.]+)%$/.exec(decl.value.trim());
      if (scale && percent) fallback.append({ prop: `--compat-scale-${scale[1]}`, value: String(Number(percent[1]) / 100) });
      if (decl.prop === 'rotate' && !decl.value.includes('var(')) fallback.append({ prop: '--compat-rotate', value: decl.value });
    }
    fallback.append({ prop: 'transform', value: FALLBACK_TRANSFORM });
    const guard = postcss.atRule({ name: 'supports', params: 'not (translate:0px)' });
    guard.append(fallback);
    rule.after(guard);
    usesTransforms = true;
  });

  // 4. Cascade layers: the same rules without the layer wrapper, in layer order, for WebViews that
  // drop @layer. They sit before the unlayered rules, which therefore still win as they do with layers.
  const blocks = root.nodes.filter(node => node.type === 'atrule' && node.name === 'layer' && node.nodes);
  if (blocks.length > 0) {
    const order = [];
    const note = name => { if (name && !order.includes(name)) order.push(name); };
    root.each(node => {
      if (node.type !== 'atrule' || node.name !== 'layer') return;
      for (const name of node.params.split(',')) note(name.trim());
    });
    const unwrap = container => {
      container.walkAtRules('layer', inner => { if (inner.nodes) inner.replaceWith(inner.nodes); else inner.remove(); });
      return container;
    };
    const guard = postcss.atRule({ name: 'supports', params: NO_LAYERS });
    for (const name of order) {
      for (const block of blocks) if (block.params.trim() === name) guard.append(unwrap(block.clone()).nodes);
    }
    blocks[0].before(guard);
  }

  return (usesTransforms ? REGISTER : '') + root.toString();
}

/** Applies the compatibility pass to every stylesheet of a built web folder. */
export async function applyAndroidCssCompat(clientDir) {
  const assets = join(clientDir, 'assets');
  let count = 0;
  for (const name of await readdir(assets).catch(() => [])) {
    if (!name.endsWith('.css')) continue;
    const path = join(assets, name);
    await writeFile(path, androidCssCompat(await readFile(path, 'utf8')));
    count += 1;
  }
  return count;
}
