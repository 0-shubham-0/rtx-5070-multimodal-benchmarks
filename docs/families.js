let includeReferences = false;
const gb = (n) => n.toFixed(2) + " GB";
function familyRow(d, maximum, groupMax) {
  const reference = !!d.reference;
  const tag = reference ? "a" : "button";
  const target = reference
    ? `href="${d.source}" target="_blank" rel="noopener"`
    : `data-id="${d.id}"`;
  return `<${tag} ${target} class="weightRow ${reference ? "reference" : ""}" style="--bar:${(100 * d.file) / maximum}%;--group-bar:${(100 * d.file) / groupMax}%">
  <span>${esc(d.by)} <i>${esc(d.variant)}</i></span><code>${esc(d.quant)}</code><strong>${gb(d.file)}</strong><b>${reference ? "Untested" : pct(d.score)}</b><span aria-hidden="true">↗</span></${tag}>`;
}
function sizeGroup(size, rows, maximum) {
  const catalog = weights[rows[0].name];
  const builds = [...rows];
  let controls = "";
  if (catalog) {
    const { baseline, source, quants } = catalog;
    const formats = Object.entries(quants);
    const sample = [
      "Q8_0",
      "Q4_K_M",
      "UD-Q4_K_M",
      "UD-Q4_K_XL",
      "Q3_K_M",
      "UD-Q3_K_XL",
      "Q2_K",
    ].filter((q) => quants[q]);
    const chosen = [
      sample[0],
      sample.find((q) => q.includes("Q4")),
      sample.find((q) => /Q[23]/.test(q)),
    ].filter(Boolean);
    const remaining = formats.filter(([q]) => !chosen.includes(q)).length;
    if (baseline) formats.push(["BF16", baseline]);
    for (const [quant, bytes] of formats) {
      builds.push({
        reference: true,
        extra: quant !== "BF16" && !chosen.includes(quant),
        by: "Unsloth",
        variant:
          quant === "BF16"
            ? "Full weights"
            : baseline
              ? Math.round(100 * (1 - bytes / baseline)) + "% smaller"
              : "Quantized",
        quant,
        file: bytes / 1e9,
        source,
      });
    }
    controls = `<div class="quantMore"><details><summary>${Object.keys(quants).length} quant formats · <span>${remaining} more</span><span>Show fewer</span></summary></details><a href="${source}" target="_blank" rel="noopener">Files ↗</a></div>`;
  }
  builds.sort((a, b) => b.file - a.file);
  const entries = builds
    .map((d) => {
      const row = familyRow(d, maximum, builds[0].file);
      return d.reference
        ? `<div class="revealFile${d.extra ? " additional" : ""}"><div>${row}</div></div>`
        : row;
    })
    .join("");
  return `<div class="size"><b>${esc(size)}</b><div>${controls}${entries}</div></div>`;
}
function tree(list) {
  const f = list.some((d) => d.family === activeFamily)
    ? activeFamily
    : list[0]?.family;
  const rows = list.filter((d) => d.family === f);
  const sizes = rows.map((d) => d.file);
  const minimum = Math.min(...sizes);
  const maximum = Math.max(...sizes);
  const range =
    minimum === maximum ? gb(maximum) : `${minimum.toFixed(2)}–${gb(maximum)}`;
  const names = families
    .map((name) => {
      const count = list.filter((d) => d.family === name).length;
      return count
        ? `<button data-root="${esc(name)}" aria-pressed="${f === name}">${logo(name)}${esc(name)}<span>${count}</span></button>`
        : "";
    })
    .join("");
  const description =
    f === "gpt-oss"
      ? `<a href="https://huggingface.co/openai/gpt-oss-20b" target="_blank" rel="noopener">OpenAI released gpt-oss with MXFP4 expert weights ↗</a>. The reported F16 label does not establish full precision. No unquantized baseline is shown.`
      : `${term("BF16", "bf16")} is the unquantized 16-bit reference. Savings compare each Unsloth quant with the same model’s BF16 weights.`;
  return (
    heading(
      "Model families",
      `Each family branches into versions and sizes. ${term("Quantization", "quant")} shrinks the download by using fewer bits for model ${term("weights", "weights")}.`,
    ) +
    `<div class="weightTools"><label><input type="checkbox" role="switch" id="references" ${includeReferences ? "checked" : ""}><span></span>Show untested builds</label><span>${rows.length ? `<span class="groupScale">Download sizes scaled within each model size</span><span class="familyScale"><span class="weightKey"><span>Download size · ${range}</span></span><span>· ${term("Accuracy", "overall")} (%)</span></span>` : ""}</span></div>` +
    (!list.length
      ? empty
      : `<div class="tree"><div class="roots">${names}</div><div class="branches">
    <div class="branchhead"><b>${esc(f)}</b> ${MAKER[f] || ""}</div>
    <div class="referenceNote"><div><p class="weightNote">${description} Counts cover the linked GGUF files. Tested downloads may include extra components.</p></div></div>
    ${groupBy(rows, "version")
      .map(
        ([version, builds]) => `<div class="branch"><h3>${esc(version)}</h3>
    ${groupBy(builds, "size")
      .sort(
        (a, b) =>
          parseFloat(a[0].replace(/^E/, "")) -
          parseFloat(b[0].replace(/^E/, "")),
      )
      .map(([size, group]) => sizeGroup(size, group, maximum))
      .join("")}</div>`,
      )
      .join("")}</div></div>`)
  );
}

// Switching families replaces the tree. Toggling references only changes its layout.
function transitionFamily() {
  const oldPanel = $("#family .branches");
  const oldHeight = oldPanel?.offsetHeight;
  const oldTreeHeight = oldPanel?.parentElement.offsetHeight;
  const scroll = oldPanel?.scrollTop || 0;
  render();
  $('#family [data-root][aria-pressed="true"]')?.focus({ preventScroll: true });
  const next = $("#family .branches");
  if (!oldPanel || !next) return;
  if (reduced) return;

  const tree = next.parentElement;
  const height = tree.offsetHeight;
  const timing = { duration: 680, easing: "cubic-bezier(.22,.7,.26,1)" };
  tree.animate(
    [{ height: oldTreeHeight + "px" }, { height: height + "px" }],
    timing,
  );
  oldPanel.inert = true;
  oldPanel.setAttribute("aria-hidden", "true");
  oldPanel.style.top = next.offsetTop + "px";
  oldPanel.className = "branches leaving";
  oldPanel.style.height = oldHeight + "px";
  oldPanel.style.width = next.offsetWidth + "px";
  tree.append(oldPanel);
  oldPanel.scrollTop = scroll;
  const fade = oldPanel.animate(
    [{ opacity: 1 }, { opacity: 0, translate: "0 -8px" }],
    { duration: 300, easing: "ease-in", fill: "forwards" },
  );
  fade.onfinish = () => oldPanel.remove();
  next.animate(
    [
      { opacity: 0, translate: "0 12px" },
      { opacity: 1, translate: "0 0" },
    ],
    { ...timing, delay: 230, fill: "backwards" },
  );
}
