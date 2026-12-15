let includeReferences = false;
const gb = (n) => n.toFixed(2) + " GB";
function familyRow(d, maximum) {
  const reference = !!d.reference;
  const tag = reference ? "a" : "button";
  const target = reference
    ? `href="${d.source}" target="_blank" rel="noopener"`
    : `data-id="${d.id}"`;
  return `<${tag} ${target} class="weightRow ${reference ? "reference" : ""}" style="--bar:${(100 * d.file) / maximum}%">
  <span>${esc(d.by)} <i>${esc(d.variant)}</i></span><code>${esc(d.quant)}</code><strong>${gb(d.file)}</strong><b>${reference ? "Untested" : pct(d.score)}</b><span aria-hidden="true">↗</span></${tag}>`;
}
function sizeGroup(size, rows, maximum) {
  const catalog = weights[rows[0].name];
  if (includeReferences)
    maximum = Math.max(
      ...rows.map((d) => d.file),
      (catalog?.baseline || 0) / 1e9,
      ...Object.values(catalog?.quants || {}).map((bytes) => bytes / 1e9),
    );
  const tested = rows.map((d) => familyRow(d, maximum)).join("");
  let extra = "";
  if (includeReferences && catalog) {
    const { baseline, source, quants } = catalog;
    const formats = Object.entries(quants).sort((a, b) => b[1] - a[1]);
    const renderFile = ([quant, bytes]) =>
      familyRow(
        {
          reference: true,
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
        },
        maximum,
      );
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
    const other = formats.filter(([q]) => !chosen.includes(q));
    extra =
      (baseline ? renderFile(["BF16", baseline]) : "") +
      chosen.map((q) => renderFile([q, quants[q]])).join("") +
      `<div class="quantMore"><details><summary>${formats.length} quant formats · ${other.length} more</summary>${other.map(renderFile).join("")}</details><a href="${source}" target="_blank" rel="noopener">Files ↗</a></div>`;
  }
  return `<div class="size"><b>${esc(size)}</b><div>${tested}${extra}</div></div>`;
}
function tree(list) {
  const f = list.some((d) => d.family === activeFamily)
    ? activeFamily
    : list[0]?.family;
  const rows = list.filter((d) => d.family === f);
  const maximum = Math.max(0, ...rows.map((d) => d.file));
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
      : "BF16 is the unquantized 16-bit reference. Savings compare each Unsloth quant with the same model’s BF16 weights.";
  return (
    heading(
      "Model families",
      "Each family branches into versions and sizes. Quantization shrinks the download by using fewer bits for model weights.",
    ) +
    `<div class="weightTools"><label><input type="checkbox" role="switch" id="references" ${includeReferences ? "checked" : ""}><span></span>Show untested builds</label><span>${rows.length ? (includeReferences ? "Download sizes scaled within each model size" : `Download size · 0 to ${gb(maximum)} · Accuracy at right`) : ""}</span></div>` +
    (!list.length
      ? empty
      : `<div class="tree"><div class="roots">${names}</div><div class="branches">
    <div class="branchhead"><b>${esc(f)}</b> ${MAKER[f] || ""}</div>
    ${includeReferences ? `<p class="weightNote">${description} Counts cover the linked GGUF files. Tested downloads may include extra components.</p>` : ""}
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
