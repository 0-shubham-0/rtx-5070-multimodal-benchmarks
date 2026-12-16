// Exercise the same renderer and archived data used by the static site.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import katex from "../docs/katex.js";

const context = vm.createContext({
  location: {search: ""}, URLSearchParams, katex,
  document: {createElement: () => ({setAttribute() {}}), addEventListener() {}},
});
context.window = context;
for (const name of ["data", "common", "guide", "profile", "replies"]) {
  const src = readFileSync(new URL("../docs/" + name + ".js", import.meta.url), "utf8");
  vm.runInContext(src, context, {filename: name + ".js"});
}
const {Bench, PROFILE_DATA: archive, formatReply, questionText} = context;
context.esc = Bench.esc;
let total = 0, missing = 0, formulas = 0, tables = 0, fragments = 0;
function check(key, id, reply) {
  total++;
  if (!reply) missing++;
  const html = formatReply(reply, key);
  const prose = html.replace(/<math\b[^>]*>[\s\S]*?<\/math>|<code\b[^>]*>[\s\S]*?<\/code>/g, "");
  assert.doesNotMatch(html, /katex-error|\0|<script\b|<iframe\b|<img\b/i, id);
  assert.doesNotMatch(prose, /\*\*|^#{1,6}\s|\\(?:frac|begin|binom|item|times)\b/m, id);
  formulas += (html.match(/<math\b/g) || []).length;
  tables += (html.match(/<table>/g) || []).length;
  fragments += (html.match(/class="formulaSource"/g) || []).length;
}
for (const [key, suite] of Object.entries(Bench.B.suites)) {
  for (const [model, id] of suite.results) {
    const text = archive.replies[key][model][id];
    assert.equal(typeof text, "string", id);
    check(key, id, text);
  }
}
for (const [key, suite] of Object.entries(archive.extra)) {
  for (const rows of Object.values(suite.runs)) {
    assert.equal(rows.length, Object.keys(suite.cases).length);
    for (const [id,,,,,text] of rows) check(key, id, text);
  }
}
for (const suite of [...Object.values(Bench.B.suites), ...Object.values(archive.extra)]) {
  for (const {prompt} of Object.values(suite.cases)) {
    assert.ok(questionText(prompt).length);
    assert.doesNotMatch(questionText(prompt), /Answer: <(letter|answer|integer)>/);
  }
}
assert.equal(formatReply("**r** and **s**"), "<strong>r</strong> and <strong>s</strong>");
assert.equal(formatReply("`2**3`"), "<code>2**3</code>");
assert.match(formatReply("<img src=x>"), /&lt;img src=x&gt;/);
assert.equal(formatReply("$75,000 - $52,000 = $23,000"), "$75,000 - $52,000 = $23,000");
assert.match(formatReply("$\\frac{\\$23,000}{500} = \\$46$"), /<mfrac>/);
assert.match(formatReply("$ 2 + 2 = 4 $"), /<math\b/);
assert.match(formatReply("| A | B |\n|---|---|\n| 1 | 2 |"), /<td>2<\/td>/);
console.log({total, missing, formulas, tables, fragments});
