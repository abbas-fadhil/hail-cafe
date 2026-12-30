// Limit the homepage stylesheet to pages whose body has the class "hail".
// Usage: node scope.mjs in.css out.css
import { readFileSync, writeFileSync } from 'node:fs';
import postcss from 'postcss';

const [, , input, output] = process.argv;
const root = postcss.parse(readFileSync(input, 'utf8'));

function scope(selector) {
  if (/^(:root|html)\b/.test(selector) || /^\[dir="?ltr"?\]$/.test(selector)) return selector;
  if (/\.hail\b/.test(selector)) return selector;
  if (selector === 'body') return 'body.hail';
  // State on <html> has to stay in front: [dir="ltr"] .hero -> [dir="ltr"] .hail .hero
  const state = selector.match(/^(\[dir(?:="?ltr"?)?\]|\.motion)\s+(.*)$/s);
  return state ? `${state[1]} .hail ${state[2]}` : `.hail ${selector}`;
}

root.walkRules((rule) => {
  const inKeyframes = rule.parent.type === 'atrule' && /keyframes/.test(rule.parent.name);
  if (!inKeyframes) rule.selectors = rule.selectors.map(scope);
});
writeFileSync(output, root.toString());
