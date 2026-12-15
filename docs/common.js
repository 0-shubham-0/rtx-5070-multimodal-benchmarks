// Aggregate the published benchmark results by model and suite.
(function () {
  const B = window.BENCH;
  const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const modelInfo = Object.fromEntries(B.models.map(m => [m.model, m]));

  function shortName(ref) {
    let s = ref.replace(/^hf\.co\/[^/]+\//, "").replace(/-GGUF/i, "");
    s = s.replace(/^huihui_ai\//, "huihui ").replace(/-uncensored-heretic.*?:/i, " heretic:").replace(/-Uncensored-HauhauCS-Aggressive/i, " HauhauCS");
    s = s.replace(/NVIDIA-Nemotron-3\.5-Bolt-74B-A9B-Uncensored:AD-/, "Nemotron 3.5 Bolt 74B:");
    return s.length > 34 ? s.slice(0, 33) + "…" : s;
  }
  function family(ref) {
    const r = ref.toLowerCase();
    if (r.includes("gpt-oss")) return "gpt-oss";
    if (r.includes("nemotron")) return "Nemotron";
    if (r.includes("gemma")) return "Gemma";
    return "Qwen";
  }
  const FAMILY_COLORS = { Gemma: "#4f8cff", Qwen: "#a46bff", "gpt-oss": "#18b58f", Nemotron: "#f0a020" };
  const isTuned = ref => /abliterated|heretic|uncensored|hauhau/i.test(ref);

  function summary(suite) {
    const S = B.suites[suite], by = {};
    for (const [model, id, answer, passed, sec, tok, note] of S.results)
      (by[model] ||= []).push({ id, answer, passed, sec, tok, note });
    return Object.entries(by).map(([model, rows]) => {
      const hits = rows.reduce((a, r) => a + r.passed, 0), info = modelInfo[model] || {};
      const toks = rows.map(r => r.tok).filter(t => t != null);
      return {
        model, short: shortName(model), family: family(model), color: FAMILY_COLORS[family(model)], tuned: isTuned(model),
        rows, hits, n: rows.length, acc: hits / rows.length, med: median(rows.map(r => r.sec)),
        tok: toks.length ? median(toks) : null, cut: rows.filter(r => r.note).length,
        quant: info.quantization, params: info.parameters, file: +info.file_gb, vram: info.vram_taken_gb ? +info.vram_taken_gb : null,
        gpu: info.ollama_gpu_gb ? +info.ollama_gpu_gb : null, total: info.ollama_total_gb ? +info.ollama_total_gb : null,
        load: info.load_seconds ? +info.load_seconds : null, source: info.source,
      };
    }).sort((a, b) => b.acc - a.acc || a.med - b.med);
  }

  // One floating tooltip shared by all charts.
  const tip = document.createElement("div");
  tip.className = "tip"; tip.setAttribute("role", "tooltip"); document.addEventListener("DOMContentLoaded", () => document.body.append(tip));
  function showTip(html, ev) {
    tip.innerHTML = html; tip.style.opacity = 1;
    const x = Math.min(ev.clientX + 14, innerWidth - tip.offsetWidth - 8), y = Math.min(ev.clientY + 14, innerHeight - tip.offsetHeight - 8);
    tip.style.transform = `translate(${x}px, ${y}px)`;
  }
  const hideTip = () => (tip.style.opacity = 0);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const svg = (tag, attrs = {}) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

  window.Bench = { B, summary, shortName, family, FAMILY_COLORS, showTip, hideTip, esc, svg, median, suites: Object.keys(B.suites) };
})();
