const cleanPrompt = (c, k) =>
  formatPrompt(
    c.prompt
      .replace(/^.*?Answer: <.*?>'\.\s*\n\s*/, "")
      .replace(/ At the end, write the final answer.*$/, "")
      .trim(),
    k,
  );
const knowledge = "mmlu-pro";
let remixIndex = 0,
  caseIndex = 0;
function remixes() {
  const changes = models
    .filter((d) => d.variant !== "Original")
    .map((d) => [
      models.find(
        (m) =>
          m.variant === "Original" &&
          m.version === d.version &&
          m.size === d.size &&
          m.family === d.family,
      ),
      d,
    ])
    .filter(([a, b]) => a && a.score != null && b.score != null);
  if (!changes.length) return "<p>No matched builds yet.</p>";
  const [a, b] = changes[remixIndex];
  const diff = [knowledge, "math-500"].flatMap((k) => {
    const left = tests[k].get(a.key).rows,
      right = new Map(tests[k].get(b.key).rows.map((r) => [r.id, r]));
    return left
      .filter((r) => right.has(r.id))
      .map((r) => {
        const s = right.get(r.id);
        return { k, r, s, state: s.passed - r.passed };
      });
  });
  const wins = diff.filter((d) => d.state === 1).length,
    losses = diff.filter((d) => d.state === -1).length;
  const active = diff[caseIndex] || diff[0];
  return (
    heading(
      "What changed in the remix?",
      "Compare an original build with a community version of the same size.",
      `<select aria-label="Community build" data-remix>${changes.map(([, m], i) => option(i, m.label, remixIndex)).join("")}</select>`,
    ) +
    `<div class="experiment"><div class="lineage">${[a, b].map((m) => `<button data-id="${m.id}">${logo(m.family)}<span>${esc(m.name)} · ${esc(m.by)}<i>${esc(m.variant)} / ${esc(m.quant)}</i></span><b>${pct(m.score)}</b></button>`).join("<span>→</span>")}</div>
    <div class="delta"><b>+${wins} newly correct</b><b>−${losses} newly wrong</b><span>${diff.length - wins - losses} unchanged grades</span></div>
    <div class="tiles">${diff.map(({ state, k, r }, i) => `<button data-tile="${i}" aria-label="${esc(B.suites[k].title)} question ${i + 1}" aria-pressed="${active === diff[i]}" class="change${state}">${state === 1 ? "+" : state === -1 ? "−" : "·"}</button>`).join("")}</div>
    <p>Each square is one question. The counts give every question equal weight. The headline percentages give each test equal weight.</p>
    <div class="sampleNote">${esc(B.suites[active.k].title)} &nbsp; · &nbsp; ${esc(active.r.answer || "Missing")} → ${esc(active.s.answer || "Missing")} &nbsp; <a href="?test=${active.k}&amp;question=${encodeURIComponent(active.r.id)}">Read this question ↗</a></div>
    <p>Training changes and ${term("quantization","quant")} can both affect scores. This comparison cannot isolate their individual effects.</p></div>`
  );
}
